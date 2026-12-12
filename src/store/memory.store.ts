import { Injectable } from '@nestjs/common';
import { DriverStatus } from '../common/enums/driver-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { hashPassword } from '../common/crypto/password';
import {
  DocumentRecord,
  FavoriteRecord,
  LedgerRecord,
  MessageRecord,
  NotificationRecord,
  OfferRecord,
  PaymentMethodRecord,
  PlaceRecord,
  QuoteRecord,
  RatingRecord,
  TripRecord,
  UserRecord,
} from './types';

export const DEMO_PASSWORD = 'demo1234';
export const DEMO_PASSENGER_ID = 'usr_passenger_alejandro';
export const DEMO_DRIVER_ID = 'usr_driver_carlos';
export const DEMO_ADMIN_ID = 'usr_admin';

@Injectable()
export class MemoryStore {
  users = new Map<string, UserRecord>();
  refreshTokens = new Map<string, { userId: string; expiresAt: Date }>();
  otps = new Map<string, { code: string; expiresAt: Date }>();
  places = new Map<string, PlaceRecord>();
  recentPlaces = new Map<string, string[]>();
  quotes = new Map<string, QuoteRecord>();
  trips = new Map<string, TripRecord>();
  offers = new Map<string, OfferRecord>();
  messages = new Map<string, MessageRecord[]>();
  ratings = new Map<string, RatingRecord[]>();
  documents = new Map<string, DocumentRecord[]>();
  deviceTokens = new Map<string, string[]>();
  favorites = new Map<string, FavoriteRecord[]>();
  emergencyContacts = new Map<string, { name: string; phone: string }[]>();
  notifications = new Map<string, NotificationRecord[]>();
  paymentMethods = new Map<string, PaymentMethodRecord[]>();
  ledger = new Map<string, LedgerRecord[]>();
  idempotency = new Map<string, unknown>();
  settings = {
    commissionPercent: 15,
    city: 'Lima',
    currency: 'PEN',
  };

  constructor() {
    this.seed();
  }

  private seed() {
    const passwordHash = hashPassword(DEMO_PASSWORD);
    const now = new Date();

    this.users.set(DEMO_PASSENGER_ID, {
      id: DEMO_PASSENGER_ID,
      name: 'Alejandro Morales',
      identifier: '+51987654321',
      phone: '+51987654321',
      passwordHash,
      role: UserRole.PASSENGER,
      district: 'Miraflores',
      rating: 4.9,
      tripsCount: 12,
      location: {
        latitude: -12.1217,
        longitude: -77.0306,
        address: 'Parque Kennedy, Miraflores',
      },
      createdAt: now,
    });

    this.users.set(DEMO_DRIVER_ID, {
      id: DEMO_DRIVER_ID,
      name: 'Carlos Gómez',
      identifier: '+51911112222',
      phone: '+51911112222',
      passwordHash,
      role: UserRole.DRIVER,
      district: 'Miraflores',
      rating: 4.8,
      tripsCount: 86,
      acceptanceRate: 0.92,
      driverStatus: DriverStatus.AVAILABLE,
      location: {
        latitude: -12.1214,
        longitude: -77.0298,
        address: 'Av. Larco, Miraflores',
      },
      heading: 42,
      vehicle: {
        plate: 'ABC-123',
        model: 'Honda CB 190',
        color: 'Roja',
        cc: 190,
      },
      createdAt: now,
    });

    this.users.set(DEMO_ADMIN_ID, {
      id: DEMO_ADMIN_ID,
      name: 'Admin MotoFlash',
      identifier: 'admin@motoflash.pe',
      email: 'admin@motoflash.pe',
      passwordHash,
      role: UserRole.ADMIN,
      rating: 5,
      tripsCount: 0,
      createdAt: now,
    });

    const places: PlaceRecord[] = [
      {
        id: 'plc_kennedy',
        name: 'Parque Kennedy',
        address: 'Av. Larco cdra. 10, Miraflores',
        category: 'leisure',
        district: 'Miraflores',
        latitude: -12.1217,
        longitude: -77.0306,
      },
      {
        id: 'plc_jockey',
        name: 'Jockey Plaza',
        address: 'Av. Javier Prado Este 4200, Surco',
        category: 'shopping',
        district: 'Santiago de Surco',
        latitude: -12.0858,
        longitude: -76.9772,
      },
      {
        id: 'plc_larcomar',
        name: 'Larcomar',
        address: 'Malecón de la Reserva 610, Miraflores',
        category: 'leisure',
        district: 'Miraflores',
        latitude: -12.1318,
        longitude: -77.0305,
      },
      {
        id: 'plc_armas',
        name: 'Plaza de Armas',
        address: 'Jr. Carabaya, Cercado de Lima',
        category: 'landmark',
        district: 'Cercado de Lima',
        latitude: -12.0464,
        longitude: -77.0428,
      },
    ];
    for (const place of places) {
      this.places.set(place.id, place);
    }

    this.recentPlaces.set(DEMO_PASSENGER_ID, ['plc_kennedy', 'plc_jockey']);
    this.documents.set(DEMO_DRIVER_ID, [
      {
        id: 'doc_license',
        driverId: DEMO_DRIVER_ID,
        type: 'license',
        fileName: 'licencia-carlos.pdf',
        status: 'valid',
        expiresAt: new Date('2027-06-01'),
      },
      {
        id: 'doc_soat',
        driverId: DEMO_DRIVER_ID,
        type: 'soat',
        fileName: 'soat-carlos.pdf',
        status: 'expiring',
        expiresAt: new Date('2026-12-20'),
      },
    ]);
    this.paymentMethods.set(DEMO_PASSENGER_ID, [
      { id: 'pay_cash', userId: DEMO_PASSENGER_ID, type: 'CASH', label: 'Efectivo' },
      { id: 'pay_yape', userId: DEMO_PASSENGER_ID, type: 'YAPE', label: 'Yape' },
    ]);
    this.favorites.set(DEMO_PASSENGER_ID, [
      {
        id: 'fav_home',
        userId: DEMO_PASSENGER_ID,
        label: 'Casa',
        kind: 'home',
        latitude: -12.1217,
        longitude: -77.0306,
        address: 'Parque Kennedy, Miraflores',
      },
    ]);
    this.emergencyContacts.set(DEMO_PASSENGER_ID, [
      { name: 'María Morales', phone: '+51955556666' },
    ]);
  }
}
