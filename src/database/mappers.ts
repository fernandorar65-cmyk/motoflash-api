import { OfferEntity } from './entities/offer.entity';
import { DriverDocumentEntity } from './entities/driver-document.entity';
import { FavoriteEntity, LedgerEntryEntity, NotificationEntity, PaymentMethodEntity } from './entities/user-extra.entity';
import { PlaceEntity } from './entities/place.entity';
import { QuoteEntity } from './entities/quote.entity';
import { RatingEntity } from './entities/rating.entity';
import { TripMessageEntity } from './entities/trip-message.entity';
import { TripEntity } from './entities/trip.entity';
import { UserEntity } from './entities/user.entity';
import {
  DocumentRecord,
  FavoriteRecord,
  LedgerRecord,
  MessageRecord,
  NotificationRecord,
  OfferRecord,
  PaymentMethodRecord,
  PlaceRecord,
  QuoteRecord,
  RatingRecord,
  TripRecord,
  UserRecord,
} from '../store/types';

const n = (v: string | number | undefined) => (v === undefined ? 0 : Number(v));

export function userToRecord(e: UserEntity): UserRecord {
  return {
    id: e.id,
    name: e.name,
    identifier: e.identifier,
    phone: e.phone,
    email: e.email,
    passwordHash: e.passwordHash,
    role: e.role,
    photoUrl: e.photoUrl,
    district: e.district,
    rating: n(e.rating),
    tripsCount: e.tripsCount,
    acceptanceRate: e.acceptanceRate === undefined ? undefined : n(e.acceptanceRate),
    driverStatus: e.driverStatus,
    location: e.location,
    heading: e.heading,
    vehicle: e.vehicle,
    createdAt: e.createdAt,
  };
}

export function userFromRecord(r: UserRecord): UserEntity {
  const e = new UserEntity();
  Object.assign(e, { ...r });
  return e;
}

export function placeToRecord(e: PlaceEntity): PlaceRecord {
  return {
    id: e.id,
    name: e.name,
    address: e.address,
    category: e.category,
    district: e.district,
    latitude: n(e.latitude),
    longitude: n(e.longitude),
  };
}

export function quoteToRecord(e: QuoteEntity): QuoteRecord {
  return {
    id: e.id,
    passengerId: e.passengerId,
    origin: e.origin,
    destination: e.destination,
    service: e.service,
    farePen: n(e.farePen),
    distanceKm: n(e.distanceKm),
    durationMinutes: e.durationMinutes,
    pickupMinutes: e.pickupMinutes,
    expiresAt: e.expiresAt,
    createdAt: e.createdAt,
  };
}

export function tripToRecord(e: TripEntity): TripRecord {
  return {
    id: e.id,
    code: e.code,
    passengerId: e.passengerId,
    driverId: e.driverId,
    quoteId: e.quoteId,
    origin: e.origin,
    destination: e.destination,
    status: e.status,
    offeredFarePen: n(e.offeredFarePen),
    acceptedFarePen: e.acceptedFarePen === undefined ? undefined : n(e.acceptedFarePen),
    paymentMethod: e.paymentMethod,
    notes: e.notes,
    rejectedBy: e.rejectedBy ?? [],
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    acceptedAt: e.acceptedAt,
    arrivedAt: e.arrivedAt,
    startedAt: e.startedAt,
    completedAt: e.completedAt,
    cancelledAt: e.cancelledAt,
    cancelReason: e.cancelReason,
    cancelledBy: e.cancelledBy,
  };
}

export function tripFromRecord(r: TripRecord): TripEntity {
  const e = new TripEntity();
  Object.assign(e, { ...r, rejectedBy: r.rejectedBy ?? [] });
  return e;
}

export function offerToRecord(e: OfferEntity): OfferRecord {
  return {
    id: e.id,
    tripId: e.tripId,
    fromUserId: e.fromUserId,
    farePen: n(e.farePen),
    status: e.status,
    createdAt: e.createdAt,
  };
}

export function messageToRecord(e: TripMessageEntity): MessageRecord {
  return {
    id: e.id,
    tripId: e.tripId,
    senderId: e.senderId,
    text: e.text,
    createdAt: e.createdAt,
    readBy: e.readBy ?? [],
  };
}

export function ratingToRecord(e: RatingEntity): RatingRecord {
  return {
    id: e.id,
    tripId: e.tripId,
    fromUserId: e.fromUserId,
    toUserId: e.toUserId,
    stars: e.stars,
    tags: e.tags ?? [],
    comment: e.comment,
    createdAt: e.createdAt,
  };
}