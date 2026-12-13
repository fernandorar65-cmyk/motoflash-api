import { HttpStatus, Injectable } from '@nestjs/common';
import { AuthUser } from '../common/auth/current-user.decorator';
import { DriverStatus } from '../common/enums/driver-status.enum';
import {
  ACTIVE_TRIP_STATUSES,
  CANCELABLE_STATUSES,
  TripStatus,
} from '../common/enums/trip-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { haversineKm } from '../common/geo';
import { ApiException } from '../common/http/api-exception';
import { paginate } from '../common/http/pagination';
import { prefixedId, tripCode } from '../common/ids';
import { inRange, parseDayRange, toIsoLima } from '../common/time/lima';
import { QuotesService } from '../quotes/quotes.service';
import { AppStoreService } from '../store/app-store.service';
import { DEMO_ADMIN_ID } from '../store/demo.constants';
import { OfferRecord, TripRecord } from '../store/types';
import { UsersService } from '../users/users.service';

const FARE_TOLERANCE = 0.3;
const CHAT_STATUSES = [
  TripStatus.DRIVER_ON_THE_WAY,
  TripStatus.DRIVER_ARRIVED,
  TripStatus.IN_PROGRESS,
];

@Injectable()
export class TripsService {
  constructor(
    private readonly store: AppStoreService,
    private readonly quotesService: QuotesService,
    private readonly usersService: UsersService,
  ) {}

