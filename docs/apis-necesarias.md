# Moto Flash — Contrato de API (backend)

Documento de referencia para el backend NestJS del MVP. Cubre pasajero, piloto y admin. La app móvil (Expo) consume REST para comandos y consultas, y WebSocket para el movimiento en vivo de los motorizados y el estado del viaje.

Base URL: `https://api.motoflash.pe/v1`  
Tiempo: `America/Lima` (`ISO-8601` con offset)  
Moneda: `PEN`  
Auth: `Authorization: Bearer <accessToken>` salvo endpoints públicos  
Roles: `passenger` | `driver` | `admin`

El **servidor es la autoridad** de tarifas, transiciones de viaje y autorización. El cliente no envía el estado final ni el precio a cobrar.

---

## 1. Convenciones

### 1.1 REST

| Acción | Método | Forma |
|---|---|---|
| Listar | `GET /recursos` | Filtros en **query params**, nunca en el path |
| Detalle | `GET /recursos/:id` | UUID |
| Crear | `POST /recursos` | Cuerpo JSON |
| Actualizar parcial | `PATCH /recursos/:id` | Solo campos mutables |
| Acción de negocio | `POST /recursos/:id/accion` | No usar `PATCH` para “aceptar” o “finalizar” |
| Eliminar / anular | `POST .../cancel` o `DELETE` si es idempotente y no hay ciclo de vida | Preferir cancelación explícita en viajes |

Recursos en **plural** y en **inglés**. Pantallas en español.

### 1.2 Query params (filtros)

- Estados: `status=IN_PROGRESS` o `status=COMPLETED,CANCELLED` (lista CSV).
- Fechas: `from` y `to` en `YYYY-MM-DD` (inclusive, zona Lima).
- Geo: `lat`, `lng`, `radiusKm` (máx. 15).
- Paginación cursor: `limit` (default 20, máx. 50) y `cursor`.
- Orden: `sort=createdAt:desc`.
- Periodos de reportes: `period=today\|week\|month`.

No usar `/trips/completed` ni `/trips/active`. Un solo listado filtrado.

### 1.3 Respuestas

Lista:

```json
{
  "data": [],
  "meta": { "nextCursor": "eyJ...", "hasMore": true }
}
```

Recurso:

```json
{ "data": {} }
```

Error:

```json
{
  "error": {
    "code": "TRIP_INVALID_TRANSITION",
    "message": "No se puede iniciar un viaje que no está en recojo.",
    "details": { "currentStatus": "DRIVER_ON_THE_WAY" }
  }
}
```

Códigos HTTP: `400` validación, `401` sesión, `403` rol, `404` no existe, `409` conflicto de estado, `422` regla de negocio, `429` rate limit.

### 1.4 Idempotencia

`POST` de creación de viaje, pago y acciones críticas aceptan `Idempotency-Key`. Reintentos con la misma clave devuelven el mismo resultado.

### 1.5 Coordenadas

`latitude` / `longitude` (WGS84). El cliente **no** registra ubicación precisa en logs. El backend guarda puntos de viaje con retención definida (p. ej. 90 días) y agrega para analytics.

---

## 2. Autenticación

Públicos.

| Método | Ruta | Uso |
|---|---|---|
| `POST` | `/auth/register` | Alta pasajero o solicitud de piloto |
| `POST` | `/auth/login` | Email/teléfono + secreto → tokens |
| `POST` | `/auth/refresh` | Rota `refreshToken` |
| `POST` | `/auth/logout` | Invalida refresh (Bearer o body) |
| `POST` | `/auth/otp/request` | OTP SMS (login Lima) |
| `POST` | `/auth/otp/verify` | Confirma OTP |

`POST /auth/login`

```json
{ "identifier": "+51987654321", "password": "••••" }
```

Respuesta:

```json
{
  "data": {
    "accessToken": "...",
    "refreshToken": "...",
    "expiresIn": 900,
    "user": { "id": "usr_...", "role": "passenger", "name": "Alejandro Morales" }
  }
}
```

