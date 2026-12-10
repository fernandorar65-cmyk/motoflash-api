# Arquitectura de MotoFlash

La regla que el agente aplica en cada cambio está en `.cursor/rules/arquitectura-modular.mdc`. Este archivo es la misma decisión, para leerla en el repositorio.

## Contextos

```
src/modules/<contexto>/
  domain/            entidades y contratos, sin NestJS
  application/       servicios
  infrastructure/    almacén en memoria
  presentation/      controllers y DTOs
  <contexto>.module.ts
```

| Contexto | Dueño de |
|---|---|
| `users` | Pasajeros y moteros del flujo demo |
| `motorcycles` | Motos de esos moteros |
| `rides` | Cotización, viaje y calificación |
| `places` | Catálogo de lugares de Lima |
| `drivers` | Pilotos que ve el pasajero |

`src/common` guarda la coordenada y el cálculo geográfico. No es un contexto de negocio.

## Dependencias

Presentation depende de Application. Application depende de Domain. Infrastructure implementa el contrato declarado en `domain/` y se registra en el módulo:

```typescript
{ provide: UsersRepository, useClass: InMemoryUsersRepository }
```

Un módulo no importa el repositorio de otro. Pide el servicio que ese módulo exporta. Domain no importa NestJS, Swagger ni el almacén. El controller no decide estados, tarifas ni pertenencia.

No hace falta un use case por cada método ni un repositorio genérico. El almacén de hoy es memoria. Cuando haya base de datos, se cambia la clase de infrastructure y el contrato se queda.
