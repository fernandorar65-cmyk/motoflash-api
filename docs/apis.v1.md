# APIs de MotoFlash

Lo que el backend publica hoy y lo que no se implementa todavía. Los nombres de campos van en inglés. La tarifa vigente sigue en pesos colombianos, con la fórmula que ya calcula `POST /rides/quote`. No se cambia hasta que exista una tarifa cerrada.

## Ya existen

No volver a crearlas.

| Método | Ruta | Qué hace |
|---|---|---|
| `GET` | `/` | Información de la API |
| `POST` | `/users` | Alta de pasajero o motero |
| `GET` | `/users` | Listado, filtro `role` |
| `GET` | `/users/:id` | Detalle |
| `PATCH` | `/users/:id/location` | Ubicación del usuario demo |
| `POST` | `/motorcycles` | Alta de moto de un `RIDER` |
| `GET` | `/motorcycles` | Listado |
| `GET` | `/motorcycles/rider/:riderId` | Moto del motero |
| `GET` | `/motorcycles/:id` | Detalle |
| `POST` | `/rides/quote` | Distancia, minutos y tarifa en `COP` |
| `POST` | `/rides` | Solicitud `REQUESTED`. Un viaje activo por pasajero |
| `GET` | `/rides` | Listado |
| `GET` | `/rides/pending` | Solicitudes cerca del motero |
| `GET` | `/rides/:id` | Detalle |
| `PATCH` | `/rides/:id/accept` | `REQUESTED` → `ACCEPTED` |
| `PATCH` | `/rides/:id/start` | `ACCEPTED` → `IN_PROGRESS` |
| `PATCH` | `/rides/:id/complete` | `IN_PROGRESS` → `COMPLETED` |
| `PATCH` | `/rides/:id/cancel` | Cancela el pasajero o el motero asignado |

Datos demo del viaje: `user-passenger-ana`, `user-rider-carlos`, `moto-carlos-1`.

## Primer corte del pasajero

Estas cuatro operaciones son las que la app todavía no tenía. El catálogo es de Lima. Los ids no son los del mock (`pardo`, `d1`).

| Método | Ruta | Qué hace |
|---|---|---|
| `GET` | `/places` | Lugares. Query: `q`, `excludeId`, `category` |
| `GET` | `/places/:id` | Un lugar |
| `GET` | `/drivers/nearby` | Pilotos `available` cerca de `lat` y `lng`. Radio `radiusKm` (5 por defecto). Orden: distancia, luego calificación |
| `POST` | `/rides/:id/rating` | 1 a 5 estrellas. Solo el pasajero, solo `COMPLETED`, una vez |

`GET /drivers/nearby` no devuelve teléfono, documento ni la coordenada del piloto. Desde Miraflores (`lat=-12.1196`, `lng=-77.0336`) hay 8 disponibles. Un origen en Bogotá no devuelve nadie.

Categorías de lugar: `business`, `mall`, `airport`, `leisure`, `residential`.

## Fuera de este corte

No implementarlos de paso.

- Sesión real: teléfono, código SMS, correo o token.
- Cambiar la tarifa a soles o a céntimos.
- Elegir piloto al crear el viaje, o que el servidor asigne uno.
- Estados `DRIVER_ON_THE_WAY`, `DRIVER_ARRIVED`, `REJECTED` y `EXPIRED`.
- Polilínea, WebSocket y posición en vivo.
- Pagos, Yape, propina, comprobante y billetera.
- Historial, cuenta, favoritos, cupones y nivel.
- SOS, PIN de abordaje y viaje compartido.
- App de piloto distinta del flujo demo que ya acepta, inicia y completa.

## Sigue bloqueado

Sin una decisión escrita no se codifica:

- Quién asigna al piloto: el pasajero o el servidor.
- La fórmula oficial de precio, moneda e impuestos.
- Si la cotización caduca.
- Cómo se entera el teléfono del estado cuando haya un piloto en vivo.
