import { Module } from '@nestjs/common';
import { MotorcyclesModule } from '../motorcycles/motorcycles.module';
import { UsersModule } from '../users/users.module';
import { RidesController } from './rides.controller';
import { RidesService } from './rides.service';

@Module({
  imports: [UsersModule, MotorcyclesModule],
  controllers: [RidesController],
  providers: [RidesService],
})
export class RidesModule {}
