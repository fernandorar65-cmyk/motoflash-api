import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DriverDocumentEntity } from './entities/driver-document.entity';
import { OfferEntity } from './entities/offer.entity';
import { PlaceEntity } from './entities/place.entity';
import { QuoteEntity } from './entities/quote.entity';
import { RatingEntity } from './entities/rating.entity';
import { TripMessageEntity } from './entities/trip-message.entity';
import { TripEntity } from './entities/trip.entity';
import { UserEntity } from './entities/user.entity';
import {
  AppSettingsEntity,
  DeviceTokenEntity,
  EmergencyContactEntity,
  FavoriteEntity,
  IdempotencyEntity,
  LedgerEntryEntity,
  NotificationEntity,
  OtpEntity,
  PaymentMethodEntity,
  RefreshTokenEntity,
  UserRecentPlaceEntity,
} from './entities/user-extra.entity';

const entities = [
  UserEntity,
  RefreshTokenEntity,
  OtpEntity,
  PlaceEntity,
  UserRecentPlaceEntity,
  QuoteEntity,
  TripEntity,
  OfferEntity,
  TripMessageEntity,
  RatingEntity,
  DriverDocumentEntity,
  DeviceTokenEntity,
  PaymentMethodEntity,
  FavoriteEntity,
  EmergencyContactEntity,
  NotificationEntity,
  LedgerEntryEntity,
  IdempotencyEntity,
  AppSettingsEntity,
];

export function buildTypeOrmOptions(): TypeOrmModuleOptions {
  const useSqlite = process.env.DB_TYPE === 'sqlite';

  if (useSqlite) {
    return {
      type: 'better-sqlite3',
      database: process.env.DB_SQLITE_PATH ?? ':memory:',
      entities,
      synchronize: true,
      logging: process.env.DB_LOGGING === 'true',
    };
  }

  return {
    type: 'mysql',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    username: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'motoflash',
    entities,
    synchronize: process.env.DB_SYNC !== 'false',
    logging: process.env.DB_LOGGING === 'true',
    charset: 'utf8mb4',
  };
}