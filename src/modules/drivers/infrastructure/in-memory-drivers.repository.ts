import { Injectable } from '@nestjs/common';
import { Driver } from '../domain/driver';
import { DriversRepository } from '../domain/drivers.repository';
import { DRIVER_SEED } from './driver.seed';

@Injectable()
export class InMemoryDriversRepository extends DriversRepository {
  list(): Driver[] {
    return DRIVER_SEED.map((driver) => ({
      ...driver,
      position: { ...driver.position },
      motorcycle: { ...driver.motorcycle },
    }));
  }
}
