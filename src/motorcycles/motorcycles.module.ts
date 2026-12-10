import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { MotorcyclesController } from './motorcycles.controller';
import { MotorcyclesService } from './motorcycles.service';

@Module({
  imports: [UsersModule],
  controllers: [MotorcyclesController],
  providers: [MotorcyclesService],
  exports: [MotorcyclesService],
})
export class MotorcyclesModule {}
