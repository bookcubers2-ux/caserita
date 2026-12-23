import { createHash, randomInt } from 'node:crypto'
import type { Fila } from './db.js'
import { BOLSAS, recojoDeMuestra, VENDEDORES } from '../src/data/seed.js'

type Consulta = (sql: string, params?: unknown[]) => Promise<Fila[]>

/**
 * Código con el que cada casera entra a su panel. Se sortea y vive solo en la base:
 * el código de la app es público, así que aquí nunca puede haber uno escrito.
 */
export const codigoNuevo = () => String(randomInt(100_000_000)).padStart(8, '0')

/**
 * Deja la base lista. En cada arranque del servidor se pregunta una sola cosa: si estos mismos pasos ya
 * se hicieron. Repetirlos traba las tablas un momento, y con mucha gente eso hace esperar a todos.
 */
export async function prepararEsquema(run: Consulta): Promise<void> {
  const version = createHash('sha256').update(String(pasos)).digest('hex').slice(0, 16)
  const hecha = await run(`SELECT version FROM esquema WHERE version = $1`, [version]).catch(() => [])
  if (hecha.length === 0) {
    await pasos(run)
    await run(`CREATE TABLE IF NOT EXISTS esquema (version TEXT PRIMARY KEY, hecho_en BIGINT NOT NULL)`)
    await run(`INSERT INTO esquema (version, hecho_en) VALUES ($1, $2) ON CONFLICT (version) DO NOTHING`, [version, Date.now()])
  }
  // Las caseras y la comida de muestra son para desarrollar: en la base real solo entran las de verdad.
  if (!process.env.DATABASE_URL) await sembrar(run)
}

