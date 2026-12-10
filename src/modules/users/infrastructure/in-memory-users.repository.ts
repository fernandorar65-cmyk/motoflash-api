import { Injectable } from '@nestjs/common';
import { UserRole } from '../domain/user-role';
import { DEMO_PASSENGER_ID, DEMO_RIDER_ID } from '../domain/demo-users';
import { User } from '../domain/user';
import { UsersRepository } from '../domain/users.repository';

@Injectable()
export class InMemoryUsersRepository extends UsersRepository {
  private readonly users = new Map<string, User>();

  constructor() {
    super();
    this.seed();
  }

  insert(user: User): void {
    this.users.set(user.id, user);
  }

  save(user: User): void {
    this.users.set(user.id, user);
  }

  list(): User[] {
    return [...this.users.values()];
  }

  findById(id: string): User | undefined {
    return this.users.get(id);
  }

  private seed() {
    const now = new Date();

    this.insert({
      id: DEMO_PASSENGER_ID,
      name: 'Ana Pérez',
      phone: '+57 300 111 2222',
      role: UserRole.PASSENGER,
      rating: 4.9,
      currentLocation: {
        lat: 4.6761,
        lng: -74.0483,
        address: 'Parque de la 93, Bogotá',
      },
      createdAt: now,
    });

    this.insert({
      id: DEMO_RIDER_ID,
      name: 'Carlos Gómez',
      phone: '+57 310 333 4444',
      role: UserRole.RIDER,
      rating: 4.8,
      currentLocation: {
        lat: 4.6789,
        lng: -74.0498,
        address: 'Calle 94 # 13, Bogotá',
      },
      createdAt: now,
    });
  }
}
