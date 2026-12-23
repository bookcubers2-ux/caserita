export type Categoria = 'Pan del día' | 'Almuerzo' | 'Repostería' | 'Frutas' | 'Cena' | 'Comida rápida' | 'Desayuno' | 'Comida oriental'

export type MetodoPago = 'efectivo' | 'qr'

export interface Vendedor {
  id: string
  nombre: string
  tipo: string
  direccion: string
  /** Promedio de las calificaciones. 0 = todavía nadie calificó. */
  rating: number
  opiniones?: number
  /** Pedidos que ya entregó en Caserita. Es lo que da confianza cuando todavía no hay estrellas. */
  entregados?: number
  /** Coordenadas reales (aproximadas) dentro de Santa Cruz de la Sierra. */
  lat: number
  lng: number
}

export interface Bolsa {
  id: string
  vendedorId: string
  titulo: string
  descripcion: string
  categoria: Categoria
  /** Lo que cuesta normalmente. Igual a precioNuevo si la casera no lo dijo. */
  precioViejo: number
  precioNuevo: number
  recojoInicio: string
  recojoFin: string
  disponibles: number
  imagen: string
  kgComida: number
  kgCO2: number
}

export interface BolsaConVendedor extends Bolsa {
  vendedor: Vendedor
  /** Momento en que termina el recojo: desde ahí ya no se vende. */
  cierraEn: number
  /** false = ya cerró, la casera la quitó o su puesto está en pausa. */
  enVenta: boolean
}

/**
 * Vida de un pedido:
 * activa      = reservado, todavía no lo recogió
 * entregada   = el negocio marcó que ya lo entregó (solo él puede)
 * cancelada   = lo canceló el vecino, la casera ("no lo tengo") o el equipo
 * vencida     = eligió QR y no pagó a tiempo: la comida volvió a la venta
 * sin_recoger = terminó el recojo y nadie vino; si al final viene, todavía se puede entregar
 * no_vino     = era en efectivo y el negocio marcó que no vino (se le pregunta al vecino)
 */
export type EstadoReserva = 'activa' | 'entregada' | 'cancelada' | 'vencida' | 'sin_recoger' | 'no_vino'

/**
 * Vida del cobro:
 * pendiente   = todavía no mandó el comprobante (o paga en efectivo al recoger)
 * verificando = subió la captura; la estamos revisando en Telegram
 * pagado      = aceptado
 * rechazado   = la captura no sirvió; puede volver a subir otra o pagar al recoger
 */
export type EstadoPago = 'pendiente' | 'verificando' | 'pagado' | 'rechazado'

/** El QR creado para un pedido, con su monto exacto. */
export interface Cobro {
  estado: 'creando' | 'pendiente' | 'procesando' | 'pagado' | 'vencido'
  /** Imagen del QR, solo mientras se puede pagar. */
  qr?: string
  /** Cuánto le queda al QR. */
  segundos?: number
  /** true = clave de prueba: el QR no se puede pagar. */
  prueba?: boolean
}

export interface Calificacion {
  estrellas: number
  comentario: string
}

export interface Reserva {
  id: string
  bolsaId: string
  codigo: string
  estado: EstadoReserva
  canceladaPor?: 'vecino' | 'casera' | 'caserita'
  fecha: string
  creadaEn?: number
  /** Cuántas unidades del mismo producto. */
  cantidad: number
  /** Lo que paga por todas. */
  total: number
  metodoPago: MetodoPago
  estadoPago: EstadoPago
  /** Hasta cuándo se puede pagar con QR. Solo viene mientras falta pagar. */
  pagarHasta?: number
  /** Efectivo y ya pasó la hora: hasta cuándo el negocio puede marcar «No vino». Después cuenta como vendido. */
  marcarHasta?: number
  /** Lo que respondió el vecino cuando el negocio marcó «No vino». */
  clienteDijo?: 'si' | 'no'
  /** El negocio marcó «No vino»: hasta cuándo el vecino puede decir que sí lo recogió. */
  responderHasta?: number
  /** Contó como vendido porque el negocio no marcó nada a tiempo. */
  sinMarcar?: boolean
  referenciaPago?: string
  /** Lo que Caserita le devuelve al vecino por este pedido. */
  devolucion?: { monto: number; hecha: boolean }
  nota?: string
  calificacion?: Calificacion
  /** Solo lo ve la casera en su panel. */
  cliente?: { nombre: string; telefono: string }
}

export interface ReservaConBolsa extends Reserva {
  bolsa?: BolsaConVendedor
}

export interface Opinion {
  id: string
  /** Un número que no dice quién es: sirve para dejar de ver lo que escribe esa persona. */
  autor: string
  estrellas: number
  comentario: string
  fecha: string
  nombre: string
}

