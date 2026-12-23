# Caserita · Pagos con QR, pedidos de la casera y calificaciones

Qué se agregó (octubre 2026): la app ya no es solo una maqueta en el navegador. Ahora tiene un backend real (función de Vercel + Postgres) y el mismo flujo de verificación de pagos que tenía Yoboleo:

1. El vecino reserva y elige **QR**. Ve el QR de cobro de Caserita, el monto exacto y la glosa (`CASERITA` + código de retiro).
2. Paga desde su banco y **sube la captura** del comprobante. La app la achica y la manda.
3. La captura llega al **bot de Telegram** con los botones **Aceptar pago** y **Rechazar**.
4. Al aceptar, el pedido queda **pagado** y aparece en el **panel de la casera** (`/vendedor/pedidos`) con el código, el nombre y el celular del vecino. La app del vecino se actualiza sola.
5. Cuando el vecino recoge, la casera toca **Entregado**.
6. El vecino puede **calificar** a la casera (estrellas y comentario). El rating y las opiniones se ven en la ficha del puesto.

Si el vecino elige **efectivo**, el pedido llega igual a Telegram (sin botones) y la casera cobra al entregar. Si un comprobante se rechaza, el vecino lo ve y puede subir otro o pasar a efectivo. El delivery se quitó: por ahora Caserita es solo recojo.

**Con el QR automático (punto 4) no hay captura ni botones:** cada pedido crea su QR con el monto exacto, el banco confirma y el pedido queda pagado solo. Telegram solo informa. Los pasos 2 a 4 de arriba quedan como respaldo.

## Lo que hay que configurar una sola vez (10 minutos)

### 1. Base de datos (Neon, gratis, desde Vercel)
En el proyecto de Vercel: **Storage → Create Database → Neon (Postgres) → Connect to project**. Vercel crea la variable `DATABASE_URL` sola. Las tablas y el catálogo inicial se crean solos la primera vez que la API responde.

### 2. Bot de Telegram
- En Telegram, hablar con **@BotFather → /newbot** (por ejemplo `CaseritaPagosBot`). Copiar el token.
  También sirve el bot de Yoboleo: la prueba de hoy se mandó con ese token y llegó.
- En Vercel → Settings → Environment Variables, agregar:
  - `TELEGRAM_BOT_TOKEN` = el token
  - `TELEGRAM_CHAT_ID` = el chat de quien verifica (el mismo número que usaba Yoboleo, o escribir `/id` al bot después del paso 3)
  - `TELEGRAM_WEBHOOK_SECRET` = cualquier texto largo al azar
  - `CASERITA_SECRETO` = otro texto largo al azar (es la clave de administrador)
    Guárdala también en una nota segura: Vercel no la vuelve a mostrar. Si se pierde, se pone una nueva ahí mismo (Edit → Value → Save; si «Value» se guarda vacía queda la anterior) y se publica otra vez; los negocios tienen que volver a entrar con su código.
  - `APP_URL` = `https://www.caserita.shop`
- Redesplegar (Deployments → Redeploy) para que tome las variables.

### 3. Registrar el webhook (una vez)
Abrir en el navegador:
`https://www.caserita.shop/api/telegram/configurar?clave=EL_VALOR_DE_CASERITA_SECRETO`
Debe responder `"ok": true`. Desde ese momento los botones de Telegram funcionan.

### 4. QR automático por pedido (PagosYa)
Con esto, cada pedido crea su propio QR con el monto exacto y el banco confirma el pago solo: sin captura y sin tocar Telegram. La plata va directo a la cuenta del banco.

La API corre en São Paulo (`"regions": ["gru1"]` en `vercel.json`), junto a la base de datos: desde Washington PagosYa tardaba unos 11 segundos en dar el QR y desde ahí tarda unos 2. Cada QR anota cuánto tardó en los registros de Vercel (`[pagosya] el QR tardó … ms`).

