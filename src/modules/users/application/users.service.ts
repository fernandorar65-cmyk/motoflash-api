import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { GeoPoint } from '../../../common/domain/geo-point';
import { UserRole } from '../domain/user-role';
import { User } from '../domain/user';
import { UsersRepository } from '../domain/users.repository';

type CreateUserInput = {
  name: string;
  phone: string;
  role: UserRole;
  currentLocation?: GeoPoint;
};

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  create(input: CreateUserInput): User {
    const user: User = {
      id: randomUUID(),
      name: input.name,
      phone: input.phone,
      role: input.role,
      rating: 5,
      currentLocation: input.currentLocation,
      createdAt: new Date(),
    };

    this.usersRepository.insert(user);
    return user;
  }

  findAll(role?: UserRole): User[] {
    const users = this.usersRepository.list();
    return role ? users.filter((user) => user.role === role) : users;
  }

  findOne(id: string): User {
    const user = this.usersRepository.findById(id);
    if (!user) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }
    return user;
  }

  updateLocation(id: string, location: GeoPoint): User {
    const user = this.findOne(id);
    user.currentLocation = location;
    this.usersRepository.save(user);
    return user;
  }
}
