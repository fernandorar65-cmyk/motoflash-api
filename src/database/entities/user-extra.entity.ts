import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('device_tokens')
export class DeviceTokenEntity {
  @PrimaryColumn({ length: 255 })
  token: string;

  @Column({ name: 'user_id', length: 64 })
  userId: string;
}

@Entity('payment_methods')
export class PaymentMethodEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ name: 'user_id', length: 64 })
  userId: string;

  @Column({ length: 16 })
  type: 'CASH' | 'YAPE';

  @Column({ length: 80 })
  label: string;
}

@Entity('favorites')
export class FavoriteEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ name: 'user_id', length: 64 })
  userId: string;

  @Column({ length: 80 })
  label: string;

  @Column({ length: 16 })
  kind: 'home' | 'work' | 'custom';

  @Column({ type: 'decimal', precision: 10, scale: 7 })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7 })
  longitude: number;

  @Column({ length: 255 })
  address: string;
}

@Entity('emergency_contacts')
export class EmergencyContactEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ name: 'user_id', length: 64 })
  userId: string;

  @Column({ length: 120 })
  name: string;

  @Column({ length: 32 })
  phone: string;
}

@Entity('notifications')
export class NotificationEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ name: 'user_id', length: 64 })
  userId: string;

  @Column({ length: 120 })
  title: string;

  @Column({ type: 'text' })
  body: string;

  @Column({ type: 'boolean', default: false })
  read: boolean;

  @Column({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}

@Entity('ledger_entries')
export class LedgerEntryEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ name: 'user_id', length: 64 })
  userId: string;

  @Column({ length: 24 })
  type: 'TRIP_PAYOUT' | 'COMMISSION' | 'ADJUSTMENT';

  @Column({ name: 'amount_pen', type: 'decimal', precision: 12, scale: 2 })
  amountPen: number;

  @Column({ name: 'trip_id', length: 64, nullable: true })
  tripId?: string;

  @Column({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}

@Entity('user_recent_places')
export class UserRecentPlaceEntity {
  @PrimaryColumn({ name: 'user_id', length: 64 })
  userId: string;

  @PrimaryColumn({ name: 'place_id', length: 64 })
  placeId: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;
}

@Entity('refresh_tokens')
export class RefreshTokenEntity {
  @PrimaryColumn({ length: 512 })
  token: string;

  @Column({ name: 'user_id', length: 64 })
  userId: string;

  @Column({ name: 'expires_at', type: 'datetime' })
  expiresAt: Date;
}

@Entity('otp_codes')
export class OtpEntity {
  @PrimaryColumn({ length: 120 })
  identifier: string;

  @Column({ length: 8 })
  code: string;

  @Column({ name: 'expires_at', type: 'datetime' })
  expiresAt: Date;
}

@Entity('idempotency_keys')
export class IdempotencyEntity {
  @PrimaryColumn({ length: 64 })
  key: string;

  @Column({ type: 'json' })
  response: unknown;
}

@Entity('app_settings')
export class AppSettingsEntity {
  @PrimaryColumn({ length: 16, default: 'default' })
  id: string;

  @Column({ name: 'commission_percent', type: 'decimal', precision: 5, scale: 2 })
  commissionPercent: number;

  @Column({ length: 80 })
  city: string;

  @Column({ length: 8, default: 'PEN' })
  currency: string;
}