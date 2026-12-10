import { Injectable } from '@nestjs/common';
import { DEMO_RIDER_ID } from '../../users/domain/demo-users';
import { DEMO_MOTORCYCLE_ID } from '../domain/demo-motorcycle';
import { Motorcycle } from '../domain/motorcycle';
import { MotorcyclesRepository } from '../domain/motorcycles.repository';

@Injectable()
export class InMemoryMotorcyclesRepository extends MotorcyclesRepository {
  private readonly motorcycles = new Map<string, Motorcycle>();

  constructor() {
    super();
    this.seed();
  }

  insert(motorcycle: Motorcycle): void {
    this.motorcycles.set(motorcycle.id, motorcycle);
  }

  list(): Motorcycle[] {
    return [...this.motorcycles.values()];
  }

  findById(id: string): Motorcycle | undefined {
    return this.motorcycles.get(id);
  }

  private seed() {
    this.insert({
      id: DEMO_MOTORCYCLE_ID,
      riderId: DEMO_RIDER_ID,
      plate: 'ABC12D',
      brand: 'Yamaha',
      model: 'FZ 2.0',
      color: 'Negra',
      year: 2023,
      createdAt: new Date(),
    });
  }
}
