import { INestApplication, RequestMethod, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function configureNestApp(app: INestApplication) {
  app.enableCors();
  app.setGlobalPrefix('v1', {
    exclude: [
      { path: '', method: RequestMethod.GET },
      { path: 'docs', method: RequestMethod.GET },
      { path: 'docs-json', method: RequestMethod.GET },
    ],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('MotoFlash API')
    .setDescription(
      [
        'Contrato MVP (`docs/apis-necesarias.md`). Base `/v1`. Moneda PEN. Zona `America/Lima`.',
        '',
        'Diseñado para hospedarse como **Azure Functions** (HTTP triggers) o `nest start` local.',
        '',
        '## Flujo pasajero',
        '1. `POST /v1/auth/login`',
        '2. `POST /v1/quotes`',
        '3. `POST /v1/trips`',
        '4. El piloto `POST /v1/trips/{id}/accept` → arrive → start → complete',
        '',
        '## Demo (password `demo1234`)',
        '- Pasajero `+51987654321`',
        '- Piloto `+51911112222`',
        '- Admin `admin@motoflash.pe`',
      ].join('\n'),
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('app', 'Info')
    .addTag('auth', 'Autenticación pública')
    .addTag('me', 'Perfil de la sesión')
    .addTag('places', 'Lugares')
    .addTag('quotes', 'Cotización (autoridad del servidor)')
    .addTag('drivers', 'Pilotos')
    .addTag('trips', 'Viajes y acciones')
    .addTag('users', 'Usuarios públicos')
    .addTag('admin', 'Panel dueño')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'MotoFlash API',
    jsonDocumentUrl: 'docs-json',
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      filter: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });
}
