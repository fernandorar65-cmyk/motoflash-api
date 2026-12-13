import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('places')
export class PlaceEntity {
  @PrimaryColumn({ length: 64 })
  id: string;

  @Column({ length: 160 })
  name: string;

  @Column({ length: 255 })
  address: string;

  @Column({ length: 40 })
  category: string;

  @Column({ length: 80 })
  district: string;

  @Column({ type: 'decimal', precision: 10, scale: 7 })
  latitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7 })
  longitude: number;
}