import {dateLabel, timeLabel} from '../format';

describe('Écran de session — libellés d\u2019horloge', () => {
  test('heure H:MM sans zéro sur l\u2019heure', () => {
    expect(timeLabel(new Date(2026, 11, 1, 9, 7))).toBe('9:07');
    expect(timeLabel(new Date(2026, 11, 1, 21, 5))).toBe('21:05');
  });

  test('date longue capitalisée en français', () => {
    const label = dateLabel(new Date(2026, 10, 26, 10, 0));
    expect(label).toMatch(/^[A-ZÀ-Ÿ]/);
    expect(label).toBe('Jeudi 26 novembre');
  });
});