Un usuario tiene **un rol activo**. El admin no comparte sesión con pasajero/piloto. Cambio de rol = otro login (como el mock actual).

---

## 3. Usuario y perfil

| Método | Ruta | Roles | Uso |
|---|---|---|---|
| `GET` | `/me` | todos | Perfil de la sesión |
| `PATCH` | `/me` | todos | Nombre, foto, teléfono |
| `PATCH` | `/me/password` | todos | Cambio de clave |
| `GET` | `/me/stats` | passenger, driver | Rating, viajes, aceptación |
| `POST` | `/me/device-tokens` | todos | Push Expo |
| `DELETE` | `/me/device-tokens/:token` | todos | Baja de dispositivo |

`GET /me` incluye rol, foto, distrito y flags de documentos (piloto).

---

## 4. Lugares y cotización

La tarifa **no** se calcula en el cliente.

| Método | Ruta | Roles | Query / cuerpo |
|---|---|---|---|
| `GET` | `/places` | passenger, driver | `q`, `lat`, `lng`, `category`, `limit` |
| `GET` | `/places/:id` | passenger, driver | — |
| `GET` | `/places/recent` | passenger | `limit` |
| `POST` | `/quotes` | passenger | origen, destino, `service` |

`GET /places?q=kennedy&lat=-12.12&lng=-77.03&category=leisure`

`POST /quotes`

```json
{
  "origin": { "latitude": -12.1217, "longitude": -77.0306, "placeId": "plc_kennedy" },
  "destination": { "latitude": -12.0858, "longitude": -76.9772, "placeId": "plc_jockey" },
  "service": "STANDARD"
}
```

Respuesta (autoridad del servidor):

```json
{
  "data": {
    "quoteId": "quo_...",
    "farePen": 18.00,
    "distanceKm": 6.4,
    "durationMinutes": 16,
    "pickupMinutes": 4,
    "expiresAt": "2026-12-11T05:20:00-05:00"
  }
}
```

`quoteId` caduca (p. ej. 3 min). Crear un viaje exige un quote vigente.

---

## 5. Pilotos (disponibilidad y cercanía)

| Método | Ruta | Roles | Query |
|---|---|---|---|
| `GET` | `/drivers` | passenger, admin | `lat`, `lng`, `radiusKm`, `status`, `limit` |
| `GET` | `/drivers/:id` | passenger, admin, self | — |
| `GET` | `/drivers/:id/reviews` | passenger | `cursor`, `limit` |
| `PATCH` | `/drivers/me/availability` | driver | `{ "status": "available" }` |
| `GET` | `/drivers/me/documents` | driver | `status` |
| `POST` | `/drivers/me/documents` | driver | multipart |
| `PATCH` | `/drivers/me/vehicle` | driver | placa, modelo, color, cc |

`GET /drivers?lat=-12.12&lng=-77.03&radiusKm=3&status=available`

`status` del piloto en línea: `available` | `busy` | `offline`.

`PATCH /drivers/me/availability` es el toggle **Online** del piloto. Offline deja de publicar ubicación y sale del radar.

Documentos: `GET /drivers/me/documents?status=valid,expiring`

---

## 6. Viajes

### 6.1 Estados (fuente de verdad)

```text
REQUESTED → SEARCHING_DRIVER → NEGOTIATING → ACCEPTED
  → DRIVER_ON_THE_WAY → DRIVER_ARRIVED → IN_PROGRESS → COMPLETED

REQUESTED | SEARCHING_DRIVER | NEGOTIATING | ACCEPTED | DRIVER_ON_THE_WAY
  → CANCELLED | EXPIRED

SEARCHING_DRIVER | NEGOTIATING → (sin piloto) EXPIRED
```

El cliente **no** hace `PATCH { status }`. Solo acciones:

| Acción UI | Endpoint | Quién | Desde | Hacia |
|---|---|---|---|---|
| Confirmar viaje | `POST /trips` | passenger | — | `SEARCHING_DRIVER` |
| Aceptar solicitud | `POST /trips/:id/accept` | driver | `SEARCHING_DRIVER` / `NEGOTIATING` | `ACCEPTED` → `DRIVER_ON_THE_WAY` |
| Rechazar | `POST /trips/:id/reject` | driver | `SEARCHING_DRIVER` / `NEGOTIATING` | el viaje sigue buscando a otros |
| Llegué | `POST /trips/:id/arrive` | driver | `DRIVER_ON_THE_WAY` | `DRIVER_ARRIVED` |
| Iniciar viaje | `POST /trips/:id/start` | driver | `DRIVER_ARRIVED` | `IN_PROGRESS` |
| Finalizar | `POST /trips/:id/complete` | driver | `IN_PROGRESS` | `COMPLETED` |
| Cancelar | `POST /trips/:id/cancel` | passenger o driver | ver `canCancel` | `CANCELLED` |

El movimiento al destino **no** empieza hasta `start`. Coincide con el botón **Iniciar viaje**.

### 6.2 Colección y detalle

| Método | Ruta | Roles |
|---|---|---|
| `POST` | `/trips` | passenger |
| `GET` | `/trips` | passenger, driver, admin |
| `GET` | `/trips/:id` | participantes o admin |
| `GET` | `/trips/active` | passenger, driver | atajo: el viaje no terminal de la sesión |

`GET /trips` (el mismo recurso, distinto filtro por rol):

Pasajero — historial / actividad:

```
GET /trips?status=COMPLETED,CANCELLED&from=2026-12-01&to=2026-12-11&sort=createdAt:desc&limit=20
```

Piloto — solicitudes cercanas (mapa Inicio):

```
GET /trips?status=SEARCHING_DRIVER,NEGOTIATING&lat=-12.12&lng=-77.03&radiusKm=4&sort=createdAt:desc
```

Piloto — activos vs completados:

```
GET /trips?status=DRIVER_ON_THE_WAY,DRIVER_ARRIVED,IN_PROGRESS
GET /trips?status=COMPLETED&period=today
```

Admin — panel y reportes:

```
GET /trips?status=IN_PROGRESS,COMPLETED&from=2026-12-11&to=2026-12-11&limit=20
GET /trips?q=MF-8492
```

`POST /trips`

```json
{
  "quoteId": "quo_...",
  "offeredFarePen": 18.00,
  "paymentMethod": "CASH",
  "notes": null
}
```

`offeredFarePen` es la **oferta del pasajero** (modelo inDrive). El servidor valida rango respecto al quote. Si el piloto acepta tal cual → `ACCEPTED`. Si contraoferta → `NEGOTIATING`.

### 6.3 Negociación (ofertas)

| Método | Ruta | Roles |
|---|---|---|
| `GET` | `/trips/:id/offers` | participantes |
| `POST` | `/trips/:id/offers` | passenger, driver |
| `POST` | `/trips/:id/offers/:offerId/accept` | contraparte |

`GET /trips/:id/offers?status=PENDING`

---

## 7. Chat del viaje

REST para historial; WebSocket para tiempo real.

| Método | Ruta | Roles | Query |
|---|---|---|---|
| `GET` | `/trips/:id/messages` | participantes | `cursor`, `limit` |
| `POST` | `/trips/:id/messages` | participantes | `{ "text": "..." }` |
| `POST` | `/trips/:id/messages/:messageId/read` | destinatario | — |

Chat disponible desde `DRIVER_ON_THE_WAY` hasta `IN_PROGRESS`. No persistir datos sensibles innecesarios.

---

## 8. Calificaciones

| Método | Ruta | Roles |
|---|---|---|
| `POST` | `/trips/:id/ratings` | passenger (al piloto), driver (al pasajero) |
| `GET` | `/users/:id/ratings` | público autenticado | `cursor` |

