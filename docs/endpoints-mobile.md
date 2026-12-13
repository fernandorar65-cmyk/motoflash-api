# MotoFlash — Endpoints para app móvil

Referencia HTTP del backend actual. Pensada para Expo/React Native consumiendo REST.

---

## Base y convenciones

| Concepto | Valor |
|---|---|
| Producción (objetivo) | `https://api.motoflash.pe/v1` |
| Desarrollo local | `http://localhost:3000/v1` |
| Prefijo API | `/v1` (excepto raíz y Swagger) |
| Moneda | `PEN` |
| Zona horaria | `America/Lima` (fechas `ISO-8601` con `-05:00`) |
| Roles | `passenger` \| `driver` \| `admin` |
| Swagger UI | `GET /docs` |
| OpenAPI JSON | `GET /docs-json` |

### Headers recomendados

```http
Authorization: Bearer <accessToken>
Content-Type: application/json
Accept-Language: es-PE
X-Client-Version: 1.0.0
Idempotency-Key: <uuid>          # opcional en POST críticos (trips, pagos)
```

### Respuesta exitosa (envelope)

```json
{
  "data": { }
}
```

Listas paginadas:

```json
{
  "data": [ ],
  "meta": {
    "nextCursor": "eyJ...",
    "hasMore": true
  }
}
```

### Error

```json
{
  "error": {
    "code": "TRIP_INVALID_TRANSITION",
    "message": "Texto para el usuario",
    "details": { }
  }
}
```

Códigos HTTP habituales: `400` validación · `401` sin sesión · `403` rol · `404` no existe · `409` conflicto · `422` regla de negocio.

### Autenticación

- Casi todo requiere `Authorization: Bearer <accessToken>`.
- Solo rutas bajo **Auth** y `GET /` son públicas.
- Un usuario = **un rol activo**. Cambiar de pasajero a piloto = otro login.
- `accessToken` ~15 min; renovar con `POST /v1/auth/refresh`.

### Credenciales demo (dev)

| Rol | Identificador | Contraseña |
|---|---|---|
| Pasajero | `+51987654321` | `demo1234` |
| Piloto | `+51911112222` | `demo1234` |
| Admin | `admin@motoflash.pe` | `demo1234` |

---

## 0. Info

| Método | Ruta | Auth | Notas |
|---|---|---|---|
| `GET` | `/` | No | Nombre API, versión, enlaces a docs |

---

## 1. Auth (público)

| Método | Ruta | Body |
|---|---|---|
| `POST` | `/v1/auth/register` | `{ "name", "identifier", "password", "role": "passenger" \| "driver" }` |
| `POST` | `/v1/auth/login` | `{ "identifier", "password" }` |
| `POST` | `/v1/auth/refresh` | `{ "refreshToken" }` |
| `POST` | `/v1/auth/logout` | `{ "refreshToken" }` (opcional) |
| `POST` | `/v1/auth/otp/request` | `{ "identifier" }` |
| `POST` | `/v1/auth/otp/verify` | `{ "identifier", "code" }` |

**Respuesta login / register / otp verify:**

```json
{
  "data": {
    "accessToken": "...",
    "refreshToken": "...",
    "expiresIn": 900,
    "user": {
      "id": "usr_...",
      "role": "passenger",
      "name": "Alejandro Morales"
    }
  }
}
```

En desarrollo, `POST /v1/auth/otp/request` puede incluir `debugCode` en la respuesta (no en producción).

---

## 2. Perfil (`/me`)

| Método | Ruta | Roles | Body / query |
|---|---|---|---|
| `GET` | `/v1/me` | todos | Perfil: rol, foto, distrito, flags documentos (piloto) |
| `PATCH` | `/v1/me` | todos | `{ "name"?, "phone"?, "photoUrl"?, "district"? }` |
| `PATCH` | `/v1/me/password` | todos | `{ "currentPassword", "newPassword" }` |
| `GET` | `/v1/me/stats` | passenger, driver | Rating, viajes, aceptación |
| `POST` | `/v1/me/device-tokens` | todos | `{ "token" }` — push Expo |
| `DELETE` | `/v1/me/device-tokens/:token` | todos | Baja dispositivo |

### Pagos y billetera

| Método | Ruta | Roles | Notas |
|---|---|---|---|
| `GET` | `/v1/me/payment-methods` | passenger | |
| `POST` | `/v1/me/payment-methods` | passenger | `{ "type": "CASH" \| "YAPE", "label"? }` |
| `GET` | `/v1/me/wallet` | passenger, driver | Saldo |
| `GET` | `/v1/me/wallet/ledger` | driver | Query: `type`, `from`, `to`, `cursor`, `limit` |

### Favoritos, emergencia, notificaciones

