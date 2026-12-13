import { Test } from '@nestjs/testing';
import { DriverStatus } from '../common/enums/driver-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { TripStatus } from '../common/enums/trip-status.enum';
import { QuotesService } from '../quotes/quotes.service';
import { AppStoreService } from '../store/app-store.service';
import { DEMO_DRIVER_ID, DEMO_PASSENGER_ID } from '../store/demo.constants';
import { TripRecord } from '../store/types';
import { UsersService } from '../users/users.service';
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
  const store = {
    listTrips: jest.fn().mockResolvedValue([]),
    saveTrip: jest.fn(async (trip: TripRecord) => trip),
    getTrip: jest.fn(),
    getQuote: jest.fn(),
    getSettings: jest.fn().mockResolvedValue({ commissionPercent: 15, city: 'Lima', currency: 'PEN' }),
    addLedgerEntry: jest.fn(),
    saveUser: jest.fn(),
    saveOffer: jest.fn(),
    listOffers: jest.fn().mockResolvedValue([]),
    listMessages: jest.fn().mockResolvedValue([]),
    saveMessage: jest.fn(),
    listRatingsByTrip: jest.fn().mockResolvedValue([]),
    saveRating: jest.fn(),
    listRatingsToUser: jest.fn().mockResolvedValue([]),
    saveNotification: jest.fn(),
  };
  const quotes = {
    requireValid: jest.fn(),
  };
  const users = {
    requireUser: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        TripsService,
        { provide: AppStoreService, useValue: store },
        { provide: QuotesService, useValue: quotes },
        { provide: UsersService, useValue: users },
      ],
    }).compile();

    trips = moduleRef.get(TripsService);
  });

  it('crea, acepta, llega, inicia y completa un viaje', async () => {
    const quote = {
      id: 'quo_test',
      passengerId: DEMO_PASSENGER_ID,
      farePen: 18.5,
      origin: { latitude: -12.12, longitude: -77.03 },
      destination: { latitude: -12.08, longitude: -76.97 },
    };
    quotes.requireValid.mockResolvedValue(quote);

    let saved: TripRecord | undefined;
    store.saveTrip.mockImplementation(async (trip: TripRecord) => {
      saved = trip;
      store.getTrip.mockResolvedValue(trip);
      store.listTrips.mockResolvedValue([trip]);
      return trip;
    });

    users.requireUser.mockImplementation(async (id: string) => ({
      id,
      role: id === DEMO_DRIVER_ID ? UserRole.DRIVER : UserRole.PASSENGER,
      driverStatus: DriverStatus.AVAILABLE,
      tripsCount: 0,
    }));

    const created = await trips.create(passenger, {
      quoteId: quote.id,
      offeredFarePen: quote.farePen,
      paymentMethod: 'CASH',
    });
    expect(created.status).toBe(TripStatus.SEARCHING_DRIVER);

    const accepted = await trips.accept(created.id, driver);
    expect(accepted.status).toBe(TripStatus.DRIVER_ON_THE_WAY);
    expect(saved?.driverId).toBe(DEMO_DRIVER_ID);

    expect((await trips.arrive(created.id, driver)).status).toBe(TripStatus.DRIVER_ARRIVED);
    expect((await trips.start(created.id, driver)).status).toBe(TripStatus.IN_PROGRESS);
    expect((await trips.complete(created.id, driver)).status).toBe(TripStatus.COMPLETED);
  });
});