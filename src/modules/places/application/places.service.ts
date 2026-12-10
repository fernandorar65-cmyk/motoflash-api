import { Injectable, NotFoundException } from '@nestjs/common';
import { Place } from '../domain/place';
import { PlacesRepository } from '../domain/places.repository';
import { SearchPlacesQuery, searchPlaces } from './search-places';

@Injectable()
export class PlacesService {
  constructor(private readonly placesRepository: PlacesRepository) {}

  list(query: SearchPlacesQuery = {}): Place[] {
    return searchPlaces(this.placesRepository.list(), query);
  }

  findOne(id: string): Place {
    const place = this.placesRepository.findById(id);
    if (!place) {
      throw new NotFoundException(`Lugar ${id} no encontrado`);
    }
    return place;
  }
}
