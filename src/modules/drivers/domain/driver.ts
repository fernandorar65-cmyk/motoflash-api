import { Coordinate } from '../../../common/domain/geo-point';
import { DriverAvailability } from './driver-availability';

export type DriverMotorcycle = {
  model: string;
  color: string;
  engineCc: number;
  highlight: string;
};

export type Driver = {
  id: string;
  name: string;
  plate: string;
  rating: number;
  completedTrips: number;
  availability: DriverAvailability;
  position: Coordinate;
  motorcycle: DriverMotorcycle;
};

export type NearbyDriver = {
  id: string;
  name: string;
  plate: string;
  rating: number;
  completedTrips: number;
  distanceKm: number;
  availability: DriverAvailability;
  motorcycle: DriverMotorcycle;
};