  async create(
    user: AuthUser,
    dto: {
      quoteId: string;
      offeredFarePen: number;
      paymentMethod: string;
      notes?: string | null;
    },
  ) {
    if (await this.activeFor(user.id, 'passengerId')) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'TRIP_ALREADY_ACTIVE',
        'Ya tienes un viaje activo',
      );
    }
    const quote = await this.quotesService.requireValid(dto.quoteId, user.id);
    this.assertFareRange(dto.offeredFarePen, quote.farePen);

    const trip: TripRecord = {
      id: prefixedId('trp'),
      code: tripCode(),
      passengerId: user.id,
      quoteId: quote.id,
      origin: quote.origin,
      destination: quote.destination,
      status: TripStatus.SEARCHING_DRIVER,
      offeredFarePen: dto.offeredFarePen,
      paymentMethod: dto.paymentMethod ?? 'CASH',
      notes: dto.notes ?? null,
      rejectedBy: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await this.store.saveTrip(trip);
    return this.toResponse(trip, user);
  }

  async list(
    user: AuthUser,
    query: {
      status?: string;
      from?: string;
      to?: string;
      lat?: number;
      lng?: number;
      radiusKm?: number;
      q?: string;
      period?: string;
      sort?: string;
      cursor?: string;
      limit?: number;
    },
  ) {
    let trips = await this.store.listTrips();

    if (user.role === UserRole.PASSENGER) {
      trips = trips.filter((trip) => trip.passengerId === user.id);
    } else if (user.role === UserRole.DRIVER) {
      const searching =
        query.status?.includes(TripStatus.SEARCHING_DRIVER) ||
        query.status?.includes(TripStatus.NEGOTIATING);
      trips = trips.filter((trip) => {
        if (trip.driverId === user.id) return true;
        if (
          searching &&
          !trip.driverId &&
          [TripStatus.SEARCHING_DRIVER, TripStatus.NEGOTIATING].includes(trip.status) &&
          !trip.rejectedBy.includes(user.id)
        ) {
          return true;
        }
        return false;
      });
    }

    if (query.status) {
      const statuses = query.status.split(',') as TripStatus[];
      trips = trips.filter((trip) => statuses.includes(trip.status));
    }
    if (query.q) {
      const term = query.q.toLowerCase();
      trips = trips.filter(
        (trip) =>
          trip.code.toLowerCase().includes(term) || trip.id.toLowerCase().includes(term),
      );
    }

    const { start, end } = this.periodRange(query.period, query.from, query.to);
    trips = trips.filter((trip) => inRange(trip.createdAt, start, end));

    if (query.lat != null && query.lng != null) {
      const radius = Math.min(query.radiusKm ?? 5, 15);
      trips = trips.filter(
        (trip) =>
          haversineKm(
            { latitude: query.lat as number, longitude: query.lng as number },
            trip.origin,
          ) <= radius,
      );
    }

    const desc = !query.sort || query.sort.endsWith('desc');
    trips.sort((a, b) =>
      desc
        ? b.createdAt.getTime() - a.createdAt.getTime()
        : a.createdAt.getTime() - b.createdAt.getTime(),
    );

    const page = paginate(trips, query.cursor, query.limit);
    return {
      data: await Promise.all(page.data.map((trip) => this.toResponse(trip, user))),
      meta: page.meta,
    };
  }

  async active(user: AuthUser) {
    const trips = await this.store.listTrips();
    const trip = trips.find((item) => {
      if (!ACTIVE_TRIP_STATUSES.includes(item.status)) return false;
      if (user.role === UserRole.PASSENGER) return item.passengerId === user.id;
      if (user.role === UserRole.DRIVER) return item.driverId === user.id;
      return false;
    });
    return trip ? this.toResponse(trip, user) : null;
  }

  async findOne(id: string, user: AuthUser) {
    return this.toResponse(await this.requireTripFor(id, user), user);
  }

  async accept(id: string, user: AuthUser) {
    const trip = await this.requireTrip(id);
    this.assertDriver(user);
    this.assertStatus(
      trip,
      [TripStatus.SEARCHING_DRIVER, TripStatus.NEGOTIATING],
      'No se puede aceptar este viaje',
    );
    if (trip.rejectedBy.includes(user.id)) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'TRIP_ALREADY_REJECTED',
        'Ya rechazaste esta solicitud',
      );
    }
    if (await this.activeFor(user.id, 'driverId')) {
      throw new ApiException(
        HttpStatus.CONFLICT,
        'TRIP_ALREADY_ACTIVE',
        'Ya tienes un viaje activo',
      );
    }
    trip.driverId = user.id;
    trip.acceptedFarePen = trip.offeredFarePen;
    trip.status = TripStatus.DRIVER_ON_THE_WAY;
    trip.acceptedAt = new Date();
    await this.touch(trip);
    const driver = await this.usersService.requireUser(user.id);
    driver.driverStatus = DriverStatus.BUSY;
    await this.store.saveUser(driver);
    return this.toResponse(trip, user);
  }

  async reject(id: string, user: AuthUser) {
    const trip = await this.requireTrip(id);
    this.assertDriver(user);
    this.assertStatus(
      trip,
      [TripStatus.SEARCHING_DRIVER, TripStatus.NEGOTIATING],
      'No se puede rechazar este viaje',
    );
    if (!trip.rejectedBy.includes(user.id)) {
      trip.rejectedBy.push(user.id);
    }
    await this.touch(trip);
    return { ok: true, tripId: trip.id, status: trip.status };
  }

  async arrive(id: string, user: AuthUser) {
    const trip = await this.requireAssignedDriver(id, user);
    this.assertStatus(trip, [TripStatus.DRIVER_ON_THE_WAY], 'El piloto debe ir en camino');
    trip.status = TripStatus.DRIVER_ARRIVED;
    trip.arrivedAt = new Date();
    await this.touch(trip);
    return this.toResponse(trip, user);
  }

  async start(id: string, user: AuthUser) {
    const trip = await this.requireAssignedDriver(id, user);
    this.assertStatus(
      trip,
      [TripStatus.DRIVER_ARRIVED],
      'No se puede iniciar un viaje que no está en recojo.',
    );
    trip.status = TripStatus.IN_PROGRESS;
    trip.startedAt = new Date();
    await this.touch(trip);
    return this.toResponse(trip, user);
  }

  async complete(id: string, user: AuthUser) {
    const trip = await this.requireAssignedDriver(id, user);
    this.assertStatus(trip, [TripStatus.IN_PROGRESS], 'El viaje debe estar en curso');
    trip.status = TripStatus.COMPLETED;
    trip.completedAt = new Date();
    await this.touch(trip);
    const settings = await this.store.getSettings();
    const fare = trip.acceptedFarePen ?? trip.offeredFarePen;
    const commission = fare * (settings.commissionPercent / 100);
    await this.pushLedger(user.id, 'TRIP_PAYOUT', fare - commission, trip.id);
    await this.pushLedger(user.id, 'COMMISSION', -commission, trip.id);
    const driver = await this.usersService.requireUser(user.id);
    driver.driverStatus = DriverStatus.AVAILABLE;
    driver.tripsCount += 1;
    await this.store.saveUser(driver);
    const passenger = await this.usersService.requireUser(trip.passengerId);
    passenger.tripsCount += 1;
    await this.store.saveUser(passenger);
    return this.toResponse(trip, user);
  }

  async cancel(id: string, user: AuthUser, reason?: string) {
    const trip = await this.requireTripFor(id, user);
    if (!CANCELABLE_STATUSES.includes(trip.status)) {
      throw new ApiException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'TRIP_INVALID_TRANSITION',
        'Este viaje ya no se puede cancelar',
        { currentStatus: trip.status },
      );
    }
    trip.status = TripStatus.CANCELLED;
    trip.cancelledAt = new Date();
    trip.cancelReason = reason;
    trip.cancelledBy = user.id;
    await this.touch(trip);
    if (trip.driverId) {
      const driver = await this.usersService.requireUser(trip.driverId);
      driver.driverStatus = DriverStatus.AVAILABLE;
      await this.store.saveUser(driver);
    }
    return this.toResponse(trip, user);
  }

  async offers(id: string, user: AuthUser, status?: string) {
    await this.requireTripFor(id, user);
    let offers = (await this.store.listOffers()).filter((offer) => offer.tripId === id);
    if (status) offers = offers.filter((offer) => offer.status === status);
    return offers;
  }

  async createOffer(id: string, user: AuthUser, farePen: number) {
    const trip = await this.requireTripFor(id, user);
    this.assertStatus(
      trip,
      [TripStatus.SEARCHING_DRIVER, TripStatus.NEGOTIATING],
      'Ya no se puede ofertar',
    );
    const quote = await this.store.getQuote(trip.quoteId);
    if (quote) this.assertFareRange(farePen, quote.farePen);
    const offer: OfferRecord = {
      id: prefixedId('ofr'),
      tripId: trip.id,
      fromUserId: user.id,
      farePen,
      status: 'PENDING',
      createdAt: new Date(),
    };
    await this.store.saveOffer(offer);
    trip.status = TripStatus.NEGOTIATING;
    await this.touch(trip);
    return offer;
  }

  async acceptOffer(tripId: string, offerId: string, user: AuthUser) {
    const trip = await this.requireTripFor(tripId, user);
    const offer = await this.store.getOffer(offerId);
    if (!offer || offer.tripId !== tripId) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Oferta no encontrada');
    }
    if (offer.fromUserId === user.id) {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
        'FORBIDDEN',
        'La contraparte debe aceptar la oferta',
      );
    }
    offer.status = 'ACCEPTED';
    await this.store.saveOffer(offer);
    trip.acceptedFarePen = offer.farePen;
    trip.offeredFarePen = offer.farePen;
    if (offer.fromUserId !== trip.passengerId) {
      trip.driverId = offer.fromUserId;
    }
    trip.status = TripStatus.DRIVER_ON_THE_WAY;
    trip.acceptedAt = new Date();
    await this.touch(trip);
    return this.toResponse(trip, user);
  }

  async messages(id: string, user: AuthUser, cursor?: string, limit?: number) {
    const trip = await this.requireTripFor(id, user);
    this.assertChat(trip);
    const items = await this.store.listMessages(id);
    return paginate(items, cursor, limit);
  }

  async sendMessage(id: string, user: AuthUser, text: string) {
    const trip = await this.requireTripFor(id, user);
    this.assertChat(trip);
    const message = {
      id: prefixedId('msg'),
      tripId: id,
      senderId: user.id,
      text,
      createdAt: new Date(),
      readBy: [user.id],
    };
    await this.store.saveMessage(message);
    return message;
  }

  async readMessage(tripId: string, messageId: string, user: AuthUser) {
    await this.requireTripFor(tripId, user);
    const list = await this.store.listMessages(tripId);
    const message = list.find((item) => item.id === messageId);
    if (!message) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Mensaje no encontrado');
    }
    if (!message.readBy.includes(user.id)) message.readBy.push(user.id);
    await this.store.saveMessage(message);
    return message;
  }

  async rate(
    id: string,
    user: AuthUser,
    dto: { stars: number; tags?: string[]; comment?: string },
  ) {
    const trip = await this.requireTripFor(id, user);
    if (trip.status !== TripStatus.COMPLETED) {
      throw new ApiException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'TRIP_NOT_COMPLETED',
        'Solo se califica un viaje completado',
      );
    }
    const toUserId = user.id === trip.passengerId ? trip.driverId : trip.passengerId;
    if (!toUserId) {
      throw new ApiException(HttpStatus.CONFLICT, 'NO_COUNTERPART', 'No hay contraparte para calificar');
    }
    const existing = (await this.store.listRatingsByTrip(id)).find(
      (rating) => rating.fromUserId === user.id,
    );
    if (existing) {
      throw new ApiException(HttpStatus.CONFLICT, 'ALREADY_RATED', 'Ya calificaste este viaje');
    }
    const rating = {
      id: prefixedId('rtg'),
      tripId: id,
      fromUserId: user.id,
      toUserId,
      stars: dto.stars,
      tags: dto.tags ?? [],
      comment: dto.comment,
      createdAt: new Date(),
    };
    await this.store.saveRating(rating);
    await this.recomputeRating(toUserId);
    return rating;
  }

  async payment(id: string, user: AuthUser) {
    const trip = await this.requireTripFor(id, user);
    return {
      tripId: trip.id,
      method: trip.paymentMethod,
      amountPen: trip.acceptedFarePen ?? trip.offeredFarePen,
      status: trip.status === TripStatus.COMPLETED ? 'CONFIRMED' : 'PENDING',
    };
  }

  async confirmPayment(id: string, user: AuthUser) {
    const trip = await this.requireAssignedDriver(id, user);
    if (trip.status !== TripStatus.COMPLETED) {
      throw new ApiException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'TRIP_NOT_COMPLETED',
        'Confirma el cobro cuando el viaje esté completado',
      );
    }
    return this.payment(id, user);
  }

  async sos(id: string, user: AuthUser) {
    const trip = await this.requireTripFor(id, user);
    const notification = {
      id: prefixedId('ntf'),
      userId: DEMO_ADMIN_ID,
      title: 'SOS',
      body: `Alerta SOS en viaje ${trip.code}`,
      read: false,
      createdAt: new Date(),
    };
    await this.store.saveNotification(notification);
    return {
      ok: true,
      tripId: trip.id,
      police: '105',
      raisedAt: toIsoLima(),
    };
  }

  async toResponse(trip: TripRecord, user: AuthUser) {
    const quote = await this.store.getQuote(trip.quoteId);
    return {
      id: trip.id,
      code: trip.code,
      status: trip.status,
      passengerId: trip.passengerId,
      driverId: trip.driverId ?? null,
      origin: trip.origin,
      destination: trip.destination,
      offeredFarePen: trip.offeredFarePen,
      acceptedFarePen: trip.acceptedFarePen ?? null,
      quoteFarePen: quote?.farePen ?? null,
      paymentMethod: trip.paymentMethod,
      notes: trip.notes ?? null,
      distanceKm: quote?.distanceKm ?? null,
      durationMinutes: quote?.durationMinutes ?? null,
      canCancel: CANCELABLE_STATUSES.includes(trip.status),
      canStart: trip.status === TripStatus.DRIVER_ARRIVED && user.role === UserRole.DRIVER,
      createdAt: toIsoLima(trip.createdAt),
      updatedAt: toIsoLima(trip.updatedAt),
    };
  }

  private async requireTrip(id: string) {
    const trip = await this.store.getTrip(id);
    if (!trip) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Viaje no encontrado');
    }
    return trip;
  }

  private async requireTripFor(id: string, user: AuthUser) {
    const trip = await this.requireTrip(id);
    const allowed =
      user.role === UserRole.ADMIN ||
      trip.passengerId === user.id ||
      trip.driverId === user.id ||
      (user.role === UserRole.DRIVER &&
        !trip.driverId &&
        [TripStatus.SEARCHING_DRIVER, TripStatus.NEGOTIATING].includes(trip.status));
    if (!allowed) {
      throw new ApiException(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'No eres participante de este viaje');
    }
    return trip;
  }

  private async requireAssignedDriver(id: string, user: AuthUser) {
    const trip = await this.requireTrip(id);
    this.assertDriver(user);
    if (trip.driverId !== user.id) {
      throw new ApiException(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'Este viaje no está asignado a ti');
    }
    return trip;
  }

  private assertDriver(user: AuthUser) {
    if (user.role !== UserRole.DRIVER) {
      throw new ApiException(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'Solo un piloto puede hacer esta acción');
    }
  }

  private assertStatus(trip: TripRecord, allowed: TripStatus[], message: string) {
    if (!allowed.includes(trip.status)) {
      throw new ApiException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'TRIP_INVALID_TRANSITION',
        message,
        { currentStatus: trip.status },
      );
    }
  }

  private assertChat(trip: TripRecord) {
    if (!CHAT_STATUSES.includes(trip.status)) {
      throw new ApiException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'CHAT_UNAVAILABLE',
        'El chat está disponible desde que el piloto va en camino hasta el viaje en curso',
      );
    }
  }

  private assertFareRange(offered: number, quoteFare: number) {
    const min = quoteFare * (1 - FARE_TOLERANCE);
    const max = quoteFare * (1 + FARE_TOLERANCE);
    if (offered < min || offered > max) {
      throw new ApiException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'FARE_OUT_OF_RANGE',
        'La oferta está fuera del rango permitido respecto a la cotización',
        { quoteFarePen: quoteFare, min: round(min), max: round(max) },
      );
    }
  }

  private async activeFor(userId: string, field: 'passengerId' | 'driverId') {
    const trips = await this.store.listTrips();
    return trips.some(
      (trip) => trip[field] === userId && ACTIVE_TRIP_STATUSES.includes(trip.status),
    );
  }

  private async touch(trip: TripRecord) {
    trip.updatedAt = new Date();
    await this.store.saveTrip(trip);
  }

  private async pushLedger(
    userId: string,
    type: 'TRIP_PAYOUT' | 'COMMISSION' | 'ADJUSTMENT',
    amountPen: number,
    tripId: string,
  ) {
    await this.store.addLedgerEntry({
      id: prefixedId('ldg'),
      userId,
      type,
      amountPen: round(amountPen),
      tripId,
      createdAt: new Date(),
    });
  }

  private async recomputeRating(userId: string) {
    const ratings = await this.store.listRatingsToUser(userId);
    if (!ratings.length) return;
    const user = await this.usersService.requireUser(userId);
    user.rating = round(ratings.reduce((sum, rating) => sum + rating.stars, 0) / ratings.length);
    await this.store.saveUser(user);
  }

  private periodRange(period?: string, from?: string, to?: string): {
    start?: Date;
    end?: Date;
  } {
    if (from || to) return parseDayRange(from, to);
    if (!period) return {};
    const now = new Date();
    if (period === 'week') {
      return { start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), end: now };
    }
    if (period === 'month') {
      return { start: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), end: now };
    }
    return parseDayRange(now.toISOString().slice(0, 10), now.toISOString().slice(0, 10));
  }
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}