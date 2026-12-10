import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { UserRole } from '../common/enums/user-role.enum';
import { Location } from '../common/models/location';
import { CreateUserDto } from './dto/create-user.dto';
import { User } from './entities/user.entity';

export const DEMO_PASSENGER_ID = 'user-passenger-ana';
export const DEMO_RIDER_ID = 'user-rider-carlos';

@Injectable()
export class UsersService {
  private readonly users = new Map<string, User>();

  constructor() {
    this.seed();
  }

  create(dto: CreateUserDto): User {
    const user: User = {
      id: randomUUID(),
      name: dto.name,
      phone: dto.phone,
      role: dto.role,
      rating: 5,
      currentLocation: dto.currentLocation,
      createdAt: new Date(),
    };

    this.users.set(user.id, user);
    return user;
  }

  findAll(role?: UserRole): User[] {
    const users = [...this.users.values()];
    return role ? users.filter((user) => user.role === role) : users;
  }

  findOne(id: string): User {
    const user = this.users.get(id);
    if (!user) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }
    return user;
  }

  updateLocation(id: string, location: Location): User {
    const user = this.findOne(id);
    user.currentLocation = location;
    this.users.set(id, user);
    return user;
  }

  private seed() {
    const now = new Date();

    this.users.set(DEMO_PASSENGER_ID, {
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

    this.users.set(DEMO_RIDER_ID, {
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
