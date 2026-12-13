import { Injectable } from '@nestjs/common';
import { TripStatus } from '../common/enums/trip-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { paginate } from '../common/http/pagination';
import { inRange, parseDayRange, toIsoLima } from '../common/time/lima';
import { AppStoreService } from '../store/app-store.service';
import { prefixedId } from '../common/ids';

@Injectable()
export class AdminService {
  constructor(private readonly store: AppStoreService) {}

  async metrics(period = 'today') {
    const trips = await this.tripsInPeriod(period);
    const settings = await this.store.getSettings();
    const completed = trips.filter((trip) => trip.status === TripStatus.COMPLETED);
    const revenue = completed.reduce(
      (sum, trip) => sum + (trip.acceptedFarePen ?? trip.offeredFarePen),
      0,
    );
    const commissionPen = round(revenue * (settings.commissionPercent / 100));
    const users = await this.store.listUsers();
    return {
      period,
      trips: trips.length,
      tripsCompleted: completed.length,
      revenuePen: round(revenue),
      commissionPen,
      drivers: users.filter((user) => user.role === UserRole.DRIVER).length,
      passengers: users.filter((user) => user.role === UserRole.PASSENGER).length,
    };
  }

  async series(metric = 'trips', from?: string, to?: string) {
    const { start, end } = parseDayRange(from, to);
    const trips = (await this.store.listTrips()).filter((trip) =>
      inRange(trip.createdAt, start, end),
    );
    const byDay = new Map<string, number>();
    for (const trip of trips) {
      const day = trip.createdAt.toISOString().slice(0, 10);
      const value =
        metric === 'revenue'
          ? trip.acceptedFarePen ?? trip.offeredFarePen
          : 1;
      byDay.set(day, (byDay.get(day) ?? 0) + value);
    }
    return [...byDay.entries()].map(([day, value]) => ({ day, value: round(value) }));
  }

  async trips(query: {
    status?: string;
    from?: string;
    to?: string;
    q?: string;
    cursor?: string;
    limit?: number;
  }) {
    let trips = (await this.store.listTrips()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    if (query.status) {
      const statuses = query.status.split(',');
      trips = trips.filter((trip) => statuses.includes(trip.status));
    }
    if (query.q) {
      const term = query.q.toLowerCase();
      trips = trips.filter((trip) => trip.code.toLowerCase().includes(term));
    }
    const { start, end } = parseDayRange(query.from, query.to);
    trips = trips.filter((trip) => inRange(trip.createdAt, start, end));
    return paginate(trips, query.cursor, query.limit);
  }

  async drivers(status?: string, q?: string, cursor?: string, limit?: number) {
    let drivers = (await this.store.listUsers()).filter((user) => user.role === UserRole.DRIVER);
    if (status) {
      const statuses = status.split(',');
      drivers = drivers.filter(
        (driver) => driver.driverStatus && statuses.includes(driver.driverStatus),
      );
    }
    if (q) {
      const term = q.toLowerCase();
      drivers = drivers.filter(
        (driver) =>
          driver.name.toLowerCase().includes(term) ||
          driver.vehicle?.plate.toLowerCase().includes(term),
      );
    }
    return paginate(drivers, cursor, limit);
  }

  async driver(id: string) {
    return (await this.store.findUserById(id)) ?? null;
  }

  async earnings(period = 'week') {
    const trips = (await this.tripsInPeriod(period)).filter(
      (trip) => trip.status === TripStatus.COMPLETED,
    );
    const total = trips.reduce(
      (sum, trip) => sum + (trip.acceptedFarePen ?? trip.offeredFarePen),
      0,
    );
    const settings = await this.store.getSettings();
    const commissionPercent = settings.commissionPercent;
    const commissionPen = round(total * (commissionPercent / 100));
    return {
      period,
      totalPen: round(total),
      commissionPercent,
      commissionPen,
      driverPayoutPen: round(total - commissionPen),
    };
  }

  async leaders(period = 'week', limit = 10) {
    const trips = (await this.tripsInPeriod(period)).filter(
      (trip) => trip.status === TripStatus.COMPLETED && trip.driverId,
    );
    const byDriver = new Map<string, number>();
    for (const trip of trips) {
      const fare = trip.acceptedFarePen ?? trip.offeredFarePen;
      byDriver.set(trip.driverId as string, (byDriver.get(trip.driverId as string) ?? 0) + fare);
    }
    const entries = [...byDriver.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);
    return Promise.all(
      entries.map(async ([driverId, totalPen]) => ({
        driverId,
        name: (await this.store.findUserById(driverId))?.name,
        totalPen: round(totalPen),
      })),
    );
  }

  async reports(type?: string) {
    const types = (type ?? 'cancellations,peak_hours,districts,payment_methods').split(',');
    const trips = await this.store.listTrips();
    const result: Record<string, unknown> = {};
    if (types.includes('cancellations')) {
      result.cancellations = trips.filter((trip) => trip.status === TripStatus.CANCELLED).length;
    }
    if (types.includes('payment_methods')) {
      result.payment_methods = trips.reduce<Record<string, number>>((acc, trip) => {
        acc[trip.paymentMethod] = (acc[trip.paymentMethod] ?? 0) + 1;
        return acc;
      }, {});
    }
    if (types.includes('districts')) {
      result.districts = trips.reduce<Record<string, number>>((acc, trip) => {
        const key = trip.origin.address ?? 'unknown';
        acc[key] = (acc[key] ?? 0) + 1;
        return acc;
      }, {});
    }
    if (types.includes('peak_hours')) {
      result.peak_hours = trips.reduce<Record<string, number>>((acc, trip) => {
        const hour = toIsoLima(trip.createdAt).slice(11, 13);
        acc[hour] = (acc[hour] ?? 0) + 1;
        return acc;
      }, {});
    }
    return result;
  }

  exportReport(type: string, format = 'csv') {
    return {
      id: prefixedId('exp'),
      type,
      format,
      status: 'ready',
      url: null,
      createdAt: toIsoLima(),
    };
  }

  async getSettings() {
    return this.store.getSettings();
  }

  async patchSettings(dto: { commissionPercent?: number; city?: string }) {
    return this.store.patchSettings(dto);
  }

  private async tripsInPeriod(period: string) {
    const now = new Date();
    const start =
      period === 'week'
        ? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        : period === 'month'
          ? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          : new Date(`${now.toISOString().slice(0, 10)}T00:00:00-05:00`);
    return (await this.store.listTrips()).filter((trip) => trip.createdAt >= start);
  }
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}