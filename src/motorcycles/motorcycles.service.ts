import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { UserRole } from '../common/enums/user-role.enum';
import { DEMO_RIDER_ID, UsersService } from '../users/users.service';
import { CreateMotorcycleDto } from './dto/create-motorcycle.dto';
import { Motorcycle } from './entities/motorcycle.entity';

export const DEMO_MOTORCYCLE_ID = 'moto-carlos-1';

@Injectable()
export class MotorcyclesService {
  private readonly motorcycles = new Map<string, Motorcycle>();

  constructor(private readonly usersService: UsersService) {
    this.seed();
  }

  create(dto: CreateMotorcycleDto): Motorcycle {
    const rider = this.usersService.findOne(dto.riderId);
    if (rider.role !== UserRole.RIDER) {
      throw new BadRequestException(
        'Solo un motociclista puede registrar una moto',
      );
    }

    const motorcycle: Motorcycle = {
      id: randomUUID(),
      riderId: dto.riderId,
      plate: dto.plate.toUpperCase(),
      brand: dto.brand,
      model: dto.model,
      color: dto.color,
      year: dto.year,
      createdAt: new Date(),
    };

    this.motorcycles.set(motorcycle.id, motorcycle);
    return motorcycle;
  }

  findAll(): Motorcycle[] {
    return [...this.motorcycles.values()];
  }

  findOne(id: string): Motorcycle {
    const motorcycle = this.motorcycles.get(id);
    if (!motorcycle) {
      throw new NotFoundException(`Moto ${id} no encontrada`);
    }
    return motorcycle;
  }

  findByRider(riderId: string): Motorcycle | undefined {
    return [...this.motorcycles.values()].find(
      (motorcycle) => motorcycle.riderId === riderId,
    );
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

  private seed() {
    this.motorcycles.set(DEMO_MOTORCYCLE_ID, {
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