| Método | Ruta | Roles | Notas |
|---|---|---|---|
| `GET` | `/v1/me/favorites` | passenger | |
| `POST` | `/v1/me/favorites` | passenger | `{ "label", "kind": "home"\|"work"\|"custom", "latitude", "longitude", "address" }` |
| `DELETE` | `/v1/me/favorites/:id` | passenger | |
| `GET` | `/v1/me/emergency-contacts` | passenger, driver | |
| `PUT` | `/v1/me/emergency-contacts` | passenger, driver | `{ "contacts": [{ "name", "phone" }] }` — máx. 3 |
| `GET` | `/v1/me/notifications` | todos | Query: `unread=true`, `cursor`, `limit` |
| `POST` | `/v1/me/notifications/:id/read` | todos | |
| `POST` | `/v1/me/notifications/read-all` | todos | |

---

## 3. Lugares

| Método | Ruta | Roles | Query |
|---|---|---|---|
| `GET` | `/v1/places` | passenger, driver | `q`, `lat`, `lng`, `category`, `limit` |
| `GET` | `/v1/places/recent` | passenger | `limit` |
| `GET` | `/v1/places/:id` | passenger, driver | |

Lugares demo útiles: `plc_kennedy`, `plc_jockey`, `plc_larcomar`, `plc_armas`.

---

## 4. Cotización (solo servidor calcula tarifa)

| Método | Ruta | Roles | Body |
|---|---|---|---|
| `POST` | `/v1/quotes` | passenger | Ver ejemplo abajo |

```json
{
  "origin": {
    "latitude": -12.1217,
    "longitude": -77.0306,
    "placeId": "plc_kennedy"
  },
  "destination": {
    "latitude": -12.0858,
    "longitude": -76.9772,
    "placeId": "plc_jockey"
  },
  "service": "STANDARD"
}
```

**Respuesta:**

```json
{
  "data": {
    "quoteId": "quo_...",
    "farePen": 18.0,
    "distanceKm": 6.4,
    "durationMinutes": 16,
    "pickupMinutes": 4,
    "expiresAt": "2026-12-11T05:20:00-05:00",
    "service": "STANDARD",
    "origin": { },
    "destination": { }
  }
}
```

El `quoteId` caduca (~3 min). Crear viaje exige quote vigente.

---

## 5. Pilotos

| Método | Ruta | Roles | Query / body |
|---|---|---|---|
| `GET` | `/v1/drivers` | passenger, admin | `lat`, `lng`, `radiusKm` (máx. 15), `status`, `limit` |
| `GET` | `/v1/drivers/:id` | passenger, admin, self | Ficha pública |
| `GET` | `/v1/drivers/:id/reviews` | passenger | `cursor`, `limit` |
| `PATCH` | `/v1/drivers/me/availability` | driver | `{ "status": "available" \| "busy" \| "offline" }` — toggle Online |
| `GET` | `/v1/drivers/me/documents` | driver | `status` (CSV: `valid,expiring`) |
| `POST` | `/v1/drivers/me/documents` | driver | MVP JSON: `{ "type", "fileName" }` (multipart pendiente) |
| `PATCH` | `/v1/drivers/me/vehicle` | driver | `{ "plate"?, "model"?, "color"?, "cc"? }` |
| `GET` | `/v1/drivers/me/earnings` | driver | `period=today\|week\|month` |
| `GET` | `/v1/drivers/me/earnings/days` | driver | `from`, `to` |
| `GET` | `/v1/drivers/me/trips` | driver | `status`, `cursor`, `limit` — alias de viajes del piloto |

---

## 6. Viajes (`trips`)

### Estados (no enviar status desde el cliente)

```text
SEARCHING_DRIVER → NEGOTIATING → DRIVER_ON_THE_WAY → DRIVER_ARRIVED → IN_PROGRESS → COMPLETED
Cancelable → CANCELLED
Sin piloto a tiempo → EXPIRED (timer aún no automatizado en backend)
```

El cliente solo llama **acciones** (`POST`), nunca `PATCH { status }`.

### Colección

| Método | Ruta | Roles | Query |
|---|---|---|---|
| `POST` | `/v1/trips` | passenger | Crear viaje |
| `GET` | `/v1/trips` | passenger, driver, admin | `status`, `from`, `to`, `lat`, `lng`, `radiusKm`, `q`, `period`, `sort`, `cursor`, `limit` |
| `GET` | `/v1/trips/active` | passenger, driver | Viaje no terminal de la sesión |
| `GET` | `/v1/trips/:id` | participantes / admin | Detalle |

**Crear viaje:**

```json
{
  "quoteId": "quo_...",
  "offeredFarePen": 18.0,
  "paymentMethod": "CASH",
  "notes": null
}
```

`offeredFarePen` es la oferta del pasajero (estilo inDrive). El servidor valida ±30% respecto al quote.

**Ejemplos de listado:**

