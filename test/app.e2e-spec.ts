import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureNestApp } from './../src/bootstrap';

describe('MotoFlash contract (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureNestApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect((res) => {
        expect(res.body.data.name).toBe('MotoFlash API');
      });
  });

  it('login → quote → trip → accept', async () => {
    const passengerLogin = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ identifier: '+51987654321', password: 'demo1234' })
      .expect(201);

    const passengerToken = passengerLogin.body.data.accessToken;

    const driverLogin = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ identifier: '+51911112222', password: 'demo1234' })
      .expect(201);

    const driverToken = driverLogin.body.data.accessToken;

    const quote = await request(app.getHttpServer())
      .post('/v1/quotes')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        origin: { latitude: -12.1217, longitude: -77.0306, placeId: 'plc_kennedy' },
        destination: { latitude: -12.0858, longitude: -76.9772, placeId: 'plc_jockey' },
        service: 'STANDARD',
      })
      .expect(201);

    expect(quote.body.data.quoteId).toMatch(/^quo_/);
    expect(quote.body.data.farePen).toBeGreaterThan(0);

    const trip = await request(app.getHttpServer())
      .post('/v1/trips')
      .set('Authorization', `Bearer ${passengerToken}`)
      .send({
        quoteId: quote.body.data.quoteId,
        offeredFarePen: quote.body.data.farePen,
        paymentMethod: 'CASH',
      })
      .expect(201);

    expect(trip.body.data.status).toBe('SEARCHING_DRIVER');

    const accepted = await request(app.getHttpServer())
      .post(`/v1/trips/${trip.body.data.id}/accept`)
      .set('Authorization', `Bearer ${driverToken}`)
      .expect(201);

    expect(accepted.body.data.status).toBe('DRIVER_ON_THE_WAY');
  });

  it('lista lugares de Lima y pilotos cercanos', async () => {
    const login = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .send({ identifier: '+51987654321', password: 'demo1234' })
      .expect(201);

    const token = login.body.data.accessToken;

    const places = await request(app.getHttpServer())
      .get('/v1/places')
      .set('Authorization', `Bearer ${token}`)
      .query({ q: 'larcomar' })
      .expect(200);

    expect(places.body.data.length).toBeGreaterThanOrEqual(1);
    expect(places.body.data[0].name).toMatch(/larcomar/i);

    const drivers = await request(app.getHttpServer())
      .get('/v1/drivers')
      .set('Authorization', `Bearer ${token}`)
      .query({ lat: -12.1196, lng: -77.0336, status: 'available' })
      .expect(200);

    expect(drivers.body.data.length).toBeGreaterThan(0);
    expect(drivers.body.data[0].name).toBe('Carlos Gómez');
  });
});
