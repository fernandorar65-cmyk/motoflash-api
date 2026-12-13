import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('trip_messages')
export class TripMessageEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ name: 'trip_id', length: 64 })
  tripId: string;

  @Column({ name: 'sender_id', length: 64 })
  senderId: string;

  @Column({ type: 'text' })
  text: string;

  @Column({ name: 'read_by', type: 'json', default: () => "'[]'" })
  readBy: string[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}