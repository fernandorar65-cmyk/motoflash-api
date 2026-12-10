import { Coordinate } from '../../../common/domain/geo-point';
import { destinationPoint } from '../../../common/utils/geo';
import { DriverAvailability } from '../domain/driver-availability';
import { Driver, DriverMotorcycle } from '../domain/driver';

const ANCHOR: Coordinate = { lat: -12.1196, lng: -77.0336 };

type DriverSeed = {
  id: string;
  name: string;
  plate: string;
  rating: number;
  completedTrips: number;
  distanceKm: number;
  bearing: number;
  availability: DriverAvailability;
  motorcycle: DriverMotorcycle;
};

const SEEDS: readonly DriverSeed[] = [
  {
    id: 'drv_4c8a1e20',
    name: 'Marco Rivas',
    plate: '4872-LA',
    rating: 4.98,
    completedTrips: 2410,
    distanceKm: 0.4,
    bearing: 20,
    availability: DriverAvailability.AVAILABLE,
    motorcycle: {
      model: 'Honda CB 190R',
      color: 'Negro',
      engineCc: 190,
      highlight: 'Ágil en el tráfico',
    },
  },
  {
    id: 'drv_91b7d3aa',
    name: 'Lucía Torres',
    plate: '6518-MK',
    rating: 4.96,
    completedTrips: 1884,
    distanceKm: 0.6,
    bearing: 50,
    availability: DriverAvailability.AVAILABLE,
    motorcycle: {
      model: 'Yamaha FZ 3.0',
      color: 'Azul',
      engineCc: 150,
      highlight: 'Casco de repuesto',
    },
  },
  {
    id: 'drv_0e6f52c4',
    name: 'Diego Salazar',
    plate: '2937-NB',
    rating: 4.91,
    completedTrips: 960,
    distanceKm: 0.8,
    bearing: 80,
    availability: DriverAvailability.AVAILABLE,
    motorcycle: {
      model: 'Bajaj Pulsar NS 160',
      color: 'Gris',
      engineCc: 160,
      highlight: 'Ruta corta',
    },
  },
  {
    id: 'drv_77a1c9b8',
    name: 'Ana Paredes',
    plate: '7621-PA',
    rating: 4.97,
    completedTrips: 2106,
    distanceKm: 1.1,
    bearing: 120,
    availability: DriverAvailability.AVAILABLE,
    motorcycle: {
      model: 'Suzuki Gixxer 150',
      color: 'Negro',
      engineCc: 150,
      highlight: 'Puntual',
    },
  },
  {
    id: 'drv_b3d40f16',
    name: 'Luis Ramos',
    plate: '1094-HL',
    rating: 4.88,
    completedTrips: 740,
    distanceKm: 1.3,
    bearing: 160,
    availability: DriverAvailability.AVAILABLE,
    motorcycle: {
      model: 'Honda XR 150L',
      color: 'Rojo',
      engineCc: 150,
      highlight: 'Cómoda',
    },
  },
  {
    id: 'drv_58e2a7c9',
    name: 'Carla Flores',
    plate: '5349-RC',
    rating: 4.95,
    completedTrips: 1540,
    distanceKm: 1.5,
    bearing: 200,
    availability: DriverAvailability.AVAILABLE,
    motorcycle: {
      model: 'Yamaha R3',
      color: 'Azul',
      engineCc: 321,
      highlight: 'Viaje largo',
    },
  },
  {
    id: 'drv_c1f69d33',
    name: 'Jorge Vega',
    plate: '8673-TD',
    rating: 4.93,
    completedTrips: 1212,
    distanceKm: 1.8,
    bearing: 240,
    availability: DriverAvailability.AVAILABLE,
    motorcycle: {
      model: 'TVS Apache RTR 160',
      color: 'Gris',
      engineCc: 160,
      highlight: 'Económica',
    },
  },
  {
    id: 'drv_2a8b4e70',
    name: 'Pablo León',
    plate: '3765-BF',
    rating: 4.89,
    completedTrips: 880,
    distanceKm: 2,
    bearing: 280,
    availability: DriverAvailability.AVAILABLE,
    motorcycle: {
      model: 'Hero Hunk 160R',
      color: 'Negro',
      engineCc: 160,
      highlight: 'Estable',
    },
  },
  {
    id: 'drv_6d0c9f51',
    name: 'Renzo Castro',
    plate: '9416-LN',
    rating: 4.94,
    completedTrips: 1320,
    distanceKm: 2.2,
    bearing: 320,
    availability: DriverAvailability.BUSY,
    motorcycle: {
      model: 'KTM Duke 200',
      color: 'Naranja',
      engineCc: 200,
      highlight: 'En otro viaje',
    },
  },
  {
    id: 'drv_e4a17b82',
    name: 'Elena Quispe',
    plate: '2158-MP',
    rating: 4.92,
    completedTrips: 990,
    distanceKm: 2.5,
    bearing: 10,
    availability: DriverAvailability.OFFLINE,
    motorcycle: {
      model: 'Honda CB 160F',
      color: 'Blanco',
      engineCc: 160,
      highlight: 'Fuera de turno',
    },
  },
];

export const DRIVER_SEED: readonly Driver[] = SEEDS.map((seed) => ({
  id: seed.id,
  name: seed.name,
  plate: seed.plate,
  rating: seed.rating,
  completedTrips: seed.completedTrips,
  availability: seed.availability,
  position: destinationPoint(ANCHOR, seed.distanceKm, seed.bearing),
  motorcycle: seed.motorcycle,
}));
