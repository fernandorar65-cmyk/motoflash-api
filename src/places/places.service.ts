import { HttpStatus, Injectable } from '@nestjs/common';
import { AuthUser } from '../common/auth/current-user.decorator';
import { haversineKm } from '../common/geo';
import { ApiException } from '../common/http/api-exception';
import { AppStoreService } from '../store/app-store.service';

@Injectable()
export class PlacesService {
  constructor(private readonly store: AppStoreService) {}

  async search(q?: string, lat?: number, lng?: number, category?: string, limit = 20) {
    let places = await this.store.listPlaces();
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

  async recent(user: AuthUser, limit = 10) {
    const ids = await this.store.getRecentPlaceIds(user.id);
    const rows = await Promise.all(ids.map((id) => this.store.getPlace(id)));
    return rows.filter(Boolean).slice(0, limit);
  }

  async findOne(id: string) {
    const place = await this.store.getPlace(id);
    if (!place) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Lugar no encontrado');
    }
    return place;
  }

  async remember(userId: string, placeId?: string) {
    if (!placeId) return;
    const current = await this.store.getRecentPlaceIds(userId);
    await this.store.setRecentPlaceIds(
      userId,
      [placeId, ...current.filter((id) => id !== placeId)].slice(0, 10),
    );
  }
}