```http
# Pasajero — historial
GET /v1/trips?status=COMPLETED,CANCELLED&from=2026-12-01&to=2026-12-11&sort=createdAt:desc&limit=20

# Piloto — solicitudes cercanas
GET /v1/trips?status=SEARCHING_DRIVER,NEGOTIATING&lat=-12.12&lng=-77.03&radiusKm=4

# Piloto — activos
GET /v1/trips?status=DRIVER_ON_THE_WAY,DRIVER_ARRIVED,IN_PROGRESS
```

### Acciones (piloto / pasajero)

| Método | Ruta | Quién | Efecto |
|---|---|---|---|
| `POST` | `/v1/trips/:id/accept` | driver | Asigna piloto → `DRIVER_ON_THE_WAY` |
| `POST` | `/v1/trips/:id/reject` | driver | Sigue buscando otros |
| `POST` | `/v1/trips/:id/arrive` | driver | `DRIVER_ARRIVED` |
| `POST` | `/v1/trips/:id/start` | driver | `IN_PROGRESS` |
| `POST` | `/v1/trips/:id/complete` | driver | `COMPLETED` |
| `POST` | `/v1/trips/:id/cancel` | passenger o driver | `{ "reason" }` → `CANCELLED` |

Campo útil en detalle: `canCancel`, `canStart`.

### Negociación (ofertas)

| Método | Ruta | Roles | Notas |
|---|---|---|---|
| `GET` | `/v1/trips/:id/offers` | participantes | `?status=PENDING` |
| `POST` | `/v1/trips/:id/offers` | passenger, driver | `{ "farePen" }` → puede pasar a `NEGOTIATING` |
| `POST` | `/v1/trips/:id/offers/:offerId/accept` | contraparte | Acepta contraoferta |

### Chat (REST; tiempo real vía WebSocket pendiente)

| Método | Ruta | Roles | Notas |
|---|---|---|---|
| `GET` | `/v1/trips/:id/messages` | participantes | `cursor`, `limit` |
| `POST` | `/v1/trips/:id/messages` | participantes | `{ "text" }` |
| `POST` | `/v1/trips/:id/messages/:messageId/read` | destinatario | |

Disponible desde `DRIVER_ON_THE_WAY` hasta `IN_PROGRESS`.

### Calificación, pago, SOS

| Método | Ruta | Roles | Body |
|---|---|---|---|
| `POST` | `/v1/trips/:id/ratings` | passenger, driver | `{ "stars", "tags"?, "comment"? }` — solo `COMPLETED` |
| `GET` | `/v1/trips/:id/payment` | participantes | Estado del cobro |
| `POST` | `/v1/trips/:id/payment/confirm` | driver | Efectivo recibido |
| `POST` | `/v1/trips/:id/sos` | participantes | Alerta + info policía `105` |

---

## 7. Usuarios (público autenticado)

| Método | Ruta | Notas |
|---|---|---|
| `GET` | `/v1/users/:id/ratings` | Reseñas de un usuario — `cursor`, `limit` |

---

## 8. Admin (`role: admin`)

Prefijo `/v1/admin`. Todas requieren token de admin.

| Método | Ruta | Query / body |
|---|---|---|
| `GET` | `/v1/admin/metrics` | `period` |
| `GET` | `/v1/admin/metrics/series` | `metric=trips\|revenue`, `from`, `to` |
| `GET` | `/v1/admin/trips` | `status`, `from`, `to`, `q`, `cursor`, `limit` |
| `GET` | `/v1/admin/drivers` | `status`, `q`, `cursor`, `limit` |
| `GET` | `/v1/admin/drivers/:id` | Ficha |
| `GET` | `/v1/admin/earnings` | `period` |
| `GET` | `/v1/admin/earnings/leaders` | `period`, `limit` |
| `GET` | `/v1/admin/reports` | `type` |
| `POST` | `/v1/admin/reports/exports` | `{ "type", "format": "csv"\|"pdf" }` |
| `GET` | `/v1/admin/reports/exports/:id` | Estado export |
| `GET` | `/v1/admin/settings` | |
| `PATCH` | `/v1/admin/settings` | `{ "commissionPercent"?, "city"? }` |

---

## Flujos por pantalla (resumen)

### Pasajero

1. `POST /v1/auth/login`
2. `GET /v1/places?q=` o `GET /v1/places/recent`
3. `GET /v1/drivers?status=available&lat=&lng=` — mapa
4. `POST /v1/quotes`
5. `POST /v1/trips`
6. Polling o WebSocket (futuro): `GET /v1/trips/active` / `GET /v1/trips/:id`
7. Chat: `GET/POST /v1/trips/:id/messages`
8. `POST /v1/trips/:id/ratings`
9. Actividad: `GET /v1/trips?status=COMPLETED,CANCELLED`

### Piloto

