import { PlaceCategory } from '../domain/place-category';
import { Place } from '../domain/place';

export type SearchPlacesQuery = {
  q?: string;
  excludeId?: string;
  category?: PlaceCategory;
};

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function searchPlaces(
  places: readonly Place[],
  query: SearchPlacesQuery,
): Place[] {
  const text = normalize(query.q ?? '');

  return places.filter((place) => {
    if (query.excludeId && place.id === query.excludeId) {
      return false;
    }
    if (query.category && place.category !== query.category) {
      return false;
    }
    if (!text) {
      return true;
    }
    return normalize(
      `${place.name} ${place.address} ${place.district}`,
    ).includes(text);
  });
}
