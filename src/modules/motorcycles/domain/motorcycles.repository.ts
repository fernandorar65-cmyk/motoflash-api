import { Motorcycle } from './motorcycle';

export abstract class MotorcyclesRepository {
  abstract insert(motorcycle: Motorcycle): void;
  abstract list(): Motorcycle[];
  abstract findById(id: string): Motorcycle | undefined;
}
