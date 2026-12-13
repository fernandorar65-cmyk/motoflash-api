import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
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
import { DatabaseSeedService } from './database.seed';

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

@Module({
  imports: [TypeOrmModule.forFeature(entities)],
  providers: [DatabaseSeedService],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}