import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { MotorcyclesService } from './application/motorcycles.service';
import { MotorcyclesRepository } from './domain/motorcycles.repository';
import { InMemoryMotorcyclesRepository } from './infrastructure/in-memory-motorcycles.repository';
import { MotorcyclesController } from './presentation/motorcycles.controller';

@Module({
  imports: [UsersModule],
  controllers: [MotorcyclesController],
  providers: [
    MotorcyclesService,
    {
      provide: MotorcyclesRepository,
      useClass: InMemoryMotorcyclesRepository,
    },
  ],
  exports: [MotorcyclesService],
})
export class MotorcyclesModule {}
