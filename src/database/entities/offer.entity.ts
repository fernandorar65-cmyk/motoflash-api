import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('trip_offers')
export class OfferEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ name: 'trip_id', length: 64 })
  tripId: string;

  @Column({ name: 'from_user_id', length: 64 })
  fromUserId: string;

  @Column({ name: 'fare_pen', type: 'decimal', precision: 10, scale: 2 })
  farePen: number;

  @Column({ length: 16, default: 'PENDING' })
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}