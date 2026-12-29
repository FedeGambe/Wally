import { expect, test } from 'vitest';
import { kpiColorRGB, neroPerTesto } from './kpiColorScale';

const luminanza = (rgb: number[]) => {
  const [r, g, b] = rgb.map(c => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test('ogni punto della scala, come testo nel tema chiaro, sta sopra 4,5:1 sul bianco', () => {
  for (let v = 0; v <= 100; v++) {
    const rgb = kpiColorRGB(v, { min: 0, median: 50, max: 100 });
    const scuro = rgb.map(c => c * (1 - neroPerTesto(rgb) / 100));
    expect(1.05 / (luminanza(scuro) + 0.05)).toBeGreaterThan(4.5);
  }
});

test('il rosso, già leggibile, non viene scurito', () => {
  expect(neroPerTesto([187, 27, 27])).toBe(0);
});
