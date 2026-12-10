export const ORIGIN_EXAMPLE = {
  lat: 4.6761,
  lng: -74.0483,
  address: 'Parque de la 93, Bogotá',
};

export const DESTINATION_EXAMPLE = {
  lat: 4.6686,
  lng: -74.0546,
  address: 'Zona T, Bogotá',
};

export const REQUEST_RIDE_EXAMPLE = {
  passengerId: 'user-passenger-ana',
  origin: ORIGIN_EXAMPLE,
  destination: DESTINATION_EXAMPLE,
};

export const QUOTE_RIDE_EXAMPLE = {
  origin: ORIGIN_EXAMPLE,
  destination: DESTINATION_EXAMPLE,
};

export const CREATE_PASSENGER_EXAMPLE = {
  name: 'Laura Díaz',
  phone: '+57 301 555 6677',
  role: 'PASSENGER',
  currentLocation: ORIGIN_EXAMPLE,
};

export const CREATE_RIDER_EXAMPLE = {
  name: 'Miguel Torres',
  phone: '+57 312 888 9900',
  role: 'RIDER',
  currentLocation: {
    lat: 4.6789,
    lng: -74.0498,
    address: 'Calle 94 # 13, Bogotá',
  },
};

export const CREATE_MOTORCYCLE_EXAMPLE = {
  riderId: 'user-rider-carlos',
  plate: 'XYZ98A',
  brand: 'Honda',
  model: 'CB 190',
  color: 'Roja',
  year: 2022,
};
