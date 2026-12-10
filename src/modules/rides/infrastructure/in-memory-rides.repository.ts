import { Injectable } from '@nestjs/common';
import { Ride } from '../domain/ride';
import { RidesRepository } from '../domain/rides.repository';

@Injectable()
export class InMemoryRidesRepository extends RidesRepository {
  private readonly rides = new Map<string, Ride>();

  insert(ride: Ride): void {
    this.rides.set(ride.id, ride);
  }

  save(ride: Ride): void {
    this.rides.set(ride.id, ride);
  }

  list(): Ride[] {
    return [...this.rides.values()];
  }

  findById(id: string): Ride | undefined {
    return this.rides.get(id);
  }
}
