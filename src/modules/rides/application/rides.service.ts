import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { GeoPoint } from '../../../common/domain/geo-point';
import { estimateTrip, haversineKm } from '../../../common/utils/geo';
import { MotorcyclesService } from '../../motorcycles/application/motorcycles.service';
import { UserRole } from '../../users/domain/user-role';
import { UsersService } from '../../users/application/users.service';
import { Ride } from '../domain/ride';
import { RideStatus } from '../domain/ride-status';
import { RidesRepository } from '../domain/rides.repository';

const ACTIVE_STATUSES = [
  RideStatus.REQUESTED,
  RideStatus.ACCEPTED,
  RideStatus.IN_PROGRESS,
];

const DEFAULT_SEARCH_RADIUS_KM = 5;

type QuoteInput = {
  origin: GeoPoint;
  destination: GeoPoint;
};

type RequestInput = QuoteInput & {
  passengerId: string;
};

type CancelInput = {
  userId: string;
  reason?: string;
};

type RateInput = {
  passengerId: string;
  stars: number;
  comment?: string;
};

@Injectable()
export class RidesService {
  constructor(
    private readonly usersService: UsersService,
    private readonly motorcyclesService: MotorcyclesService,
    private readonly ridesRepository: RidesRepository,
  ) {}

  quote(input: QuoteInput) {
    return estimateTrip(input.origin, input.destination);
  }

  request(input: RequestInput): Ride {
    const passenger = this.usersService.findOne(input.passengerId);
    if (passenger.role !== UserRole.PASSENGER) {
      throw new BadRequestException(
        'Solo un pasajero puede solicitar un viaje',
      );
    }

    if (this.hasActiveRide(input.passengerId, 'passengerId')) {
      throw new BadRequestException('El pasajero ya tiene un viaje activo');
    }

    const estimate = estimateTrip(input.origin, input.destination);
    const ride: Ride = {
      id: randomUUID(),
      passengerId: input.passengerId,
      origin: input.origin,
      destination: input.destination,
      status: RideStatus.REQUESTED,
      ...estimate,
      createdAt: new Date(),
    };

    this.ridesRepository.insert(ride);
    return ride;
  }

  findAll(status?: RideStatus): Ride[] {
    const rides = this.ridesRepository
      .list()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return status ? rides.filter((ride) => ride.status === status) : rides;
  }

  findPending(riderId?: string, radiusKm = DEFAULT_SEARCH_RADIUS_KM): Ride[] {
    const requested = this.findAll(RideStatus.REQUESTED);

    if (!riderId) {
      return requested;
    }

    const rider = this.usersService.findOne(riderId);
    if (rider.role !== UserRole.RIDER) {
      throw new BadRequestException(
        'Solo un motociclista puede ver solicitudes cercanas',
      );
    }
    if (!rider.currentLocation) {
      throw new BadRequestException(
        'El motociclista no tiene ubicación actual',
      );
    }

    return requested.filter(
      (ride) =>
        haversineKm(rider.currentLocation as GeoPoint, ride.origin) <= radiusKm,
    );
  }

  findOne(id: string): Ride {
    const ride = this.ridesRepository.findById(id);
    if (!ride) {
      throw new NotFoundException(`Viaje ${id} no encontrado`);
    }
    return ride;
  }

  accept(id: string, riderId: string): Ride {
    const ride = this.findOne(id);
    this.assertStatus(
      ride,
      RideStatus.REQUESTED,
      'Este viaje ya no está disponible',
    );

    const rider = this.usersService.findOne(riderId);
    if (rider.role !== UserRole.RIDER) {
      throw new BadRequestException(
        'Solo un motociclista puede aceptar un viaje',
      );
    }

    if (this.hasActiveRide(riderId, 'riderId')) {
      throw new BadRequestException('El motociclista ya tiene un viaje activo');
    }

    const motorcycle = this.motorcyclesService.getByRider(riderId);

    ride.riderId = riderId;
    ride.motorcycleId = motorcycle.id;
    ride.status = RideStatus.ACCEPTED;
    ride.acceptedAt = new Date();
    this.ridesRepository.save(ride);
    return ride;
  }

  start(id: string, riderId: string): Ride {
    const ride = this.findOne(id);
    this.assertRider(ride, riderId);
    this.assertStatus(
      ride,
      RideStatus.ACCEPTED,
      'El viaje debe estar aceptado para iniciarlo',
    );

    ride.status = RideStatus.IN_PROGRESS;
    ride.startedAt = new Date();
    this.ridesRepository.save(ride);
    return ride;
  }

  complete(id: string, riderId: string): Ride {
    const ride = this.findOne(id);
    this.assertRider(ride, riderId);
    this.assertStatus(
      ride,
      RideStatus.IN_PROGRESS,
      'El viaje debe estar en curso para completarlo',
    );

    ride.status = RideStatus.COMPLETED;
    ride.completedAt = new Date();
    this.ridesRepository.save(ride);
    return ride;
  }

  cancel(id: string, input: CancelInput): Ride {
    const ride = this.findOne(id);
    const user = this.usersService.findOne(input.userId);

    const isPassenger = ride.passengerId === input.userId;
    const isRider = ride.riderId === input.userId;

    if (!isPassenger && !isRider) {
      throw new ForbiddenException(
        'No puedes cancelar un viaje que no te pertenece',
      );
    }

    if (
      ride.status === RideStatus.COMPLETED ||
      ride.status === RideStatus.CANCELLED
    ) {
      throw new BadRequestException('Este viaje ya no se puede cancelar');
    }

    if (
      ride.status === RideStatus.IN_PROGRESS &&
      user.role === UserRole.PASSENGER
    ) {
      throw new BadRequestException(
        'No se puede cancelar un viaje que ya está en curso. Contacta al motociclista',
      );
    }

    ride.status = RideStatus.CANCELLED;
    ride.cancelledAt = new Date();
    ride.cancelReason = input.reason;
    this.ridesRepository.save(ride);
    return ride;
  }

  rate(id: string, input: RateInput): Ride {
    const ride = this.findOne(id);
    if (ride.passengerId !== input.passengerId) {
      throw new ForbiddenException(
        'Solo el pasajero del viaje puede calificarlo',
      );
    }

    this.assertStatus(
      ride,
      RideStatus.COMPLETED,
      'Solo se puede calificar un viaje completado',
    );

    if (ride.rating) {
      throw new BadRequestException('Este viaje ya fue calificado');
    }

    ride.rating = {
      stars: input.stars,
      ...(input.comment ? { comment: input.comment } : {}),
    };
    this.ridesRepository.save(ride);
    return ride;
  }

  private hasActiveRide(
    userId: string,
    field: 'passengerId' | 'riderId',
  ): boolean {
    return this.ridesRepository
      .list()
      .some(
        (ride) =>
          ride[field] === userId && ACTIVE_STATUSES.includes(ride.status),
      );
  }

  private assertStatus(ride: Ride, expected: RideStatus, message: string) {
    if (ride.status !== expected) {
      throw new BadRequestException(message);
    }
  }

  private assertRider(ride: Ride, riderId: string) {
    if (ride.riderId !== riderId) {
      throw new ForbiddenException(
        'Este viaje no está asignado a ese motociclista',
      );
    }
  }
}
