import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { InMemoryMotorcyclesRepository } from '../../motorcycles/infrastructure/in-memory-motorcycles.repository';
import { MotorcyclesService } from '../../motorcycles/application/motorcycles.service';
import { MotorcyclesRepository } from '../../motorcycles/domain/motorcycles.repository';
import { DEMO_MOTORCYCLE_ID } from '../../motorcycles/domain/demo-motorcycle';
import {
  DEMO_PASSENGER_ID,
  DEMO_RIDER_ID,
} from '../../users/domain/demo-users';
import { InMemoryUsersRepository } from '../../users/infrastructure/in-memory-users.repository';
import { UsersService } from '../../users/application/users.service';
import { UsersRepository } from '../../users/domain/users.repository';
import { RideStatus } from '../domain/ride-status';
import { RidesRepository } from '../domain/rides.repository';
import { InMemoryRidesRepository } from '../infrastructure/in-memory-rides.repository';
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
    const usersRepository: UsersRepository = new InMemoryUsersRepository();
    const usersService = new UsersService(usersRepository);
    const motorcyclesRepository: MotorcyclesRepository =
      new InMemoryMotorcyclesRepository();
    const motorcyclesService = new MotorcyclesService(
      usersService,
      motorcyclesRepository,
    );
    const ridesRepository: RidesRepository = new InMemoryRidesRepository();
    service = new RidesService(
      usersService,
      motorcyclesService,
      ridesRepository,
    );
  });

  it('cotiza distancia y tarifa de un viaje punto a punto', () => {
    const quote = service.quote({ origin, destination });

    expect(quote.distanceKm).toBeGreaterThan(0);
    expect(quote.durationMin).toBeGreaterThan(0);
    expect(quote.estimatedFare).toBeGreaterThanOrEqual(4000);
    expect(quote.currency).toBe('COP');
  });

  it('solicita, acepta, inicia, completa y califica un viaje', () => {
    const requested = service.request({
      passengerId: DEMO_PASSENGER_ID,
      origin,
      destination,
    });

    expect(requested.status).toBe(RideStatus.REQUESTED);
    expect(requested.passengerId).toBe(DEMO_PASSENGER_ID);

    const pending = service.findPending(DEMO_RIDER_ID);
    expect(pending).toHaveLength(1);

    const accepted = service.accept(requested.id, DEMO_RIDER_ID);
    expect(accepted.status).toBe(RideStatus.ACCEPTED);
    expect(accepted.riderId).toBe(DEMO_RIDER_ID);
    expect(accepted.motorcycleId).toBe(DEMO_MOTORCYCLE_ID);

    const started = service.start(requested.id, DEMO_RIDER_ID);
    expect(started.status).toBe(RideStatus.IN_PROGRESS);

    const completed = service.complete(requested.id, DEMO_RIDER_ID);
    expect(completed.status).toBe(RideStatus.COMPLETED);

    const rated = service.rate(requested.id, {
      passengerId: DEMO_PASSENGER_ID,
      stars: 5,
      comment: 'Llegó rápido',
    });
    expect(rated.rating).toEqual({ stars: 5, comment: 'Llegó rápido' });
  });

  it('no deja solicitar otro viaje si el pasajero ya tiene uno activo', () => {
    service.request({ passengerId: DEMO_PASSENGER_ID, origin, destination });

    expect(() =>
      service.request({
        passengerId: DEMO_PASSENGER_ID,
        origin,
        destination,
      }),
    ).toThrow(BadRequestException);
  });

  it('no deja calificar un viaje que no está completado', () => {
    const requested = service.request({
      passengerId: DEMO_PASSENGER_ID,
      origin,
      destination,
    });

    expect(() =>
      service.rate(requested.id, {
        passengerId: DEMO_PASSENGER_ID,
        stars: 4,
      }),
    ).toThrow(BadRequestException);
  });

  it('no deja calificar un viaje de otro pasajero', () => {
    const requested = service.request({
      passengerId: DEMO_PASSENGER_ID,
      origin,
      destination,
    });
    service.accept(requested.id, DEMO_RIDER_ID);
    service.start(requested.id, DEMO_RIDER_ID);
    service.complete(requested.id, DEMO_RIDER_ID);

    expect(() =>
      service.rate(requested.id, {
        passengerId: DEMO_RIDER_ID,
        stars: 5,
      }),
    ).toThrow(ForbiddenException);
  });
});
