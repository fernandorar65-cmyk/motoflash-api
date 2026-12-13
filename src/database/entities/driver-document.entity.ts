import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('driver_documents')
export class DriverDocumentEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ name: 'driver_id', length: 64 })
  driverId: string;

  @Column({ length: 40 })
  type: string;

  @Column({ name: 'file_name', length: 255 })
  fileName: string;

  @Column({ length: 16 })
  status: 'valid' | 'expiring' | 'expired' | 'pending';

  @Column({ name: 'expires_at', type: 'datetime', nullable: true })
  expiresAt?: Date;
}