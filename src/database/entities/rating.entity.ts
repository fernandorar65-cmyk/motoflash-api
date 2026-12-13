import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('trip_ratings')
export class RatingEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ name: 'trip_id', length: 64 })
  tripId: string;

  @Column({ name: 'from_user_id', length: 64 })
  fromUserId: string;

  @Column({ name: 'to_user_id', length: 64 })
  toUserId: string;

  @Column({ type: 'tinyint' })
  stars: number;

  @Column({ type: 'json', default: () => "'[]'" })
  tags: string[];

  @Column({ type: 'text', nullable: true })
  comment?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}