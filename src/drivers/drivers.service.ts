import { HttpStatus, Injectable } from '@nestjs/common';
import { AuthUser } from '../common/auth/current-user.decorator';
import { DriverStatus } from '../common/enums/driver-status.enum';
import {
  ACTIVE_TRIP_STATUSES,
  TripStatus,
} from '../common/enums/trip-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { haversineKm } from '../common/geo';
import { ApiException } from '../common/http/api-exception';
import { paginate } from '../common/http/pagination';
import { prefixedId } from '../common/ids';
import { inRange, parseDayRange } from '../common/time/lima';
import { MemoryStore } from '../store/memory.store';
import { UsersService } from '../users/users.service';

@Injectable()
export class DriversService {
  constructor(
    private readonly store: MemoryStore,
    private readonly usersService: UsersService,
  ) {}

  list(lat?: number, lng?: number, radiusKm = 5, status?: string, limit = 20) {
    const cap = Math.min(radiusKm, 15);
    let drivers = [...this.store.users.values()].filter(
      (user) => user.role === UserRole.DRIVER,
    );
    if (status) {
      const statuses = status.split(',');
      drivers = drivers.filter(
        (driver) => driver.driverStatus && statuses.includes(driver.driverStatus),
      );
    }
    if (lat != null && lng != null) {
      drivers = drivers.filter((driver) => {
        if (!driver.location) return false;
        return (
          haversineKm(
            { latitude: lat, longitude: lng },
            driver.location,
          ) <= cap
        );
      });
    }
    return drivers.slice(0, Math.min(limit, 50)).map((driver) =>
      this.usersService.toPublicDriver(driver),
    );
  }

  findOne(id: string, viewer: AuthUser) {
    const driver = this.usersService.requireUser(id);
    if (driver.role !== UserRole.DRIVER) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Piloto no encontrado');
    }
    const isSelf = viewer.id === id;
    const canSee =
      isSelf ||
      viewer.role === UserRole.ADMIN ||
      viewer.role === UserRole.PASSENGER;
    if (!canSee) {
      throw new ApiException(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'No puedes ver este piloto');
    }
    return this.usersService.toPublicDriver(driver);
  }

  reviews(id: string, cursor?: string, limit?: number) {
    return this.usersService.ratings(id, cursor, limit);
  }

  setAvailability(user: AuthUser, status: DriverStatus) {
    const driver = this.requireDriver(user.id);
    driver.driverStatus = status;
    if (status === DriverStatus.OFFLINE) {
      driver.location = undefined;
    }
    this.store.users.set(driver.id, driver);
    return { status: driver.driverStatus };
  }

  documents(user: AuthUser, status?: string) {
    let docs = this.store.documents.get(user.id) ?? [];
    if (status) {
      const statuses = status.split(',');
      docs = docs.filter((doc) => statuses.includes(doc.status));
    }
    return docs;
  }

  addDocument(user: AuthUser, dto: { type: string; fileName: string }) {
    const docs = this.store.documents.get(user.id) ?? [];
    const doc = {
      id: prefixedId('doc'),
      driverId: user.id,
      type: dto.type,
      fileName: dto.fileName,
      status: 'pending' as const,
    };
    docs.push(doc);
    this.store.documents.set(user.id, docs);
    return doc;
  }

  updateVehicle(
    user: AuthUser,
    dto: { plate?: string; model?: string; color?: string; cc?: number },
  ) {
    const driver = this.requireDriver(user.id);
    driver.vehicle = {
      plate: dto.plate ?? driver.vehicle?.plate ?? '',
      model: dto.model ?? driver.vehicle?.model ?? '',
      color: dto.color ?? driver.vehicle?.color ?? '',
      cc: dto.cc ?? driver.vehicle?.cc ?? 0,
    };
    this.store.users.set(driver.id, driver);
    return driver.vehicle;
  }

  earnings(user: AuthUser, period = 'today') {
    const trips = this.completedInPeriod(user.id, period);
    const totalPen = trips.reduce(
      (sum, trip) => sum + (trip.acceptedFarePen ?? trip.offeredFarePen),
      0,
    );
    const commission = totalPen * (this.store.settings.commissionPercent / 100);
    const net = totalPen - commission;
    const weekTrips = this.completedInPeriod(user.id, 'week');
    const weekTotalPen = weekTrips.reduce(
      (sum, trip) => sum + (trip.acceptedFarePen ?? trip.offeredFarePen),
      0,
    );
    return {
      period,
      totalPen: roundMoney(net),
      tripsCompleted: trips.length,
      hoursOnline: trips.length ? roundMoney(trips.length * 0.7) : 0,
      averagePen: trips.length ? roundMoney(net / trips.length) : 0,
      changePercent: 0,
      weekTotalPen: roundMoney(
        weekTotalPen * (1 - this.store.settings.commissionPercent / 100),
      ),
    };
  }

  earningsDays(user: AuthUser, from?: string, to?: string) {
    const { start, end } = parseDayRange(from, to);
    const trips = [...this.store.trips.values()].filter(
      (trip) =>
        trip.driverId === user.id &&
        trip.status === TripStatus.COMPLETED &&
        trip.completedAt &&
        inRange(trip.completedAt, start, end),
    );
    const byDay = new Map<string, number>();
    for (const trip of trips) {
      const day = (trip.completedAt as Date).toISOString().slice(0, 10);
      const fare = trip.acceptedFarePen ?? trip.offeredFarePen;
      byDay.set(day, (byDay.get(day) ?? 0) + fare);
    }
    return [...byDay.entries()].map(([day, totalPen]) => ({
      day,
      totalPen: roundMoney(totalPen),
    }));
  }

  private completedInPeriod(driverId: string, period: string) {
    const now = new Date();
    let start: Date;
    if (period === 'week') {
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'month') {
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else {
      start = new Date(`${now.toISOString().slice(0, 10)}T00:00:00-05:00`);
    }
    return [...this.store.trips.values()].filter(
      (trip) =>
        trip.driverId === driverId &&
        trip.status === TripStatus.COMPLETED &&
        trip.completedAt &&
        trip.completedAt >= start,
    );
  }

  private requireDriver(id: string) {
    const user = this.usersService.requireUser(id);
    if (user.role !== UserRole.DRIVER) {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
        'FORBIDDEN',
        'Solo un piloto puede usar este recurso',
      );
    }
    return user;
  }

  hasActiveTrip(driverId: string) {
    return [...this.store.trips.values()].some(
      (trip) =>
        trip.driverId === driverId && ACTIVE_TRIP_STATUSES.includes(trip.status),
    );
  }
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}
