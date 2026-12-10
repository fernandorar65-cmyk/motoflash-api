import { Injectable } from '@nestjs/common';
import { Coordinate } from '../../../common/domain/geo-point';
import { haversineKm, round } from '../../../common/utils/geo';
import { DriverAvailability } from '../domain/driver-availability';
import { NearbyDriver } from '../domain/driver';
import { DriversRepository } from '../domain/drivers.repository';

const DEFAULT_RADIUS_KM = 5;

@Injectable()
export class DriversService {
  constructor(private readonly driversRepository: DriversRepository) {}

  listNearby(origin: Coordinate, radiusKm = DEFAULT_RADIUS_KM): NearbyDriver[] {
    return this.driversRepository
      .list()
      .filter((driver) => driver.availability === DriverAvailability.AVAILABLE)
      .map((driver) => ({
        id: driver.id,
        name: driver.name,
        plate: driver.plate,
        rating: driver.rating,
        completedTrips: driver.completedTrips,
        distanceKm: round(haversineKm(origin, driver.position), 2),
        availability: DriverAvailability.AVAILABLE,
        motorcycle: driver.motorcycle,
      }))
      .filter((driver) => driver.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm || b.rating - a.rating);
  }
}
