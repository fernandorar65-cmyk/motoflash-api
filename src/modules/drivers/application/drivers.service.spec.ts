import { InMemoryDriversRepository } from '../infrastructure/in-memory-drivers.repository';
import { DriversRepository } from '../domain/drivers.repository';
import { DriverAvailability } from '../domain/driver-availability';
import { DriversService } from './drivers.service';

describe('DriversService', () => {
  const repository: DriversRepository = new InMemoryDriversRepository();
  const service = new DriversService(repository);

  it('lista disponibles cerca de Miraflores, del más cercano al más lejano', () => {
    const drivers = service.listNearby({ lat: -12.1196, lng: -77.0336 });

    expect(drivers).toHaveLength(8);
    expect(drivers[0].name).toBe('Marco Rivas');
    expect(drivers[0].id.startsWith('drv_')).toBe(true);
    expect(drivers[0].distanceKm).toBeGreaterThan(0.3);
    expect(drivers[0].distanceKm).toBeLessThan(0.5);
    expect(drivers.map((driver) => driver.distanceKm)).toEqual(
      [...drivers.map((driver) => driver.distanceKm)].sort((a, b) => a - b),
    );
    expect(
      drivers.every(
        (driver) => driver.availability === DriverAvailability.AVAILABLE,
      ),
    ).toBe(true);
    expect(drivers.some((driver) => driver.name === 'Renzo Castro')).toBe(
      false,
    );
    expect(drivers.some((driver) => driver.name === 'Elena Quispe')).toBe(
      false,
    );
  });

  it('no devuelve pilotos de Lima si el origen está en Bogotá', () => {
    const drivers = service.listNearby({ lat: 4.6761, lng: -74.0483 });
    expect(drivers).toHaveLength(0);
  });
});
