import { Location } from '../models/location';

const EARTH_RADIUS_KM = 6371;
const AVG_MOTO_SPEED_KMH = 32;
const BASE_FARE = 2500;
const PER_KM_FARE = 1600;
const MIN_FARE = 4000;

function toRad(value: number): number {
  return (value * Math.PI) / 180;
}

export function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function haversineKm(from: Location, to: Location): number {
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export function estimateTrip(origin: Location, destination: Location) {
  const distanceKm = round(haversineKm(origin, destination), 2);
  const durationMin = Math.max(4, Math.round((distanceKm / AVG_MOTO_SPEED_KMH) * 60));
  const estimatedFare = Math.max(
    MIN_FARE,
    Math.round(BASE_FARE + distanceKm * PER_KM_FARE),
  );

  return {
    distanceKm,
    durationMin,
    estimatedFare,
    currency: 'COP',
  };
}
