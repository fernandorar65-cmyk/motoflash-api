import { InMemoryPlacesRepository } from '../infrastructure/in-memory-places.repository';
import { PlacesRepository } from '../domain/places.repository';
import { PlaceCategory } from '../domain/place-category';
import { PlacesService } from './places.service';

describe('PlacesService', () => {
  const repository: PlacesRepository = new InMemoryPlacesRepository();
  const service = new PlacesService(repository);

  it('lista el catálogo de Lima con identificadores opacos', () => {
    const places = service.list();

    expect(places).toHaveLength(13);
    expect(places.some((place) => place.id === 'pardo')).toBe(false);
    expect(places.some((place) => place.name === 'Larcomar')).toBe(true);
  });

  it('busca por nombre, dirección o distrito sin distinguir tildes', () => {
    const byName = service.list({ q: 'jose pardo' });
    expect(byName.map((place) => place.name)).toEqual(['Av. José Pardo']);

    const byDistrict = service.list({ q: 'barranco' });
    expect(byDistrict.map((place) => place.name)).toEqual([
      'Puente de los Suspiros',
    ]);
  });

  it('excluye un lugar y filtra por categoría', () => {
    const origin = service.list({ q: 'jockey' })[0];
    const malls = service.list({
      category: PlaceCategory.MALL,
      excludeId: origin.id,
    });

    expect(malls.map((place) => place.name)).toEqual(['Real Plaza Salaverry']);
  });
});
