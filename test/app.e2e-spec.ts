import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('MotoFlash (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect((res) => {
        expect(res.body.name).toBe('MotoFlash API');
      });
  });

  it('solicita y acepta un viaje punto a punto', async () => {
    const created = await request(app.getHttpServer())
      .post('/rides')
      .send({
        passengerId: 'user-passenger-ana',
        origin: {
          lat: 4.6761,
          lng: -74.0483,
          address: 'Parque de la 93, Bogotá',
        },
        destination: {
          lat: 4.6686,
          lng: -74.0546,
          address: 'Zona T, Bogotá',
        },
      })
      .expect(201);

    expect(created.body.status).toBe('REQUESTED');

    const pending = await request(app.getHttpServer())
      .get('/rides/pending')
      .query({ riderId: 'user-rider-carlos' })
      .expect(200);

    expect(pending.body).toHaveLength(1);

    const accepted = await request(app.getHttpServer())
      .patch(`/rides/${created.body.id}/accept`)
      .send({ riderId: 'user-rider-carlos' })
      .expect(200);

    expect(accepted.body.status).toBe('ACCEPTED');
    expect(accepted.body.motorcycleId).toBe('moto-carlos-1');
  });

  it('lista lugares de Lima y pilotos cercanos', async () => {
    const places = await request(app.getHttpServer())
      .get('/places')
      .query({ q: 'larcomar' })
      .expect(200);

    expect(places.body).toHaveLength(1);
    expect(places.body[0].name).toBe('Larcomar');
    expect(places.body[0].id).not.toBe('larcomar');

    const drivers = await request(app.getHttpServer())
      .get('/drivers/nearby')
      .query({ lat: -12.1196, lng: -77.0336 })
      .expect(200);

    expect(drivers.body.length).toBeGreaterThan(0);
    expect(drivers.body[0].name).toBe('Marco Rivas');
    expect(
      drivers.body.every((driver) => driver.availability === 'available'),
    ).toBe(true);
  });
});
