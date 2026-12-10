import { Coordinate } from '../domain/geo-point';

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

export function haversineKm(from: Coordinate, to: Coordinate): number {
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export function destinationPoint(
  origin: Coordinate,
  distanceKm: number,
  bearingDeg: number,
): Coordinate {
  const angular = distanceKm / EARTH_RADIUS_KM;
  const bearing = toRad(bearingDeg);
  const lat1 = toRad(origin.lat);
  const lng1 = toRad(origin.lng);
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) +
      Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing),
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    );

  return {
    lat: (lat2 * 180) / Math.PI,
    lng: (lng2 * 180) / Math.PI,
  };
}

export function estimateTrip(origin: Coordinate, destination: Coordinate) {
  const distanceKm = round(haversineKm(origin, destination), 2);
  const durationMin = Math.max(
    4,
    Math.round((distanceKm / AVG_MOTO_SPEED_KMH) * 60),
  );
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
