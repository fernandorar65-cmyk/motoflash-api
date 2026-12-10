import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { UserRole } from '../../users/domain/user-role';
import { UsersService } from '../../users/application/users.service';
import { Motorcycle } from '../domain/motorcycle';
import { MotorcyclesRepository } from '../domain/motorcycles.repository';

type CreateMotorcycleInput = {
  riderId: string;
  plate: string;
  brand: string;
  model: string;
  color: string;
  year?: number;
};

@Injectable()
export class MotorcyclesService {
  constructor(
    private readonly usersService: UsersService,
    private readonly motorcyclesRepository: MotorcyclesRepository,
  ) {}

  create(input: CreateMotorcycleInput): Motorcycle {
    const rider = this.usersService.findOne(input.riderId);
    if (rider.role !== UserRole.RIDER) {
      throw new BadRequestException(
        'Solo un motociclista puede registrar una moto',
      );
    }

    const motorcycle: Motorcycle = {
      id: randomUUID(),
      riderId: input.riderId,
      plate: input.plate.toUpperCase(),
      brand: input.brand,
      model: input.model,
      color: input.color,
      year: input.year,
      createdAt: new Date(),
    };

    this.motorcyclesRepository.insert(motorcycle);
    return motorcycle;
  }

  findAll(): Motorcycle[] {
    return this.motorcyclesRepository.list();
  }

  findOne(id: string): Motorcycle {
    const motorcycle = this.motorcyclesRepository.findById(id);
    if (!motorcycle) {
      throw new NotFoundException(`Moto ${id} no encontrada`);
    }
    return motorcycle;
  }

  findByRider(riderId: string): Motorcycle | undefined {
    return this.motorcyclesRepository
      .list()
      .find((motorcycle) => motorcycle.riderId === riderId);
  }

  getByRider(riderId: string): Motorcycle {
    const motorcycle = this.findByRider(riderId);
    if (!motorcycle) {
      throw new BadRequestException(
        `El motociclista ${riderId} no tiene una moto registrada`,
      );
    }
    return motorcycle;
  }
}
