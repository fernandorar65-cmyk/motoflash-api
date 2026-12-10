import { Injectable } from '@nestjs/common';
import { Place } from '../domain/place';
import { PlacesRepository } from '../domain/places.repository';
import { PLACE_SEED } from './place.seed';

@Injectable()
export class InMemoryPlacesRepository extends PlacesRepository {
  list(): Place[] {
    return PLACE_SEED.map((place) => ({ ...place }));
  }

  findById(id: string): Place | undefined {
    const place = PLACE_SEED.find((item) => item.id === id);
    return place ? { ...place } : undefined;
  }
}
