import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';
import { DriverStatus } from '../../common/enums/driver-status.enum';
import { UserRole } from '../../common/enums/user-role.enum';
import * as StoreTypes from '../../store/types';

@Entity('users')
export class UserEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ length: 120 })
  name: string;

  @Column({ length: 120, unique: true })
  identifier: string;

  @Column({ length: 32, nullable: true })
  phone?: string;

  @Column({ length: 120, nullable: true })
  email?: string;

  @Column({ name: 'password_hash', length: 255 })
  passwordHash: string;

  @Column({ type: 'varchar', length: 16 })
  role: UserRole;

  @Column({ name: 'photo_url', length: 512, nullable: true })
  photoUrl?: string;

  @Column({ length: 80, nullable: true })
  district?: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 5 })
  rating: number;

  @Column({ name: 'trips_count', type: 'int', default: 0 })
  tripsCount: number;

  @Column({
    name: 'acceptance_rate',
    type: 'decimal',
    precision: 4,
    scale: 2,
    nullable: true,
  })
  acceptanceRate?: number;

  @Column({
    name: 'driver_status',
    type: 'varchar',
    length: 16,
    nullable: true,
  })
  driverStatus?: DriverStatus;

  @Column({ type: 'json', nullable: true })
  location?: StoreTypes.Coordinates;

  @Column({ type: 'int', nullable: true })
  heading?: number;

  @Column({ type: 'json', nullable: true })
  vehicle?: { plate: string; model: string; color: string; cc: number };

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}