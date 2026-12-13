import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { TripStatus } from '../../common/enums/trip-status.enum';
import * as StoreTypes from '../../store/types';

@Entity('trips')
export class TripEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ length: 16 })
  code: string;

  @Column({ name: 'passenger_id', length: 64 })
  passengerId: string;

  @Column({ name: 'driver_id', length: 64, nullable: true })
  driverId?: string;

  @Column({ name: 'quote_id', length: 64 })
  quoteId: string;

  @Column({ type: 'json' })
  origin: StoreTypes.Coordinates;

  @Column({ type: 'json' })
  destination: StoreTypes.Coordinates;

  @Column({ type: 'varchar', length: 32 })
  status: TripStatus;

  @Column({ name: 'offered_fare_pen', type: 'decimal', precision: 10, scale: 2 })
  offeredFarePen: number;

  @Column({
    name: 'accepted_fare_pen',
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  acceptedFarePen?: number;

  @Column({ name: 'payment_method', length: 32 })
  paymentMethod: string;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @Column({ name: 'rejected_by', type: 'json', default: () => "'[]'" })
  rejectedBy: string[];

  @Column({ name: 'accepted_at', type: 'datetime', nullable: true })
  acceptedAt?: Date;

  @Column({ name: 'arrived_at', type: 'datetime', nullable: true })
  arrivedAt?: Date;

  @Column({ name: 'started_at', type: 'datetime', nullable: true })
  startedAt?: Date;

  @Column({ name: 'completed_at', type: 'datetime', nullable: true })
  completedAt?: Date;

  @Column({ name: 'cancelled_at', type: 'datetime', nullable: true })
  cancelledAt?: Date;

  @Column({ name: 'cancel_reason', type: 'text', nullable: true })
  cancelReason?: string;

  @Column({ name: 'cancelled_by', length: 64, nullable: true })
  cancelledBy?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}