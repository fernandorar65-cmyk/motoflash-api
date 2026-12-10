import { BadRequestException } from '@nestjs/common';
import { MotorcyclesService } from '../motorcycles/motorcycles.service';
import { DEMO_PASSENGER_ID, DEMO_RIDER_ID, UsersService } from '../users/users.service';
import { RideStatus } from '../common/enums/ride-status.enum';
import { RidesService } from './rides.service';

const origin = {
  lat: 4.6761,
  lng: -74.0483,
  address: 'Parque de la 93, Bogotá',
};

const destination = {
  lat: 4.6686,
  lng: -74.0546,
  address: 'Zona T, Bogotá',
};

describe('RidesService', () => {
  let service: RidesService;

  beforeEach(() => {
    const usersService = new UsersService();
    const motorcyclesService = new MotorcyclesService(usersService);
    service = new RidesService(usersService, motorcyclesService);
  });

  it('cotiza distancia y tarifa de un viaje punto a punto', () => {
    const quote = service.quote({ origin, destination });

    expect(quote.distanceKm).toBeGreaterThan(0);
    expect(quote.durationMin).toBeGreaterThan(0);
    expect(quote.estimatedFare).toBeGreaterThanOrEqual(4000);
    expect(quote.currency).toBe('COP');
  });

  it('solicita, acepta, inicia y completa un viaje', () => {
    const requested = service.request({
      passengerId: DEMO_PASSENGER_ID,
      origin,
      destination,
    });

    expect(requested.status).toBe(RideStatus.REQUESTED);
    expect(requested.passengerId).toBe(DEMO_PASSENGER_ID);

    const pending = service.findPending(DEMO_RIDER_ID);
    expect(pending).toHaveLength(1);

    const accepted = service.accept(requested.id, { riderId: DEMO_RIDER_ID });
    expect(accepted.status).toBe(RideStatus.ACCEPTED);
    expect(accepted.riderId).toBe(DEMO_RIDER_ID);
    expect(accepted.motorcycleId).toBe('moto-carlos-1');

    const started = service.start(requested.id, DEMO_RIDER_ID);
    expect(started.status).toBe(RideStatus.IN_PROGRESS);

    const completed = service.complete(requested.id, DEMO_RIDER_ID);
    expect(completed.status).toBe(RideStatus.COMPLETED);
  });

  it('no deja solicitar otro viaje si el pasajero ya tiene uno activo', () => {
    service.request({ passengerId: DEMO_PASSENGER_ID, origin, destination });

    expect(() =>
      service.request({ passengerId: DEMO_PASSENGER_ID, origin, destination }),
    ).toThrow(BadRequestException);
  });
});
