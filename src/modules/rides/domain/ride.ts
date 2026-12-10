import { GeoPoint } from '../../../common/domain/geo-point';
import { RideStatus } from './ride-status';

export type RideRating = {
  stars: number;
  comment?: string;
};

export type Ride = {
  id: string;
  passengerId: string;
  riderId?: string;
  motorcycleId?: string;
  origin: GeoPoint;
  destination: GeoPoint;
  status: RideStatus;
  distanceKm: number;
  durationMin: number;
  estimatedFare: number;
  currency: string;
  createdAt: Date;
  acceptedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  cancelledAt?: Date;
  cancelReason?: string;
  rating?: RideRating;
};