1. `POST /v1/auth/login`
2. `PATCH /v1/drivers/me/availability` — Online
3. `GET /v1/trips?status=SEARCHING_DRIVER,NEGOTIATING&lat=&lng=`
4. `POST /v1/trips/:id/accept` → `arrive` → `start` → `complete`
5. `POST /v1/trips/:id/payment/confirm` (efectivo)
6. `GET /v1/drivers/me/earnings?period=today`

---

## Coordenadas

Usar **`latitude`** y **`longitude`** (WGS84) en quotes y trips. En respuestas de lugares y viajes pueden venir además `placeId`, `address`, `name`.

---

## Pendiente en backend (no bloquees la app, pero ten en cuenta)

| Tema | Estado |
|---|---|
| WebSocket `/realtime` (ubicación, status, chat live) | No implementado — usar REST + polling por ahora |
| Persistencia (DB) | En memoria — datos se pierden al reiniciar |
| OTP SMS real | Solo `debugCode` en dev |
| Subida documentos piloto | JSON, no multipart |
| Push Expo | Solo registro de token |
| Expiración automática de viajes | Manual / futuro |

---

## Índice rápido (método + ruta)

| # | Método | Ruta |
|---|---|---|
| 1 | GET | `/` |
| 2 | POST | `/v1/auth/register` |
| 3 | POST | `/v1/auth/login` |
| 4 | POST | `/v1/auth/refresh` |
| 5 | POST | `/v1/auth/logout` |
| 6 | POST | `/v1/auth/otp/request` |
| 7 | POST | `/v1/auth/otp/verify` |
| 8 | GET | `/v1/me` |
| 9 | PATCH | `/v1/me` |
| 10 | PATCH | `/v1/me/password` |
| 11 | GET | `/v1/me/stats` |
| 12 | POST | `/v1/me/device-tokens` |
| 13 | DELETE | `/v1/me/device-tokens/:token` |
| 14 | GET | `/v1/me/payment-methods` |
| 15 | POST | `/v1/me/payment-methods` |
| 16 | GET | `/v1/me/wallet` |
| 17 | GET | `/v1/me/wallet/ledger` |
| 18 | GET | `/v1/me/favorites` |
| 19 | POST | `/v1/me/favorites` |
| 20 | DELETE | `/v1/me/favorites/:id` |
| 21 | GET | `/v1/me/emergency-contacts` |
| 22 | PUT | `/v1/me/emergency-contacts` |
| 23 | GET | `/v1/me/notifications` |
| 24 | POST | `/v1/me/notifications/:id/read` |
| 25 | POST | `/v1/me/notifications/read-all` |
| 26 | GET | `/v1/places` |
| 27 | GET | `/v1/places/recent` |
| 28 | GET | `/v1/places/:id` |
| 29 | POST | `/v1/quotes` |
| 30 | GET | `/v1/drivers` |
| 31 | PATCH | `/v1/drivers/me/availability` |
| 32 | GET | `/v1/drivers/me/documents` |
| 33 | POST | `/v1/drivers/me/documents` |
| 34 | PATCH | `/v1/drivers/me/vehicle` |
| 35 | GET | `/v1/drivers/me/earnings` |
| 36 | GET | `/v1/drivers/me/earnings/days` |
| 37 | GET | `/v1/drivers/me/trips` |
| 38 | GET | `/v1/drivers/:id/reviews` |
| 39 | GET | `/v1/drivers/:id` |
| 40 | POST | `/v1/trips` |
| 41 | GET | `/v1/trips` |
| 42 | GET | `/v1/trips/active` |
| 43 | GET | `/v1/trips/:id` |
| 44 | POST | `/v1/trips/:id/accept` |
| 45 | POST | `/v1/trips/:id/reject` |
| 46 | POST | `/v1/trips/:id/arrive` |
| 47 | POST | `/v1/trips/:id/start` |
| 48 | POST | `/v1/trips/:id/complete` |
| 49 | POST | `/v1/trips/:id/cancel` |
| 50 | GET | `/v1/trips/:id/offers` |
| 51 | POST | `/v1/trips/:id/offers` |
| 52 | POST | `/v1/trips/:id/offers/:offerId/accept` |
| 53 | GET | `/v1/trips/:id/messages` |
| 54 | POST | `/v1/trips/:id/messages` |
| 55 | POST | `/v1/trips/:id/messages/:messageId/read` |
| 56 | POST | `/v1/trips/:id/ratings` |
| 57 | GET | `/v1/trips/:id/payment` |
| 58 | POST | `/v1/trips/:id/payment/confirm` |
| 59 | POST | `/v1/trips/:id/sos` |
| 60 | GET | `/v1/users/:id/ratings` |
| 61–72 | — | `/v1/admin/*` (12 rutas, ver sección 8) |

Documento generado para alineación con `docs/apis-necesarias.md` y el código en `src/**/**.controller.ts`.