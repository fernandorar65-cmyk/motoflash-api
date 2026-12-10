import { Module } from '@nestjs/common';
import { DriversService } from './application/drivers.service';
import { DriversRepository } from './domain/drivers.repository';
import { InMemoryDriversRepository } from './infrastructure/in-memory-drivers.repository';
import { DriversController } from './presentation/drivers.controller';

@Module({
  controllers: [DriversController],
  providers: [
    DriversService,
    { provide: DriversRepository, useClass: InMemoryDriversRepository },
  ],
})
export class DriversModule {}
