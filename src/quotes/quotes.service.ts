import { HttpStatus, Injectable } from '@nestjs/common';
import { AuthUser } from '../common/auth/current-user.decorator';
import { DriverStatus } from '../common/enums/driver-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { estimateQuote, haversineKm } from '../common/geo';
import { ApiException } from '../common/http/api-exception';
import { prefixedId } from '../common/ids';
import { toIsoLima } from '../common/time/lima';
import { PlacesService } from '../places/places.service';
import { AppStoreService } from '../store/app-store.service';
import { Coordinates, QuoteRecord } from '../store/types';

const QUOTE_TTL_MS = 3 * 60 * 1000;

@Injectable()
export class QuotesService {
  constructor(
    private readonly store: AppStoreService,
    private readonly placesService: PlacesService,
  ) {}

  async create(
    user: AuthUser,
    dto: {
      origin: Coordinates;
      destination: Coordinates;
      service?: string;
    },
  ) {
    const estimate = estimateQuote(dto.origin, dto.destination);
    const pickupMinutes = await this.nearestPickup(dto.origin);
    const quote: QuoteRecord = {
      id: prefixedId('quo'),
      passengerId: user.id,
      origin: await this.resolvePoint(dto.origin),
      destination: await this.resolvePoint(dto.destination),
      service: dto.service ?? 'STANDARD',
      pickupMinutes,
      expiresAt: new Date(Date.now() + QUOTE_TTL_MS),
      createdAt: new Date(),
      ...estimate,
    };
    await this.store.saveQuote(quote);
    await this.placesService.remember(user.id, dto.origin.placeId);
    await this.placesService.remember(user.id, dto.destination.placeId);
    return this.toResponse(quote);
  }

  async requireValid(quoteId: string, passengerId: string) {
    const quote = await this.store.getQuote(quoteId);
    if (!quote) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'QUOTE_NOT_FOUND', 'Cotización no encontrada');
    }
    if (quote.passengerId !== passengerId) {
      throw new ApiException(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'Esta cotización no te pertenece');
    }
    if (quote.expiresAt < new Date()) {
      throw new ApiException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'QUOTE_EXPIRED',
        'La cotización caducó. Vuelve a cotizar.',
      );
    }
    return quote;
  }

  toResponse(quote: QuoteRecord) {
    return {
      quoteId: quote.id,
      farePen: quote.farePen,
      distanceKm: quote.distanceKm,
      durationMinutes: quote.durationMinutes,
      pickupMinutes: quote.pickupMinutes,
      expiresAt: toIsoLima(quote.expiresAt),
      service: quote.service,
      origin: quote.origin,
      destination: quote.destination,
    };
  }

  private async resolvePoint(point: Coordinates): Promise<Coordinates> {
    if (point.placeId) {
      const place = await this.store.getPlace(point.placeId);
      if (place) {
        return {
          latitude: point.latitude ?? place.latitude,
          longitude: point.longitude ?? place.longitude,
          placeId: place.id,
          name: place.name,
          address: place.address,
        };
      }
    }
    return point;
  }

  private async nearestPickup(origin: Coordinates) {
    const drivers = (await this.store.listUsers()).filter(
      (user) =>
        user.role === UserRole.DRIVER &&
        user.driverStatus === DriverStatus.AVAILABLE &&
        user.location,
    );
    if (!drivers.length) return 6;
    const nearest = Math.min(
      ...drivers.map((driver) =>
        haversineKm(origin, driver.location as Coordinates),
      ),
    );
    return Math.max(2, Math.round((nearest / 25) * 60));
  }
}