```json
{ "stars": 5, "tags": ["casco", "puntual"], "comment": "Bien" }
```

Solo con viaje `COMPLETED`. Una calificación por rol.

---

## 9. Pagos y billetera

El cobro real lo confirma el servidor. Efectivo y Yape en MVP.

| Método | Ruta | Roles | Query |
|---|---|---|---|
| `GET` | `/me/payment-methods` | passenger | — |
| `POST` | `/me/payment-methods` | passenger | Yape / efectivo |
| `GET` | `/trips/:id/payment` | participantes | — |
| `POST` | `/trips/:id/payment/confirm` | driver | efectivo recibido |
| `GET` | `/me/wallet` | driver, passenger | — |
| `GET` | `/me/wallet/ledger` | driver | `from`, `to`, `type`, `cursor` |

`GET /me/wallet/ledger?type=TRIP_PAYOUT,COMMISSION&from=2026-12-01`

---

## 10. Favoritos, seguridad, notificaciones

| Método | Ruta | Roles | Query |
|---|---|---|---|
| `GET` | `/me/favorites` | passenger | — |
| `POST` | `/me/favorites` | passenger | casa / trabajo / custom |
| `DELETE` | `/me/favorites/:id` | passenger | — |
| `GET` | `/me/emergency-contacts` | passenger, driver | — |
| `PUT` | `/me/emergency-contacts` | passenger, driver | lista (máx. 3) |
| `POST` | `/trips/:id/sos` | participantes | dispara alerta + 105 info |
| `GET` | `/me/notifications` | todos | `unread=true`, `cursor` |
| `POST` | `/me/notifications/:id/read` | todos | — |
| `POST` | `/me/notifications/read-all` | todos | — |

---

## 11. Ganancias del piloto

No copiar el dashboard admin. Recurso del piloto autenticado.

| Método | Ruta | Query |
|---|---|---|
| `GET` | `/drivers/me/earnings` | `period=today\|week\|month` |
| `GET` | `/drivers/me/earnings/days` | `from`, `to` (serie diaria) |
| `GET` | `/drivers/me/trips` | alias de `GET /trips?role=driver` |

`GET /drivers/me/earnings?period=today`

```json
{
  "data": {
    "period": "today",
    "totalPen": 86.50,
    "tripsCompleted": 6,
    "hoursOnline": 4.2,
    "averagePen": 14.40,
    "changePercent": 18,
    "weekTotalPen": 412.00
  }
}
```

---

## 12. Admin (dueño)

Prefijo `/admin`. Solo rol `admin`.

| Método | Ruta | Query | Pantalla |
|---|---|---|---|
| `GET` | `/admin/metrics` | `period` | Resumen: viajes, ingresos, moteros, pasajeros |
| `GET` | `/admin/metrics/series` | `metric=trips\|revenue`, `from`, `to`, `granularity=day` | Gráfico 7 días |
| `GET` | `/admin/trips` | `status`, `from`, `to`, `q`, `cursor` | Viajes recientes |
| `GET` | `/admin/drivers` | `status`, `q`, `cursor` | Moteros |
| `GET` | `/admin/drivers/:id` | — | Ficha |
| `GET` | `/admin/earnings` | `period` | Comisión vs pagos a moteros |
| `GET` | `/admin/earnings/leaders` | `period`, `limit` | Top moteros |
| `GET` | `/admin/reports` | `type`, `from`, `to` | Reportes |
| `POST` | `/admin/reports/exports` | body `type`, `format=csv\|pdf` | Exportar (job) |
| `GET` | `/admin/reports/exports/:id` | — | Estado / URL firmada |
| `GET` | `/admin/settings` | — | Comisión, ciudad |
| `PATCH` | `/admin/settings` | comisión %, metas | Ajustes |

`GET /admin/metrics?period=today`

