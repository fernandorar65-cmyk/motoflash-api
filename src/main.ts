import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('MotoFlash API')
    .setDescription(
      [
        'API tipo Uber para motos: cotiza y solicita un viaje punto a punto, y un motociclista puede aceptarlo.',
        '',
        '## Flujo del viaje',
        '1. `POST /rides/quote` — cotizar origen y destino',
        '2. `POST /rides` — solicitar el viaje (`REQUESTED`)',
        '3. `GET /rides/pending` — el motero ve solicitudes cercanas',
        '4. `PATCH /rides/{id}/accept` — aceptar',
        '5. `PATCH /rides/{id}/start` — iniciar',
        '6. `PATCH /rides/{id}/complete` — completar',
        '7. `POST /rides/{id}/rating` — el pasajero califica',
        '',
        '## Catálogo del pasajero (Lima)',
        '- `GET /places` — buscar origen y destino',
        '- `GET /drivers/nearby?lat=&lng=` — pilotos disponibles',
        '',
        '## Datos de demo',
        '- Pasajero: `user-passenger-ana`',
        '- Motero: `user-rider-carlos`',
        '- Moto: `moto-carlos-1`',
        '- Origen de pilotos: lat `-12.1196`, lng `-77.0336` (Miraflores)',
      ].join('\n'),
    )
    .setVersion('1.0')
    .addTag('app', 'Información de la API')
    .addTag('users', 'Pasajeros y motociclistas')
    .addTag('motorcycles', 'Motos de los conductores')
    .addTag('rides', 'Viajes punto a punto y solicitudes')
    .addTag('places', 'Lugares de origen y destino')
    .addTag('drivers', 'Pilotos disponibles')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  const swaggerOptions = {
    customSiteTitle: 'MotoFlash API',
    jsonDocumentUrl: 'docs-json',
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'method',
      docExpansion: 'list',
      filter: true,
      displayRequestDuration: true,
    },
  };

  SwaggerModule.setup('docs', app, document, swaggerOptions);
  SwaggerModule.setup('api', app, document, swaggerOptions);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
