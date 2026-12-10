import { Driver } from './driver';

export abstract class DriversRepository {
  abstract list(): Driver[];
}
