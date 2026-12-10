export type Coordinate = {
  lat: number;
  lng: number;
};

export type GeoPoint = Coordinate & {
  address: string;
};
