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
import { AppStoreService } from '../store/app-store.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class DriversService {
  constructor(
    private readonly store: AppStoreService,
    private readonly usersService: UsersService,
  ) {}

  async list(lat?: number, lng?: number, radiusKm = 5, status?: string, limit = 20) {
    const cap = Math.min(radiusKm, 15);
    let drivers = (await this.store.listUsers()).filter(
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

  async findOne(id: string, viewer: AuthUser) {
    const driver = await this.usersService.requireUser(id);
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

  async reviews(id: string, cursor?: string, limit?: number) {
    return this.usersService.ratings(id, cursor, limit);
  }

  async setAvailability(user: AuthUser, status: DriverStatus) {
    const driver = await this.requireDriver(user.id);
    driver.driverStatus = status;
    if (status === DriverStatus.OFFLINE) {
      driver.location = undefined;
    }
    await this.store.saveUser(driver);
    return { status: driver.driverStatus };
  }

  async documents(user: AuthUser, status?: string) {
    let docs = await this.store.listDocuments(user.id);
    if (status) {
      const statuses = status.split(',');
      docs = docs.filter((doc) => statuses.includes(doc.status));
    }
    return docs;
  }

  async addDocument(user: AuthUser, dto: { type: string; fileName: string }) {
    const doc = {
      id: prefixedId('doc'),
      driverId: user.id,
      type: dto.type,
      fileName: dto.fileName,
      status: 'pending' as const,
    };
    await this.store.saveDocument(doc);
    return doc;
  }

  async updateVehicle(
    user: AuthUser,
    dto: { plate?: string; model?: string; color?: string; cc?: number },
  ) {
    const driver = await this.requireDriver(user.id);
    driver.vehicle = {
      plate: dto.plate ?? driver.vehicle?.plate ?? '',
      model: dto.model ?? driver.vehicle?.model ?? '',
      color: dto.color ?? driver.vehicle?.color ?? '',
      cc: dto.cc ?? driver.vehicle?.cc ?? 0,
    };
    await this.store.saveUser(driver);
    return driver.vehicle;
  }

  async earnings(user: AuthUser, period = 'today') {
    const settings = await this.store.getSettings();
    const trips = await this.completedInPeriod(user.id, period);
    const totalPen = trips.reduce(
      (sum, trip) => sum + (trip.acceptedFarePen ?? trip.offeredFarePen),
      0,
    );
    const commission = totalPen * (settings.commissionPercent / 100);
    const net = totalPen - commission;
    const weekTrips = await this.completedInPeriod(user.id, 'week');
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
        weekTotalPen * (1 - settings.commissionPercent / 100),
      ),
    };
  }

  async earningsDays(user: AuthUser, from?: string, to?: string) {
    const { start, end } = parseDayRange(from, to);
    const trips = (await this.store.listTrips()).filter(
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

  async listMyTrips(
    user: AuthUser,
    status?: string,
    cursor?: string,
    limit?: number,
  ) {
    let trips = (await this.store.listTrips()).filter((trip) => trip.driverId === user.id);
    if (status) {
      const statuses = status.split(',') as TripStatus[];
      trips = trips.filter((trip) => statuses.includes(trip.status));
    }
    trips.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return paginate(trips, cursor, limit);
  }

  private async completedInPeriod(driverId: string, period: string) {
    const now = new Date();
    let start: Date;
    if (period === 'week') {
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'month') {
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else {
      start = new Date(`${now.toISOString().slice(0, 10)}T00:00:00-05:00`);
    }
    return (await this.store.listTrips()).filter(
      (trip) =>
        trip.driverId === driverId &&
        trip.status === TripStatus.COMPLETED &&
        trip.completedAt &&
        trip.completedAt >= start,
    );
  }

  private async requireDriver(id: string) {
    const user = await this.usersService.requireUser(id);
    if (user.role !== UserRole.DRIVER) {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
        'FORBIDDEN',
        'Solo un piloto puede usar este recurso',
      );
    }
    return user;
  }

  async hasActiveTrip(driverId: string) {
    const trips = await this.store.listTrips();
    return trips.some(
      (trip) =>
        trip.driverId === driverId && ACTIVE_TRIP_STATUSES.includes(trip.status),
    );
  }
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}