import { Ride } from './ride';

export abstract class RidesRepository {
  abstract insert(ride: Ride): void;
  abstract save(ride: Ride): void;
  abstract list(): Ride[];
  abstract findById(id: string): Ride | undefined;
}
