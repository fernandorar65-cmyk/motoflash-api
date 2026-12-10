import { estimateTrip, haversineKm, round } from './geo';

describe('geo', () => {
  it('calcula distancia entre dos puntos de Bogotá', () => {
    const km = haversineKm(
      { lat: 4.6761, lng: -74.0483 },
      { lat: 4.6686, lng: -74.0546 },
    );

    expect(km).toBeGreaterThan(0.8);
    expect(km).toBeLessThan(2);
  });

  it('estima tarifa mínima para trayectos cortos', () => {
    const quote = estimateTrip(
      { lat: 4.6761, lng: -74.0483 },
      { lat: 4.6762, lng: -74.0484 },
    );

    expect(quote.estimatedFare).toBe(4000);
    expect(quote.currency).toBe('COP');
  });

  it('redondea a dos decimales', () => {
    expect(round(1.239, 2)).toBe(1.24);
  });
});
