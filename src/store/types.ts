import { DriverStatus } from '../common/enums/driver-status.enum';
import { TripStatus } from '../common/enums/trip-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { GeoPoint } from '../common/geo';

export type Coordinates = GeoPoint & {
  placeId?: string;
  address?: string;
  name?: string;
};

export type UserRecord = {
  id: string;
  name: string;
  identifier: string;
  phone?: string;
  email?: string;
  passwordHash: string;
  role: UserRole;
  photoUrl?: string;
  district?: string;
  rating: number;
  tripsCount: number;
  acceptanceRate?: number;
  driverStatus?: DriverStatus;
  location?: Coordinates;
  heading?: number;
  vehicle?: {
    plate: string;
    model: string;
    color: string;
    cc: number;
  };
  createdAt: Date;
};

export type PlaceRecord = {
  id: string;
  name: string;
  address: string;
  category: string;
  district: string;
  latitude: number;
  longitude: number;
};

export type QuoteRecord = {
  id: string;
  passengerId: string;
  origin: Coordinates;
  destination: Coordinates;
  service: string;
  farePen: number;
  distanceKm: number;
  durationMinutes: number;
  pickupMinutes: number;
  expiresAt: Date;
  createdAt: Date;
};

export type TripRecord = {
  id: string;
  code: string;
  passengerId: string;
  driverId?: string;
  quoteId: string;
  origin: Coordinates;
  destination: Coordinates;
  status: TripStatus;
  offeredFarePen: number;
  acceptedFarePen?: number;
  paymentMethod: string;
  notes?: string | null;
  rejectedBy: string[];
  createdAt: Date;
  updatedAt: Date;
  acceptedAt?: Date;
  arrivedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  cancelledAt?: Date;
  cancelReason?: string;
  cancelledBy?: string;
};

export type OfferRecord = {
  id: string;
  tripId: string;
  fromUserId: string;
  farePen: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: Date;
};

export type MessageRecord = {
  id: string;
  tripId: string;
  senderId: string;
  text: string;
  createdAt: Date;
  readBy: string[];
};

export type RatingRecord = {
  id: string;
  tripId: string;
  fromUserId: string;
  toUserId: string;
  stars: number;
  tags: string[];
  comment?: string;
  createdAt: Date;
};

export type DocumentRecord = {
  id: string;
  driverId: string;
  type: string;
  fileName: string;
  status: 'valid' | 'expiring' | 'expired' | 'pending';
  expiresAt?: Date;
};

export type FavoriteRecord = {
  id: string;
  userId: string;
  label: string;
  kind: 'home' | 'work' | 'custom';
  latitude: number;
  longitude: number;
  address: string;
};

export type NotificationRecord = {
  id: string;
  userId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: Date;
};

export type PaymentMethodRecord = {
  id: string;
  userId: string;
  type: 'CASH' | 'YAPE';
  label: string;
};

export type LedgerRecord = {
  id: string;
  userId: string;
  type: 'TRIP_PAYOUT' | 'COMMISSION' | 'ADJUSTMENT';
  amountPen: number;
  tripId?: string;
  createdAt: Date;
};
