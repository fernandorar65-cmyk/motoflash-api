import { Module } from '@nestjs/common';
import { MotorcyclesModule } from '../motorcycles/motorcycles.module';
import { UsersModule } from '../users/users.module';
import { RidesService } from './application/rides.service';
import { RidesRepository } from './domain/rides.repository';
import { InMemoryRidesRepository } from './infrastructure/in-memory-rides.repository';
import { RidesController } from './presentation/rides.controller';

@Module({
  imports: [UsersModule, MotorcyclesModule],
  controllers: [RidesController],
  providers: [
    RidesService,
    { provide: RidesRepository, useClass: InMemoryRidesRepository },
  ],
})
export class RidesModule {}