`GET /admin/trips?status=IN_PROGRESS,COMPLETED&limit=20`

`GET /admin/earnings?period=week` → total, `commissionPercent`, `commissionPen`, `driverPayoutPen`, serie diaria.

`GET /admin/earnings/leaders?period=week&limit=10`

`GET /admin/reports?type=cancellations,peak_hours,districts,payment_methods&from=2026-12-01`

Ubicación en vivo de un viaje (soporte / SOS): el admin se une al room WebSocket del viaje; no hay polling de coordenadas.

---

## 13. WebSocket — movimiento de motorizados

Protocolo: **Socket.IO** (NestJS gateway), transporte `wss`. Una conexión por sesión.

URL: `wss://api.motoflash.pe/realtime`  
Auth: `auth.token = accessToken` en el handshake.  
Si el token expira: desconectar y forzar refresh; no reintentar en bucle.

### 13.1 Rooms

| Room | Quién entra | Para qué |
|---|---|---|
| `user:{userId}` | el propio usuario | notificaciones, SOS ack |
| `trip:{tripId}` | pasajero, piloto asignado, admin (SOS) | estado, chat, ubicación del viaje |
| `geo:{h3}` | pasajero en mapa de búsqueda | motos cercanas disponibles |
| `driver:{driverId}` | el piloto | solicitudes nuevas en su zona |

H3 resolución ~8–9 (radio ~200–500 m). El servidor reasigna el room `geo` si el pasajero se mueve.

### 13.2 Cliente → servidor

| Evento | Quién | Payload | Notas |
|---|---|---|---|
| `presence.subscribe` | passenger | `{ "lat", "lng", "radiusKm" }` | radar de motos |
| `presence.unsubscribe` | passenger | — | sale del mapa |
| `driver.location.update` | driver | ver abajo | **throttling obligatorio** |
| `trip.subscribe` | participantes | `{ "tripId" }` | el servidor valida membresía |
| `chat.message.send` | participantes | `{ "tripId", "text", "clientId" }` | `clientId` evita duplicados |
| `driver.heartbeat` | driver | `{ "status": "available" }` | si no llega en 20 s → `offline` |

`driver.location.update`

```json
{
  "latitude": -12.1214,
  "longitude": -77.0298,
  "heading": 42,
  "speedKmh": 28,
  "accuracyM": 8,
  "recordedAt": "2026-12-11T00:18:02.410-05:00"
}
```

Reglas de ubicación del piloto:

- Solo con `available` / `busy` y viaje activo o en línea.
- Mínimo **2–4 s** entre envíos (el servidor descarta más frecuentes).
- Precisión > 50 m se ignora o se marca `lowAccuracy`.
- En background el SO puede degradar; el cliente no asume socket eterno.
- Al `offline` o logout: dejar de emitir y borrar last-known del radar (no del historial del viaje).

### 13.3 Servidor → cliente

| Evento | Destino | Payload |
|---|---|---|
| `drivers.nearby.updated` | `geo:{h3}` | lista compacta `{ id, lat, lng, heading, minutes }` |
| `driver.location.updated` | `trip:{tripId}` | posición del piloto asignado |
| `trip.status.changed` | `trip:{tripId}` | `{ tripId, status, at }` |
| `trip.offer.created` | `trip:{tripId}` | contraoferta |
| `chat.message.created` | `trip:{tripId}` | mensaje |
| `trip.request.available` | `driver:{id}` | nueva solicitud cercana |
| `trip.request.removed` | `driver:{id}` | otro piloto aceptó / expiró |
| `sos.raised` | `trip:{id}` + `user:{admin}` | alerta |
| `session.revoked` | `user:{id}` | forzar logout |

Tras reconexión: el cliente hace `GET /trips/active` y `GET /trips/:id` y vuelve a `trip.subscribe`. El socket **no** es la fuente de verdad del estado.

### 13.4 Qué no va por WebSocket

