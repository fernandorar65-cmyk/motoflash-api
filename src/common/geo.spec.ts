import { estimateQuote, haversineKm, round } from './geo';

describe('geo', () => {
  it('calcula distancia Parque Kennedy → Jockey Plaza', () => {
    const km = haversineKm(
      { latitude: -12.1217, longitude: -77.0306 },
      { latitude: -12.0858, longitude: -76.9772 },
    );

    expect(km).toBeGreaterThan(5);
    expect(km).toBeLessThan(9);
  });

  it('estima tarifa mínima en PEN para trayectos cortos', () => {
    const quote = estimateQuote(
      { latitude: -12.1217, longitude: -77.0306 },
      { latitude: -12.1218, longitude: -77.0307 },
    );

    expect(quote.farePen).toBe(8);
  });

  it('redondea a dos decimales', () => {
    expect(round(1.239, 2)).toBe(1.24);
  });
});
