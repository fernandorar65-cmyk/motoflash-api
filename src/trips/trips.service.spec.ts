import { Test } from '@nestjs/testing';
import { UserRole } from '../common/enums/user-role.enum';
import { TripStatus } from '../common/enums/trip-status.enum';
import { PlacesModule } from '../places/places.module';
import { QuotesModule } from '../quotes/quotes.module';
import { QuotesService } from '../quotes/quotes.service';
import { StoreModule } from '../store/store.module';
import { DEMO_DRIVER_ID, DEMO_PASSENGER_ID } from '../store/memory.store';
import { UsersModule } from '../users/users.module';
import { TripsService } from './trips.service';

const passenger = {
  id: DEMO_PASSENGER_ID,
  role: UserRole.PASSENGER,
  name: 'Alejandro Morales',
};

const driver = {
  id: DEMO_DRIVER_ID,
  role: UserRole.DRIVER,
  name: 'Carlos Gómez',
};

describe('TripsService', () => {
  let trips: TripsService;
  let quotes: QuotesService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [StoreModule, UsersModule, PlacesModule, QuotesModule],
      providers: [TripsService],
    }).compile();

    trips = moduleRef.get(TripsService);
    quotes = moduleRef.get(QuotesService);
  });

  it('crea, acepta, llega, inicia y completa un viaje', () => {
    const quote = quotes.create(passenger, {
      origin: { latitude: -12.1217, longitude: -77.0306, placeId: 'plc_kennedy' },
      destination: { latitude: -12.0858, longitude: -76.9772, placeId: 'plc_jockey' },
      service: 'STANDARD',
    });

    const created = trips.create(passenger, {
      quoteId: quote.quoteId,
      offeredFarePen: quote.farePen,
      paymentMethod: 'CASH',
    });
    expect(created.status).toBe(TripStatus.SEARCHING_DRIVER);

    const accepted = trips.accept(created.id, driver);
    expect(accepted.status).toBe(TripStatus.DRIVER_ON_THE_WAY);

    expect(trips.arrive(created.id, driver).status).toBe(TripStatus.DRIVER_ARRIVED);
    expect(trips.start(created.id, driver).status).toBe(TripStatus.IN_PROGRESS);
    expect(trips.complete(created.id, driver).status).toBe(TripStatus.COMPLETED);
  });
});
