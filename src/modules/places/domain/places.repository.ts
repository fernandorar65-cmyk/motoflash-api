import { Place } from './place';

export abstract class PlacesRepository {
  abstract list(): Place[];
  abstract findById(id: string): Place | undefined;
}