export interface Publicacion {
  id: string
  categoria: Categoria
  cantidad: number
  precio: number
  /** Lo que cuesta normalmente, si lo dijo. Es lo que sale tachado. */
  precioNormal?: number
  horario: string
  vendidas: number
  /** Los Bs que sumaron esos pedidos: el precio pudo cambiar en el día. */
  vendido: number
  /** Cuántos quedan para reservar. */
  disponibles: number
  /** cerrada = terminó el recojo; quitada = la casera la sacó de la venta. */
  estado: 'activa' | 'agotada' | 'cerrada' | 'quitada'
  /** Lo que el vendedor escribió del producto. Si falta, se usa la plantilla. */
  titulo?: string
  descripcion?: string
  /** Una de las fotos de la app o la que sacó el negocio. Al publicar, una nueva viaja como data URL. */
  imagen?: string
}

export type NuevaPublicacion = Omit<Publicacion, 'id' | 'vendidas' | 'vendido' | 'disponibles' | 'estado'>

/** Lo que el negocio cambia de algo que ya publicó: cuántos le quedan, el precio, la hora, o pausarlo. */
export interface CambioPublicacion {
  /** Cuántos más (o menos, en negativo). Se suma en el servidor para no pisar un pedido que entró mientras tanto. */
  sumar?: number
  aLaVenta?: boolean
  /** Precio de hoy. Va siempre junto con `precioNormal`: null = sin precio tachado. */
  precio?: number
  precioNormal?: number | null
  /** "HH:MM-HH:MM". Solo se puede cambiar si no hay pedidos por entregar. */
  horario?: string
}

/** Lo que la persona escribe en «Tus datos». nacimiento = 'AAAA-MM-DD' o vacío. */
export interface DatosPersona {
  nombres: string
  apellidos: string
  nacimiento: string
  telefono: string
}

export interface Usuario extends DatosPersona {
  id: string
  /** Nombre completo: el que ve el negocio. */
  nombre: string
  /** Ya confirmó sus datos. Si no, se le preguntan al entrar. */
  completo: boolean
  /** false = este celular ya no está adentro de una cuenta: cambió la contraseña o la borró en otro. */
  conCuenta?: boolean
  /** 'puede' = entró con Google y todavía no tiene contraseña de Caserita, pero puede ponerle una. */
  contrasena: 'tiene' | 'puede' | 'no'
  ciudad: string
  comidasRescatadas: number
  comidasEsteMes: number
  kgCO2Evitado: number
  bsAhorrados: number
}

export interface SesionVendedor {
  token: string
  vendedor: { id: string; nombre: string; tipo: string; direccion: string }
}

/** Lo que falta saldar con un negocio. */
interface Saldo {
  ventasQr: number
  ventasEfectivo: number
  /** Positivo = Caserita le debe. Negativo = el negocio debe su comisión de lo cobrado en efectivo. */
  netoCentavos: number
}

/** Lo que el negocio ve en su panel. */
export interface MiCuenta extends Saldo {
  comisionPct: number
  ultimoPago?: { netoCentavos: number; fecha: string }
}

/** La misma cuenta como la ve el equipo. */
export interface CuentaCasera extends Saldo {
  vendedorId: string
  nombre: string
  /** Los pedidos que suman este monto: se saldan exactamente estos. */
  pedidos: string[]
  /** De esos, los que pagaron y nadie vino a recoger. */
  sinRecoger: number
  porEntregar: number
  porRevisar: number
  /** Últimos 30 días: en efectivo que el negocio marcó «No vino», y los que el cliente dice que sí recogió. */
  noVino: number
  /** Los que el negocio canceló porque no los tenía. */
  noTenia: number
  reclamos: number
}

/** Dinero que hay que devolverle a un vecino. La transferencia se hace a mano. */
export interface Devolucion {
  id: string
  monto: number
  motivo: string
  fecha: string
  codigo: string
  puesto: string
  nombre: string
  telefono: string
  /** Abre WhatsApp con el mensaje ya escrito. Falta si no dejó un celular boliviano. */
  whatsapp?: string
}

export interface Cuentas {
  comisionPct: number
  cuentas: CuentaCasera[]
  devoluciones: Devolucion[]
  historial: { id: string; nombre: string; pedidos: number; netoCentavos: number; fecha: string }[]
  /** Para agregar Caserita a Claude: con esto solo se puede consultar. */
  claude: { enlace: string; clave: string }
}

export interface DatosCasera {
  nombre: string
  tipo: string
  direccion: string
  telefono: string
  lat: number
  lng: number
}

/** Un negocio como lo administra el equipo. */
export interface Casera extends DatosCasera {
  id: string
  /** Los 8 números con los que entra a su panel. */
  codigo: string
  /** false = en pausa: no entra a su panel y su comida no se muestra. */
  activo: boolean
}
