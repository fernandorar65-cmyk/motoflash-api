import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hashPassword } from '../common/crypto/password';
import { DriverStatus } from '../common/enums/driver-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import {
  DEMO_ADMIN_ID,
  DEMO_DRIVER_ID,
  DEMO_PASSENGER_ID,
  DEMO_PASSWORD,
} from '../store/demo.constants';
import { DriverDocumentEntity } from './entities/driver-document.entity';
import { PlaceEntity } from './entities/place.entity';
import {
  EmergencyContactEntity,
  FavoriteEntity,
  PaymentMethodEntity,
  UserRecentPlaceEntity,
} from './entities/user-extra.entity';
import { AppSettingsEntity } from './entities/user-extra.entity';
import { UserEntity } from './entities/user.entity';
import { prefixedId } from '../common/ids';

@Injectable()
export class DatabaseSeedService implements OnModuleInit {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(PlaceEntity) private readonly places: Repository<PlaceEntity>,
    @InjectRepository(AppSettingsEntity)
    private readonly settings: Repository<AppSettingsEntity>,
    @InjectRepository(UserRecentPlaceEntity)
    private readonly recent: Repository<UserRecentPlaceEntity>,
    @InjectRepository(DriverDocumentEntity)
    private readonly documents: Repository<DriverDocumentEntity>,
    @InjectRepository(PaymentMethodEntity)
    private readonly payments: Repository<PaymentMethodEntity>,
    @InjectRepository(FavoriteEntity) private readonly favorites: Repository<FavoriteEntity>,
    @InjectRepository(EmergencyContactEntity)
    private readonly emergencies: Repository<EmergencyContactEntity>,
  ) {}

  async onModuleInit() {
    const count = await this.users.count();
    if (count > 0) return;

    const passwordHash = hashPassword(DEMO_PASSWORD);
    const now = new Date();

    await this.settings.save({
      id: 'default',
      commissionPercent: 15,
      city: 'Lima',
      currency: 'PEN',
    });

    await this.users.save([
      {
        id: DEMO_PASSENGER_ID,
        name: 'Alejandro Morales',
        identifier: '+51987654321',
        phone: '+51987654321',
        passwordHash,
        role: UserRole.PASSENGER,
        district: 'Miraflores',
        rating: 4.9,
        tripsCount: 12,
        location: {
          latitude: -12.1217,
          longitude: -77.0306,
          address: 'Parque Kennedy, Miraflores',
        },
        createdAt: now,
      },
      {
        id: DEMO_DRIVER_ID,
        name: 'Carlos Gómez',
        identifier: '+51911112222',
        phone: '+51911112222',
        passwordHash,
        role: UserRole.DRIVER,
        district: 'Miraflores',
        rating: 4.8,
        tripsCount: 86,
        acceptanceRate: 0.92,
        driverStatus: DriverStatus.AVAILABLE,
        location: {
          latitude: -12.1214,
          longitude: -77.0298,
          address: 'Av. Larco, Miraflores',
        },
        heading: 42,
        vehicle: {
          plate: 'ABC-123',
          model: 'Honda CB 190',
          color: 'Roja',
          cc: 190,
        },
        createdAt: now,
      },
      {
        id: DEMO_ADMIN_ID,
        name: 'Admin MotoFlash',
        identifier: 'admin@motoflash.pe',
        email: 'admin@motoflash.pe',
        passwordHash,
        role: UserRole.ADMIN,
        rating: 5,
        tripsCount: 0,
        createdAt: now,
      },
    ]);

    const placeRows: PlaceEntity[] = [
      {
        id: 'plc_kennedy',
        name: 'Parque Kennedy',
        address: 'Av. Larco cdra. 10, Miraflores',
        category: 'leisure',
        district: 'Miraflores',
        latitude: -12.1217,
        longitude: -77.0306,
      },
      {
        id: 'plc_jockey',
        name: 'Jockey Plaza',
        address: 'Av. Javier Prado Este 4200, Surco',
        category: 'shopping',
        district: 'Santiago de Surco',
        latitude: -12.0858,
        longitude: -76.9772,
      },
      {
        id: 'plc_larcomar',
        name: 'Larcomar',
        address: 'Malecón de la Reserva 610, Miraflores',
        category: 'leisure',
        district: 'Miraflores',
        latitude: -12.1318,
        longitude: -77.0305,
      },
      {
        id: 'plc_armas',
        name: 'Plaza de Armas',
        address: 'Jr. Carabaya, Cercado de Lima',
        category: 'landmark',
        district: 'Cercado de Lima',
        latitude: -12.0464,
        longitude: -77.0428,
      },
    ];
    await this.places.save(placeRows);

    await this.recent.save([
      { userId: DEMO_PASSENGER_ID, placeId: 'plc_kennedy', sortOrder: 0 },
      { userId: DEMO_PASSENGER_ID, placeId: 'plc_jockey', sortOrder: 1 },
    ]);

    await this.documents.save([
      {
        id: 'doc_license',
        driverId: DEMO_DRIVER_ID,
        type: 'license',
        fileName: 'licencia-carlos.pdf',
        status: 'valid',
        expiresAt: new Date('2027-06-01'),
      },
      {
        id: 'doc_soat',
        driverId: DEMO_DRIVER_ID,
        type: 'soat',
        fileName: 'soat-carlos.pdf',
        status: 'expiring',
        expiresAt: new Date('2026-12-20'),
      },
    ]);

    await this.payments.save([
      { id: 'pay_cash', userId: DEMO_PASSENGER_ID, type: 'CASH', label: 'Efectivo' },
      { id: 'pay_yape', userId: DEMO_PASSENGER_ID, type: 'YAPE', label: 'Yape' },
    ]);

    await this.favorites.save({
      id: 'fav_home',
      userId: DEMO_PASSENGER_ID,
      label: 'Casa',
      kind: 'home',
      latitude: -12.1217,
      longitude: -77.0306,
      address: 'Parque Kennedy, Miraflores',
    });

    await this.emergencies.save({
      id: prefixedId('emg'),
      userId: DEMO_PASSENGER_ID,
      name: 'María Morales',
      phone: '+51955556666',
    });
  }
}