1. En [pagosya.com.bo](https://www.pagosya.com.bo/planes): crear la cuenta, activar **Embedded por comisión** (Bs 49,90 una vez y 1 % por venta) y conectar el banco:
   - Está en Checkout Web → Ver planes → pestaña **Comisión** → Checkout Embedded → **Elegir comisión**. En la pestaña Mensualidad, que sale primero, el mismo Embedded cuesta Bs 349 al mes.
   - El banco se conecta en Configuraciones → Integraciones → Banco Económico, opción Persona Natural. Es la misma cuenta bancaria de siempre: no hace falta abrir otra.
   - Llenar los datos y firmar la carta. Se envía una sola vez y después no se puede corregir: revisar bien el número de cuenta y el celular.
   - El Banco Económico crea un usuario nuevo, solo de consulta, y manda por SMS una contraseña temporal de 4 dígitos. Hay 72 horas para cambiarla en Banca por Internet (máximo 10 caracteres).
   - Al entrar a cambiarla, mirar qué permite ese usuario: si deja transferir o pagar, no entregarlo. Lo normal es que pueda ver saldo y movimientos.
   - En PagosYa, en **Credenciales API**, poner ese usuario nuevo, su contraseña y el número de cuenta. **Nunca el usuario personal del banco.**
2. En su panel, **Webhooks**: URL `https://www.caserita.shop/api/pagosya/webhook`, activo, con el evento de pago completado. Al guardar aparece la **Clave Secreta (HMAC)**, que genera PagosYa.
3. En Vercel → Settings → Environment Variables, agregar y después redesplegar:
   - `PAGOSYA_API_KEY` = la clave de producción (`pk_live_...`). En su panel, **Claves API**, sale como «API Key (Pública)»; igual no se comparte.
   - `PAGOSYA_WEBHOOK_SECRET` = la Clave Secreta (HMAC) del paso 2
4. Abrir `https://www.caserita.shop/api/salud`: debe decir `"pagosya":"activo"` y `"pagosyaWebhook":true`.
5. Hacer una compra real con el producto más barato y mirar que el pedido quede pagado solo.

Para tener en cuenta:

- Cada QR dura 5 minutos. Si vence, el vecino toca **Crear otro QR**.
- La comisión se paga cada 7 días en el panel de PagosYa y hay 24 horas para hacerlo. Si se pasa, PagosYa deja de crear QR y llega un aviso por Telegram.
- Si alguien paga dos veces, o paga un pedido que ya se canceló, llega a Telegram **HAY QUE DEVOLVER** y queda anotado en `/cuentas`.
- Si la app no responde, PagosYa repite el aviso varias veces, cada vez más espaciado. Si aun así no llega, el pago se detecta igual: cuando el vecino o la casera abren sus pedidos, la app le pregunta al banco.
- Si la casera entrega un pedido con QR que el banco no confirmó, la app le pregunta si cobró en efectivo. Si dice que pagó con QR, llega a Telegram **ENTREGADO SIN PAGO CONFIRMADO** con dos botones: se mira la cuenta del banco y se responde si entró.
- Con una clave de prueba (`sk_test_...`) el sitio real lo deja apagado, porque esos QR no se pueden pagar.
- Para apagarlo: borrar `PAGOSYA_API_KEY` y redesplegar. La app vuelve a los QR fijos del punto 5.

### 5. Los QR fijos (respaldo)
Se usan solo si PagosYa no está configurado o no responde.

Las caseras publican a un precio fijo, de Bs 8 a Bs 20, y cada precio tiene su QR con el monto ya puesto.

- Guardar cada imagen en `caserita-app/src/assets/qr/` con el precio como nombre: `8.png`, `9.png`, ... `20.png`.
- Al crearlos en el banco: monto fijo, que se puedan pagar **varias veces** y con la vigencia más larga.
- Si falta el QR de un precio, la app ofrece solo efectivo para ese producto.
- El nombre que se muestra junto al QR está en `src/services/pago.ts` (`TITULAR_QR`). Tiene que ser igual al que muestra el banco.
- Para ampliar el rango: `src/data/precios.ts`.

### 6. Correo para «¿Olvidaste tu contraseña?» (Resend, gratis)
Sin esto, «¿Olvidaste tu contraseña?» abre el WhatsApp de Caserita y el equipo da una contraseña provisoria desde `/cuentas`.

Encendido el 23 de diciembre de 2026: el dominio está confirmado en Resend y la clave está en Vercel. Estos fueron los pasos:

- Crear la cuenta en resend.com y agregar el dominio `caserita.shop`.
- Resend muestra unos registros DNS. Se agregan en Porkbun, donde está el dominio. Cuando Resend dice **Verified**, ya puede mandar correos desde `avisos@caserita.shop`.
- Crear una API key con permiso **solo de envío** y ponerla en Vercel como `RESEND_API_KEY`. Redesplegar.
- Opcional: `CORREO_REMITENTE` cambia el remitente (por defecto `Caserita <avisos@caserita.shop>`).
- Cómo funciona: el vecino escribe su correo, toca «¿Olvidaste tu contraseña?» y le llega un botón que abre `/nueva-clave`. El enlace sirve una hora y una sola vez; al guardar la contraseña nueva queda adentro. Quien entra con Google también puede pedirlo: así le pone su primera contraseña. Si ese correo no tiene cuenta, no se manda nada. Tres pedidos por correo cada 15 minutos como mucho.

## Cómo funciona un pedido

Son las reglas que el vecino y la casera leen en `https://www.caserita.shop/reglas`:

- **La comida es del día.** Cada publicación se vende solo hasta su hora de recojo. Lo que sobra no pasa a mañana: hay que publicar de nuevo (la app le ofrece repetir lo de otros días). La casera puede quitarla antes.
- **Con QR hay 15 minutos para pagar.** Si no paga, el pedido se cancela solo y la comida vuelve a la venta. Antes de soltarla, la app le pregunta al banco.
- **Para reservar con QR tiene que faltar media hora o más** para que termine el recojo. Con menos tiempo, solo efectivo. Quien ya reservó en efectivo puede cambiar a QR hasta el final, por ejemplo si llegó al puesto sin billetes.
- **Con QR el celular es obligatorio**, porque es la única forma de devolver el dinero.
- **Pagó y no vino:** no se devuelve y a la casera se le paga igual.
- **Efectivo: el negocio marca si vino.** Al terminar el horario, cada pedido en efectivo le pregunta «¿Vino a recogerlo?». Tiene un día para tocar «No vino»; si no marca nada, **cuenta como vendido** y paga su comisión. Si marca «No vino», al vecino le llega un aviso y en su pedido responde «Sí, lo recogí» o «No fui». Si dice que sí, cuenta como venta y llega a Telegram **EL CLIENTE DICE QUE SÍ LO RECOGIÓ**, con un botón para dejarlo como «No vino» si el equipo le cree al negocio. En `/cuentas` se ve cuántos «No vino» y cuántos reclamos tuvo cada negocio en 30 días: si se repiten, conviene preguntar.
- **La casera no lo tiene:** toca "No lo tengo". Al vecino se le devuelve todo, a ella no se le paga y el producto sale de la venta.
- **Máximo tres pedidos sin pagar** por vecino, para que nadie aparte de más.
- **El descuento no se inventa.** Solo sale si la casera escribe cuánto cuesta normalmente.

## Los negocios (caseras, panaderías, restaurantes)

Desde diciembre de 2026 la app tiene dos partes que no se mezclan. Quien compra entra a `https://www.caserita.shop` y solo ve la tienda (Inicio, Mapa, Pedidos, Perfil). Quien vende tiene su propia entrada: `https://www.caserita.shop/negocios` explica cómo funciona y `https://www.caserita.shop/vendedor` es su panel (Productos, Pedidos, Ventas), con la etiqueta «Negocios» arriba y su propio menú. Agregar un producto son cinco preguntas, una por pantalla: foto, qué es, precio, cuántos y hasta qué hora, y revisar. Después, en Productos, se cambia cuántos quedan con − y +, se pone en pausa con el interruptor y se vuelve a vender lo de otro día con «Vender hoy». En la tienda solo hay una línea discreta, en Perfil, que lleva a la parte de negocios. `https://www.caserita.shop/demo` abre una demostración con datos de ejemplo que no toca nada real.

En `https://www.caserita.shop/caseras` (pide la clave de administrador) se agregan los negocios, se corrigen sus datos, se ve su código de 8 números y se les manda por WhatsApp. Ahí también se cambia un código o se pone un negocio en pausa. El código no se escribe en ningún archivo: el repositorio es público.

El negocio entra en `https://www.caserita.shop/vendedor`, escribe su código y queda conectado en ese celular: desde entonces la app le abre directo en su panel. Quien prueba códigos al azar queda bloqueado 15 minutos al décimo intento.

Cuando entra un pedido, el mensaje de Telegram trae el botón **Avisar a la casera**: abre su WhatsApp con el texto ya escrito. Hace falta que su celular esté en `/caseras`.

**Avisos al celular.** Son gratis y no hay nada que configurar: la llave con la que Caserita los firma sale de `CASERITA_SECRETO`.
- El negocio los activa en su panel («Avisos de pedidos nuevos»): le suena cada pedido nuevo y cada cancelación aunque tenga la app cerrada.
- El vecino los activa en su pedido («¿Te avisamos si cambia algo?») o en Perfil: se entera al momento si el negocio no tiene su comida, si el equipo cancela el pedido o cuando se lo entregan (con el enlace para calificar).
- Con la tienda vacía, «Avísame cuando haya comida» le avisa cuando alguien publica: uno cada 4 horas como mucho.
- En iPhone solo funcionan con Caserita agregada a la pantalla de inicio; la app explica cómo.
- Si se cambia `CASERITA_SECRETO`, cada celular se vuelve a anotar solo al abrir la app. Al cambiarle el código a un negocio, el celular viejo deja de recibir sus pedidos.
- Al equipo le sigue llegando todo por Telegram.

El WhatsApp de Caserita va en `src/data/contacto.ts`. Mientras esté vacío, la app no muestra ningún botón de ayuda.

## Cuentas con las caseras

En `https://www.caserita.shop/cuentas` (pide la clave de administrador, `CASERITA_SECRETO`) se ve cuánto falta pagarle a cada casera:

- **Venta con QR:** la plata entró a la cuenta de Caserita, así que se le debe el 80 %.
- **Venta en efectivo:** la cobró ella, así que debe el 20 %. Se descuenta de lo que se le paga.
- Suman los pedidos **entregados con el pago confirmado** y los **pagados con QR que nadie vino a recoger**.
- Primero se hace la transferencia en el banco y después se toca **Ya le pagué**. El botón solo lo anota, no mueve dinero, y esos pedidos no vuelven a sumarse.
- Arriba aparece **Por devolver a vecinos**, con un botón para pedirles su QR por WhatsApp. Se transfiere desde el banco y después se toca **Ya se lo devolví**.

La casera ve su propia cuenta en "Lo publicado hoy y mi cuenta".

## Cuentas de los vecinos

- Entran con Google o con correo y contraseña, solo cuando van a pedir. Mirar no pide cuenta.
- La primera vez, la app le pide sus datos: nombre y apellido; fecha de nacimiento y celular son opcionales. Con Google el nombre ya viene escrito y se puede cambiar. Después se editan en Perfil, tocando su nombre.
- Al crearse la cuenta le llega un correo de bienvenida, una sola vez (`bienvenida` en `server/correo.ts`). Como mucho 5 por conexión cada 15 minutos.
- Quien entró con Google no necesita contraseña. Si quiere una, la pone en Perfil, tocando su nombre y «Crear contraseña», y entra de las dos formas. Solo si Google confirmó ese correo.
- Quien olvidó su contraseña la recupera por correo (punto 6).
- En Perfil, tocando su nombre, **Borrar mi cuenta** (o **Borrar mis datos**, si pidió sin cuenta) borra su nombre, su celular, su fecha de nacimiento, su correo y su cuenta, y apaga sus avisos. Sus pedidos quedan, sin sus datos ni su nota, para las cuentas con los negocios. No deja borrar si tiene un pedido por recoger o si se le debe una devolución.

## Para el administrador

- `https://www.caserita.shop/api/admin/reservas?clave=CASERITA_SECRETO` lista todos los pedidos (JSON).
- `https://www.caserita.shop/api/salud` dice si la base, Telegram, PagosYa y el correo están configurados.

## Preguntarle a Claude

En `/cuentas`, abajo, **Conectar con Claude** da un enlace y una clave. En Claude: Personalizar, Conectores, agregar uno propio; se pega el enlace, se elige clave de API con `Authorization: Bearer` y se pega la clave.

- Solo consulta: ventas, pedidos, deudas, comisión de PagosYa, lo que está a la venta y los negocios. No puede cambiar nada.
- La comisión sale de PagosYa si está `PAGOSYA_BILLING_TOKEN` en Vercel: es la **credencial de facturación**, distinta de la de cobrar, y se le pide a PagosYa. Pedirla de solo consulta. Sin ella responde un cálculo aproximado. `/api/salud` dice `"pagosyaComision":true` cuando está puesta.
- No muestra celulares, correos ni códigos de negocio. Del cliente sale solo el primer nombre.
- La clave sale de `CASERITA_SECRETO`: si se cambia esa, cambia también y hay que volver a conectarlo.

## Quién la cuida (sin tu computadora)

- **Cada 10 minutos**, GitHub llama a `/api/vigilar` (`.github/workflows/vigilar.yml`). La app suelta lo que nadie pagó, manda los recordatorios y busca problemas: pagos sin anotar, pedidos trabados, más ventas que comida, devoluciones atrasadas, la base casi llena. Si hay algo, avisa por Telegram. Si la app no contesta, GitHub manda un correo.
- **Cada error en un celular** llega solo (`/api/fallas`), sin datos de la persona, y se borra a los 14 días.
- **Una vez al día**, un agente de Claude en la nube usa la herramienta `ver_salud` del conector. Si hay un error, busca la causa y deja el arreglo en una rama aparte: nunca publica solo.
- GitHub apaga los trabajos programados de un repositorio público tras 60 días sin cambios: se prenden otra vez en la pestaña Actions.

## Cómo correrlo en la computadora

```bash
cd caserita-app && npm install
npm run api                      # API local en :3001 con un Postgres embebido (PGlite), sin Telegram: acepta los pagos solo
                                 # trae puestos de muestra; sus códigos se ven en /caseras con la clave caserita-dev
VITE_API_URL=http://localhost:3001 npm run dev   # la app, hablando con esa API
npm run dev                      # (sin VITE_API_URL) modo demo dentro del navegador; los códigos son 100001, 100002...
npm run test:api                 # prueba de punta a punta de la API (reserva, comprobante, entrega, calificación)
npm run typecheck:server         # tipos del backend
```

Para probar Telegram en local, crear `caserita-app/.env` con las variables del `.env.example` y correr `npm run api` con ellas cargadas (por ejemplo `npx dotenv -e .env -- npm run api`). El webhook solo funciona con un dominio público; en local el pago se acepta solo.

## Archivos nuevos

- `api/index.ts`: la función de Vercel. Todo `/api/*` entra por aquí.
- `server/correo.ts`: correos con Resend (el de la contraseña). `src/pages/NuevaClave.tsx`: la página del enlace.
- `server/avisos.ts`: avisos al celular (cifrado RFC 8291 y firma RFC 8292). `src/lib/avisos.ts` y `src/components/Avisos.tsx`: activarlos en la app. `public/actualizar.js`: los muestra aunque la app esté cerrada.
- `server/pagosya.ts`: conexión con PagosYa. `src/components/PanelQrAutomatico.tsx`: la pantalla del QR por pedido.
- `server/mcp.ts`: el idioma con que Claude pregunta (MCP). Qué puede preguntar está en `server/app.ts`.
- `src/lib/horarios.ts` y `src/data/precios.ts`: las reglas de horario, precio y comisión. Las usan la app, la API y el modo demo.
- `src/pages/Cuentas.tsx` y `Caseras.tsx` (equipo), con `src/components/PantallaEquipo.tsx` y `src/lib/useEquipo.ts`; `src/pages/Reglas.tsx`; `src/lib/explicarPedido.ts` (qué se le dice al vecino en cada caso).
- `server/app.ts`: la API (rutas y reglas). `server/db.ts` (Neon o PGlite), `server/esquema.ts` (tablas y catálogo inicial), `server/telegram.ts` (bot), `server/dev.ts` (servidor local), `server/prueba.ts` (prueba).
- `src/components/PanelPagoQr.tsx` (QR + subir comprobante), `Calificar.tsx`, `EntrarPuesto.tsx`; `src/pages/VendedorPedidos.tsx`; `src/lib/cliente.ts` (identidad del vecino sin login), `src/lib/imagen.ts` (compresión de la captura).