async function pasos(run: Consulta): Promise<void> {
  await run(`
    CREATE TABLE IF NOT EXISTS vendedores (
      id           TEXT PRIMARY KEY,
      nombre       TEXT NOT NULL,
      tipo         TEXT NOT NULL,
      direccion    TEXT NOT NULL,
      rating_base  REAL NOT NULL DEFAULT 4.5,
      lat          DOUBLE PRECISION NOT NULL,
      lng          DOUBLE PRECISION NOT NULL,
      pin          TEXT NOT NULL,
      telefono     TEXT,
      creado_en    BIGINT NOT NULL
    )`)
  await run(`
    CREATE TABLE IF NOT EXISTS bolsas (
      id            TEXT PRIMARY KEY,
      vendedor_id   TEXT NOT NULL REFERENCES vendedores(id),
      titulo        TEXT NOT NULL,
      descripcion   TEXT NOT NULL,
      categoria     TEXT NOT NULL,
      precio_viejo  INTEGER NOT NULL,
      precio_nuevo  INTEGER NOT NULL,
      recojo_inicio TEXT NOT NULL,
      recojo_fin    TEXT NOT NULL,
      cantidad      INTEGER NOT NULL,
      disponibles   INTEGER NOT NULL CHECK (disponibles >= 0),
      imagen        TEXT NOT NULL,
      kg_comida     REAL NOT NULL,
      kg_co2        REAL NOT NULL,
      -- Ya no se usa: Caserita no vende bolsas sorpresa. Queda la columna para no tocar la base.
      sorpresa      BOOLEAN NOT NULL DEFAULT FALSE,
      creada_en     BIGINT NOT NULL
    )`)
  await run(`
    CREATE TABLE IF NOT EXISTS clientes (
      id        TEXT PRIMARY KEY,
      nombre    TEXT NOT NULL DEFAULT '',
      telefono  TEXT NOT NULL DEFAULT '',
      creado_en BIGINT NOT NULL
    )`)
  await run(`
    CREATE TABLE IF NOT EXISTS reservas (
      id                  TEXT PRIMARY KEY,
      bolsa_id            TEXT NOT NULL REFERENCES bolsas(id),
      vendedor_id         TEXT NOT NULL REFERENCES vendedores(id),
      cliente_id          TEXT NOT NULL REFERENCES clientes(id),
      codigo              TEXT NOT NULL,
      estado              TEXT NOT NULL DEFAULT 'activa',
      total               INTEGER NOT NULL,
      metodo_pago         TEXT NOT NULL,
      estado_pago         TEXT NOT NULL DEFAULT 'pendiente',
      referencia_pago     TEXT,
      comprobante_file_id TEXT,
      tg_message_id       BIGINT,
      nota                TEXT,
      creada_en           BIGINT NOT NULL,
      actualizada_en      BIGINT NOT NULL,
      entregada_en        BIGINT
    )`)
  await run(`
    CREATE TABLE IF NOT EXISTS calificaciones (
      id          TEXT PRIMARY KEY,
      reserva_id  TEXT NOT NULL UNIQUE REFERENCES reservas(id),
      vendedor_id TEXT NOT NULL REFERENCES vendedores(id),
      cliente_id  TEXT NOT NULL REFERENCES clientes(id),
      estrellas   INTEGER NOT NULL CHECK (estrellas BETWEEN 1 AND 5),
      comentario  TEXT NOT NULL DEFAULT '',
      creada_en   BIGINT NOT NULL
    )`)
  // Cada vez que se saldan cuentas con una casera queda una fila aquí, y los
  // pedidos incluidos apuntan a ella para que nunca se paguen dos veces.
  await run(`
    CREATE TABLE IF NOT EXISTS liquidaciones (
      id                TEXT PRIMARY KEY,
      vendedor_id       TEXT NOT NULL REFERENCES vendedores(id),
      pedidos           INTEGER NOT NULL,
      ventas_qr         INTEGER NOT NULL,
      ventas_efectivo   INTEGER NOT NULL,
      neto_centavos     INTEGER NOT NULL,
      creada_en         BIGINT NOT NULL
    )`)
  await run(`ALTER TABLE reservas ADD COLUMN IF NOT EXISTS liquidacion_id TEXT`)
  // Un QR de PagosYa por intento de pago. El id es la referencia que viaja al
  // banco, así que repetir el pedido nunca crea dos cobros para el mismo intento.
  await run(`
    CREATE TABLE IF NOT EXISTS cobros (
      id            TEXT PRIMARY KEY,
      reserva_id    TEXT NOT NULL REFERENCES reservas(id),
      intento       INTEGER NOT NULL,
      monto         INTEGER NOT NULL,
      estado        TEXT NOT NULL DEFAULT 'creando',
      checkout_id   TEXT,
      qr            TEXT,
      vence_en      BIGINT,
      consultado_en BIGINT NOT NULL DEFAULT 0,
      creado_en     BIGINT NOT NULL
    )`)
  await run(`CREATE INDEX IF NOT EXISTS idx_cobros_reserva ON cobros(reserva_id)`)
  await run(`CREATE INDEX IF NOT EXISTS idx_cobros_checkout ON cobros(checkout_id)`)
  // Un solo cobro por intento, sin importar de dónde salió su QR.
  await run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_cobros_intento ON cobros(reserva_id, intento)`)
  // QR pedidos al banco mientras el vecino mira «Tu reserva», para que al reservar ya esté hecho.
  // Nadie los ve hasta que pasan a ser el cobro de un pedido; los que no se usan vencen solos.
  await run(`
    CREATE TABLE IF NOT EXISTS qr_listos (
      id          TEXT PRIMARY KEY,
      cliente_id  TEXT NOT NULL,
      monto       INTEGER NOT NULL,
      checkout_id TEXT,
      qr          TEXT,
      vence_en    BIGINT,
      creado_en   BIGINT NOT NULL
    )`)
  await run(`CREATE INDEX IF NOT EXISTS idx_qr_listos_cliente ON qr_listos(cliente_id)`)
  await run(`CREATE INDEX IF NOT EXISTS idx_reservas_cliente ON reservas(cliente_id)`)
  await run(`CREATE INDEX IF NOT EXISTS idx_reservas_vendedor ON reservas(vendedor_id)`)
  await run(`CREATE INDEX IF NOT EXISTS idx_bolsas_vendedor ON bolsas(vendedor_id)`)

  // Cada publicación se vende solo el día que se publica. Las que son de antes de
  // esta regla, incluidas las nueve de muestra, quedan cerradas pero no se borran.
  await run(`ALTER TABLE bolsas ADD COLUMN IF NOT EXISTS cierra_en BIGINT`)
  await run(`ALTER TABLE bolsas ADD COLUMN IF NOT EXISTS quitada BOOLEAN NOT NULL DEFAULT FALSE`)
  await run(`UPDATE bolsas SET cierra_en = creada_en WHERE cierra_en IS NULL`)
  await run(`ALTER TABLE vendedores ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE`)
  // 'vecino', 'casera' o 'caserita': para decirle al vecino qué pasó con su pedido.
  await run(`ALTER TABLE reservas ADD COLUMN IF NOT EXISTS cancelada_por TEXT`)
  // Plata que hay que devolver a un vecino. El id sale del pedido o del cobro, así que
  // un aviso repetido nunca anota dos veces la misma devolución.
  await run(`
    CREATE TABLE IF NOT EXISTS devoluciones (
      id          TEXT PRIMARY KEY,
      reserva_id  TEXT NOT NULL REFERENCES reservas(id),
      monto       INTEGER NOT NULL,
      motivo      TEXT NOT NULL,
      creada_en   BIGINT NOT NULL,
      devuelta_en BIGINT
    )`)
  await run(`CREATE INDEX IF NOT EXISTS idx_devoluciones_reserva ON devoluciones(reserva_id)`)
  // Cuántas unidades del mismo producto lleva un pedido. "total" ya es lo que paga por todas.
  await run(`ALTER TABLE reservas ADD COLUMN IF NOT EXISTS cantidad INTEGER NOT NULL DEFAULT 1`)
  // Las fotos que saca cada negocio, achicadas en su celular. Van en base64: son pocas y así todo vive en la misma base.
  await run(`
    CREATE TABLE IF NOT EXISTS fotos (
      id          TEXT PRIMARY KEY,
      vendedor_id TEXT NOT NULL REFERENCES vendedores(id),
      tipo        TEXT NOT NULL,
      datos       TEXT NOT NULL,
      creada_en   BIGINT NOT NULL
    )`)
  // Quien entra con Google, Facebook, Apple o su correo: sus pedidos lo siguen a cualquier celular.
  await run(`
    CREATE TABLE IF NOT EXISTS cuentas (
      proveedor  TEXT NOT NULL,
      sub        TEXT NOT NULL,
      cliente_id TEXT NOT NULL REFERENCES clientes(id),
      nombre     TEXT NOT NULL DEFAULT '',
      correo     TEXT NOT NULL DEFAULT '',
      creada_en  BIGINT NOT NULL,
      vista_en   BIGINT NOT NULL,
      PRIMARY KEY (proveedor, sub)
    )`)
  await run(`CREATE INDEX IF NOT EXISTS idx_cuentas_cliente ON cuentas(cliente_id)`)
  // Solo las cuentas de correo tienen contraseña, y nunca se guarda ella: se guarda su huella.
  await run(`ALTER TABLE cuentas ADD COLUMN IF NOT EXISTS clave TEXT NOT NULL DEFAULT ''`)
  // El servicio confirmó que el correo es suyo: solo entonces se le puede poner contraseña a esa cuenta.
  // Google es el dueño de las direcciones de Gmail, así que las que ya estaban cuentan como confirmadas.
  await run(`ALTER TABLE cuentas ADD COLUMN IF NOT EXISTS verificado BOOLEAN NOT NULL DEFAULT FALSE`)
  await run(`UPDATE cuentas SET verificado = TRUE WHERE proveedor = 'google' AND NOT verificado AND lower(correo) LIKE '%@gmail.com'`)
  // clientes.nombre es el nombre completo, el que ve el negocio. El apellido va aparte para poder editarlo.
  // nacimiento = 'AAAA-MM-DD' o vacío. completo_en = cuándo confirmó sus datos (0 = todavía se le preguntan).
  await run(`ALTER TABLE clientes ADD COLUMN IF NOT EXISTS apellido TEXT NOT NULL DEFAULT ''`)
  await run(`ALTER TABLE clientes ADD COLUMN IF NOT EXISTS nacimiento TEXT NOT NULL DEFAULT ''`)
  await run(`ALTER TABLE clientes ADD COLUMN IF NOT EXISTS completo_en BIGINT NOT NULL DEFAULT 0`)
  // Códigos equivocados de los últimos minutos, para frenar a quien los prueba uno por uno.
  await run(`CREATE TABLE IF NOT EXISTS intentos (quien TEXT NOT NULL, creado_en BIGINT NOT NULL)`)
  // Celulares que pidieron avisos: de sus pedidos (cliente_id), de cuando haya comida (novedades)
  // o de los pedidos de su negocio (vendedor_id). Uno puede pedir varias cosas.
  await run(`CREATE TABLE IF NOT EXISTS avisos (
    endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL,
    cliente_id TEXT, vendedor_id TEXT, novedades BOOLEAN NOT NULL DEFAULT FALSE, novedades_en BIGINT NOT NULL DEFAULT 0,
    creado_en BIGINT NOT NULL, usado_en BIGINT NOT NULL DEFAULT 0
  )`)
  await run(`CREATE INDEX IF NOT EXISTS idx_avisos_cliente ON avisos(cliente_id)`)
  // Enlaces para crear una contraseña nueva. Se guarda la huella del enlace, no el enlace:
  // quien lea la base no puede usarlos. Sirven una vez y por una hora.
  await run(`CREATE TABLE IF NOT EXISTS recuperaciones (
    token TEXT PRIMARY KEY, sub TEXT NOT NULL, creada_en BIGINT NOT NULL, vence_en BIGINT NOT NULL, usada_en BIGINT
  )`)
  await run(`CREATE INDEX IF NOT EXISTS idx_recuperaciones_sub ON recuperaciones(sub)`)
  // Efectivo: 'no_vino' es un estado más del pedido (lo marca el negocio). cliente_dijo = lo que
  // respondió el cliente a eso ('si' lo recogió, 'no'). sin_marcar = contó como vendido porque
  // el negocio no marcó nada a tiempo.
  await run(`ALTER TABLE reservas ADD COLUMN IF NOT EXISTS cliente_dijo TEXT`)
  await run(`ALTER TABLE reservas ADD COLUMN IF NOT EXISTS sin_marcar BOOLEAN NOT NULL DEFAULT FALSE`)
  await run(`CREATE INDEX IF NOT EXISTS idx_avisos_vendedor ON avisos(vendedor_id)`)
  await run(`CREATE INDEX IF NOT EXISTS idx_reservas_bolsa ON reservas(bolsa_id)`)
  // Lo que se revisa en cada visita son los pedidos abiertos: con este índice no recorre los de siempre.
  await run(`CREATE INDEX IF NOT EXISTS idx_reservas_activas ON reservas(actualizada_en) WHERE estado = 'activa'`)
  await run(`CREATE INDEX IF NOT EXISTS idx_calificaciones_vendedor ON calificaciones(vendedor_id)`)
  // Un número que inventa la app para cada pedido o publicación. Si se corta la señal y la persona
  // vuelve a tocar el botón, llega el mismo y no se crea dos veces.
  await run(`ALTER TABLE reservas ADD COLUMN IF NOT EXISTS clave TEXT`)
  await run(`ALTER TABLE bolsas ADD COLUMN IF NOT EXISTS clave TEXT`)
  await run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_reservas_clave ON reservas(cliente_id, clave) WHERE clave IS NOT NULL`)
  await run(`CREATE UNIQUE INDEX IF NOT EXISTS idx_bolsas_clave ON bolsas(vendedor_id, clave) WHERE clave IS NOT NULL`)
  // Opiniones que el equipo ocultó, y personas que ya no pueden escribir (sus estrellas siguen contando).
  await run(`ALTER TABLE calificaciones ADD COLUMN IF NOT EXISTS oculta BOOLEAN NOT NULL DEFAULT FALSE`)
  await run(`ALTER TABLE clientes ADD COLUMN IF NOT EXISTS callado BOOLEAN NOT NULL DEFAULT FALSE`)
  // Cuándo se le recordó que pase a recoger. Una sola vez por pedido.
  await run(`ALTER TABLE reservas ADD COLUMN IF NOT EXISTS recordado_en BIGINT`)
  // Cuentas que se borran solas: cuánto se le pidió a PagosYa en este minuto, si ya se mandó una alerta.
  await run(`CREATE TABLE IF NOT EXISTS cupos (clave TEXT PRIMARY KEY, n INTEGER NOT NULL, hasta BIGINT NOT NULL)`)
  // Errores de los últimos días, del servidor y de la app en los celulares, para enterarse antes que nadie reclame.
  await run(`CREATE TABLE IF NOT EXISTS fallas (creada_en BIGINT NOT NULL, donde TEXT NOT NULL, detalle TEXT NOT NULL, avisada BOOLEAN NOT NULL DEFAULT FALSE)`)

  // Los de 4 números estuvieron a la vista en el repositorio, y los de 6 se pueden adivinar probando
  // desde muchas conexiones: todos pasan a 8 (cien millones de combinaciones).
  for (const v of await run(`SELECT id FROM vendedores WHERE length(pin) <> 8`)) {
    await run('UPDATE vendedores SET pin = $1 WHERE id = $2', [codigoNuevo(), v.id])
  }
}

