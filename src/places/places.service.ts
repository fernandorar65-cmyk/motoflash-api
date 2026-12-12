import { HttpStatus, Injectable } from '@nestjs/common';
import { AuthUser } from '../common/auth/current-user.decorator';
import { haversineKm } from '../common/geo';
import { ApiException } from '../common/http/api-exception';
import { MemoryStore } from '../store/memory.store';

@Injectable()
export class PlacesService {
  constructor(private readonly store: MemoryStore) {}

  search(q?: string, lat?: number, lng?: number, category?: string, limit = 20) {
    let places = [...this.store.places.values()];
    if (q) {
      const term = q.toLowerCase();
      places = places.filter(
        (place) =>
          place.name.toLowerCase().includes(term) ||
          place.address.toLowerCase().includes(term) ||
          place.district.toLowerCase().includes(term),
      );
    }
    if (category) {
      places = places.filter((place) => place.category === category);
    }
    if (lat != null && lng != null) {
      places = places
        .map((place) => ({
          ...place,
          distanceKm: haversineKm(
            { latitude: lat, longitude: lng },
            { latitude: place.latitude, longitude: place.longitude },
          ),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return places.slice(0, Math.min(limit, 50));
  }

  recent(user: AuthUser, limit = 10) {
    const ids = this.store.recentPlaces.get(user.id) ?? [];
    return ids
      .map((id) => this.store.places.get(id))
      .filter(Boolean)
      .slice(0, limit);
  }

  findOne(id: string) {
    const place = this.store.places.get(id);
    if (!place) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Lugar no encontrado');
    }
    return place;
  }

  remember(userId: string, placeId?: string) {
    if (!placeId) return;
    const current = this.store.recentPlaces.get(userId) ?? [];
    this.store.recentPlaces.set(userId, [placeId, ...current.filter((id) => id !== placeId)].slice(0, 10));
  }
}
