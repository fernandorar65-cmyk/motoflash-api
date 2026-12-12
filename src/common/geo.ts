export type GeoPoint = {
  latitude: number;
  longitude: number;
};

const EARTH_RADIUS_KM = 6371;
const AVG_MOTO_SPEED_KMH = 28;
const BASE_FARE_PEN = 6;
const PER_KM_FARE_PEN = 1.8;
const MIN_FARE_PEN = 8;

function toRad(value: number): number {
  return (value * Math.PI) / 180;
}

export function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function haversineKm(from: GeoPoint, to: GeoPoint): number {
  const dLat = toRad(to.latitude - from.latitude);
  const dLng = toRad(to.longitude - from.longitude);
  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export function estimateQuote(origin: GeoPoint, destination: GeoPoint) {
  const distanceKm = round(haversineKm(origin, destination), 2);
  const durationMinutes = Math.max(
    4,
    Math.round((distanceKm / AVG_MOTO_SPEED_KMH) * 60),
  );
  const farePen = round(
    Math.max(MIN_FARE_PEN, BASE_FARE_PEN + distanceKm * PER_KM_FARE_PEN),
    2,
  );
  return { distanceKm, durationMinutes, farePen };
}