/** Carga el catálogo de muestra solo si la base está vacía. */
async function sembrar(run: Consulta): Promise<void> {
  const [{ n }] = (await run('SELECT COUNT(*)::int AS n FROM vendedores')) as { n: number }[]
  if (Number(n) > 0) return
  const ahora = Date.now()
  for (const v of VENDEDORES) {
    await run(
      `INSERT INTO vendedores (id, nombre, tipo, direccion, lat, lng, pin, creado_en) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [v.id, v.nombre, v.tipo, v.direccion, v.lat, v.lng, codigoNuevo(), ahora],
    )
  }
  for (const b of BOLSAS) {
    const recojo = recojoDeMuestra(b, ahora)
    await run(
      `INSERT INTO bolsas (id, vendedor_id, titulo, descripcion, categoria, precio_viejo, precio_nuevo,
                           recojo_inicio, recojo_fin, cantidad, disponibles, imagen, kg_comida, kg_co2, creada_en, cierra_en)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [
        b.id, b.vendedorId, b.titulo, b.descripcion, b.categoria, b.precioViejo, b.precioNuevo,
        recojo.recojoInicio, recojo.recojoFin, b.disponibles, b.disponibles, b.imagen, b.kgComida, b.kgCO2,
        ahora, recojo.cierraEn,
      ],
    )
  }
}
