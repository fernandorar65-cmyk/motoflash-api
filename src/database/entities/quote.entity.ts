import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';
import * as StoreTypes from '../../store/types';

@Entity('quotes')
export class QuoteEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ name: 'passenger_id', length: 64 })
  passengerId: string;

  @Column({ type: 'json' })
  origin: StoreTypes.Coordinates;

  @Column({ type: 'json' })
  destination: StoreTypes.Coordinates;

  @Column({ length: 32, default: 'STANDARD' })
  service: string;

  @Column({ name: 'fare_pen', type: 'decimal', precision: 10, scale: 2 })
  farePen: number;

  @Column({ name: 'distance_km', type: 'decimal', precision: 8, scale: 2 })
  distanceKm: number;

  @Column({ name: 'duration_minutes', type: 'int' })
  durationMinutes: number;

  @Column({ name: 'pickup_minutes', type: 'int' })
  pickupMinutes: number;

  @Column({ name: 'expires_at', type: 'datetime' })
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}