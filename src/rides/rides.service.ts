import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { RideStatus } from '../common/enums/ride-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { Location } from '../common/models/location';
import { estimateTrip, haversineKm } from '../common/utils/geo';
import { MotorcyclesService } from '../motorcycles/motorcycles.service';
import { UsersService } from '../users/users.service';
import { AcceptRideDto } from './dto/accept-ride.dto';
import { CancelRideDto } from './dto/cancel-ride.dto';
import { QuoteRideDto } from './dto/quote-ride.dto';
import { RequestRideDto } from './dto/request-ride.dto';
import { Ride } from './entities/ride.entity';

const ACTIVE_STATUSES = [
  RideStatus.REQUESTED,
  RideStatus.ACCEPTED,
  RideStatus.IN_PROGRESS,
];

const DEFAULT_SEARCH_RADIUS_KM = 5;

@Injectable()
export class RidesService {
  private readonly rides = new Map<string, Ride>();

  constructor(
    private readonly usersService: UsersService,
    private readonly motorcyclesService: MotorcyclesService,
  ) {}

  quote(dto: QuoteRideDto) {
    return estimateTrip(dto.origin, dto.destination);
  }

  request(dto: RequestRideDto): Ride {
    const passenger = this.usersService.findOne(dto.passengerId);
    if (passenger.role !== UserRole.PASSENGER) {
      throw new BadRequestException('Solo un pasajero puede solicitar un viaje');
    }

    if (this.hasActiveRide(dto.passengerId, 'passengerId')) {
      throw new BadRequestException('El pasajero ya tiene un viaje activo');
    }

    const estimate = estimateTrip(dto.origin, dto.destination);
    const ride: Ride = {
      id: randomUUID(),
      passengerId: dto.passengerId,
      origin: dto.origin,
      destination: dto.destination,
      status: RideStatus.REQUESTED,
      ...estimate,
      createdAt: new Date(),
    };

    this.rides.set(ride.id, ride);
    return ride;
  }

  findAll(status?: RideStatus): Ride[] {
    const rides = [...this.rides.values()].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    return status ? rides.filter((ride) => ride.status === status) : rides;
  }

  findPending(riderId?: string, radiusKm = DEFAULT_SEARCH_RADIUS_KM): Ride[] {
    const requested = this.findAll(RideStatus.REQUESTED);

    if (!riderId) {
      return requested;
    }

    const rider = this.usersService.findOne(riderId);
    if (rider.role !== UserRole.RIDER) {
      throw new BadRequestException('Solo un motociclista puede ver solicitudes cercanas');
    }
    if (!rider.currentLocation) {
      throw new BadRequestException('El motociclista no tiene ubicación actual');
    }

    return requested.filter(
      (ride) => haversineKm(rider.currentLocation as Location, ride.origin) <= radiusKm,
    );
  }

  findOne(id: string): Ride {
    const ride = this.rides.get(id);
    if (!ride) {
      throw new NotFoundException(`Viaje ${id} no encontrado`);
    }
    return ride;
  }

  accept(id: string, dto: AcceptRideDto): Ride {
    const ride = this.findOne(id);
    this.assertStatus(ride, RideStatus.REQUESTED, 'Este viaje ya no está disponible');

    const rider = this.usersService.findOne(dto.riderId);
    if (rider.role !== UserRole.RIDER) {
      throw new BadRequestException('Solo un motociclista puede aceptar un viaje');
    }

    if (this.hasActiveRide(dto.riderId, 'riderId')) {
      throw new BadRequestException('El motociclista ya tiene un viaje activo');
    }

    const motorcycle = this.motorcyclesService.getByRider(dto.riderId);

    ride.riderId = dto.riderId;
    ride.motorcycleId = motorcycle.id;
    ride.status = RideStatus.ACCEPTED;
    ride.acceptedAt = new Date();
    this.rides.set(id, ride);
    return ride;
  }

  start(id: string, riderId: string): Ride {
    const ride = this.findOne(id);
    this.assertRider(ride, riderId);
    this.assertStatus(ride, RideStatus.ACCEPTED, 'El viaje debe estar aceptado para iniciarlo');

    ride.status = RideStatus.IN_PROGRESS;
    ride.startedAt = new Date();
    this.rides.set(id, ride);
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
    this.rides.set(id, ride);
    return ride;
  }

  cancel(id: string, dto: CancelRideDto): Ride {
    const ride = this.findOne(id);
    const user = this.usersService.findOne(dto.userId);

    const isPassenger = ride.passengerId === dto.userId;
    const isRider = ride.riderId === dto.userId;

    if (!isPassenger && !isRider) {
      throw new ForbiddenException('No puedes cancelar un viaje que no te pertenece');
    }

    if (
      ride.status === RideStatus.COMPLETED ||
      ride.status === RideStatus.CANCELLED
    ) {
      throw new BadRequestException('Este viaje ya no se puede cancelar');
    }

    if (ride.status === RideStatus.IN_PROGRESS && user.role === UserRole.PASSENGER) {
      throw new BadRequestException(
        'No se puede cancelar un viaje que ya está en curso. Contacta al motociclista',
      );
    }

    ride.status = RideStatus.CANCELLED;
    ride.cancelledAt = new Date();
    ride.cancelReason = dto.reason;
    this.rides.set(id, ride);
    return ride;
  }

  private hasActiveRide(
    userId: string,
    field: 'passengerId' | 'riderId',
  ): boolean {
    return [...this.rides.values()].some(
      (ride) => ride[field] === userId && ACTIVE_STATUSES.includes(ride.status),
    );
  }

  private assertStatus(ride: Ride, expected: RideStatus, message: string) {
    if (ride.status !== expected) {
      throw new BadRequestException(message);
    }
  }

  private assertRider(ride: Ride, riderId: string) {
    if (ride.riderId !== riderId) {
      throw new ForbiddenException('Este viaje no está asignado a ese motociclista');
    }
  }
}