- Login, cotizar, crear viaje, calificar, exportar reportes, ledger.
- Historial paginado.
- Subida de documentos.

---

## 14. Rate limits (orientativos)

| Recurso | Límite |
|---|---|
| `POST /auth/login` | 10 / 10 min / IP |
| `POST /quotes` | 30 / min / usuario |
| `driver.location.update` | 30 / min / piloto (además del throttle 2–4 s) |
| `POST /trips/:id/messages` | 20 / min |
| `POST /trips/:id/sos` | 3 / viaje |

---

## 15. Mapa pantalla → API

### Pasajero

| Pantalla | REST | Tiempo real |
|---|---|---|
| Login | `POST /auth/login` | — |
| Inicio / mapa | `GET /drivers?status=available&lat&lng` | `presence.subscribe` + `drivers.nearby.updated` |
| Buscar destino | `GET /places?q=` | — |
| Elegir moto | `POST /quotes` | — |
| Confirmar | `POST /trips` | `trip.subscribe` |
| Piloto en camino | `GET /trips/:id`, messages | `driver.location.updated`, `trip.status.changed` |
| Chat | `GET/POST /trips/:id/messages` | `chat.message.*` |
| Iniciar no aplica | espera `DRIVER_ARRIVED` | — |
| Viaje en curso | `GET /trips/:id` | ubicación + status |
| Calificar | `POST /trips/:id/ratings` | — |
| Actividad | `GET /trips?status=COMPLETED,CANCELLED` | — |
| Cuenta | `GET /me`, `GET /me/stats` | — |
| SOS | `POST /trips/:id/sos` | `sos.raised` |

### Piloto

| Pantalla | REST | Tiempo real |
|---|---|---|
| Online | `PATCH /drivers/me/availability` | heartbeat + `driver.location.update` |
| Solicitudes cercanas | `GET /trips?status=SEARCHING_DRIVER,NEGOTIATING&lat&lng` | `trip.request.available` |
| Detalle / aceptar | `GET /trips/:id`, `POST /trips/:id/accept` | — |
| En camino / Llegué | `POST /trips/:id/arrive` | room del viaje |
| Iniciar viaje | `POST /trips/:id/start` | — |
| Finalizar | `POST /trips/:id/complete` | — |
| Viajes | `GET /trips?status=` | — |
| Ganancias | `GET /drivers/me/earnings?period=` | — |
| Perfil / documentos | `GET /me`, `GET /drivers/me/documents` | — |

### Admin

| Pantalla | REST | Tiempo real |
|---|---|---|
| Resumen | `GET /admin/metrics?period=today`, `GET /admin/metrics/series`, `GET /admin/trips` | opcional: contadores |
| Reportes | `GET /admin/reports`, `POST /admin/reports/exports` | — |
| Ganancias | `GET /admin/earnings?period=`, `GET /admin/earnings/leaders` | — |
| Ajustes | `GET/PATCH /admin/settings` | — |
| SOS / viaje | `GET /trips/:id` + join `trip:{id}` | ubicación del motorizado |

---

## 16. Encabezados y clientes

```
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept-Language: es-PE
Idempotency-Key: <uuid>   // POST críticos
X-Client-Version: 1.0.0
```

Timeouts: REST 15 s; quotes 8 s. Cancelar requests al desmontar (TanStack Query / Axios).

Tokens en **Secure Store**, nunca AsyncStorage. `EXPO_PUBLIC_*` no lleva secretos.

---

## 17. Fuera de alcance (no inventar ahora)

- Microservicios por dominio.
- Precio cerrado 100 % en cliente.
- Tracking continuo de pasajeros sin viaje activo.
- Almacenar contraseñas en claro.
- Reintentos automáticos de `POST /trips` o pagos sin `Idempotency-Key`.

Cuando el backend exista: implementar los repositorios en `features/*/infrastructure`, mapear DTO → entidades, y conectar el socket en `core/socket` sin guardar el objeto Socket en Zustand.
