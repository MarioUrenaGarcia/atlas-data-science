import { scaleLinear } from 'd3-scale';
import { describe, expect, it } from 'vitest';
import { fittedTicks } from '../../../src/visualizations/core/svg/axisTicks.ts';
import { textWidth, wrapText } from '../../../src/visualizations/core/svg/measureText.ts';

const format = (value: number) => String(value);

describe('fittedTicks', () => {
  it('keeps the requested ticks when the axis is wide', () => {
    const scale = scaleLinear([0, 10], [0, 800]);
    expect(fittedTicks(scale, 'bottom', format, 6)).toEqual(scale.ticks(6));
  });

  it('asks for fewer ticks when long labels would touch on a narrow axis', () => {
    const scale = scaleLinear([8000, 22000], [0, 300]);
    const values = fittedTicks(scale, 'bottom', format, 15);
    expect(values.length).toBeLessThan(scale.ticks(15).length);
    for (let i = 1; i < values.length; i += 1) {
      const a = values[i - 1] ?? 0;
      const b = values[i] ?? 0;
      const room = scale(b) - scale(a);
      expect(room).toBeGreaterThanOrEqual(
        (textWidth(format(a), 11) + textWidth(format(b), 11)) / 2,
      );
    }
  });

  it('thins explicit tick values but keeps the first one', () => {
    const scale = scaleLinear([1, 35], [0, 200]);
    const explicit = Array.from({ length: 35 }, (_, index) => index + 1);
    const values = fittedTicks(scale, 'bottom', (v) => `${v}/${v + 1}`, 6, explicit);
    expect(values[0]).toBe(1);
    expect(values.length).toBeLessThan(explicit.length);
  });

  it('spaces left-axis ticks by the row height', () => {
    const scale = scaleLinear([0, 1], [100, 0]);
    const values = fittedTicks(scale, 'left', format, 20);
    for (let i = 1; i < values.length; i += 1) {
      expect(Math.abs(scale(values[i] ?? 0) - scale(values[i - 1] ?? 0))).toBeGreaterThanOrEqual(
        15,
      );
    }
  });
});

describe('wrapText', () => {
  it('leaves short text on one line', () => {
    expect(wrapText('tiempo (min)', 300, 12)).toEqual({
      lines: ['tiempo (min)'],
      truncated: false,
    });
  });

  it('breaks long titles between words and marks truncation', () => {
    const long =
      'Ingreso mensual (pesos) de cada unidad, con marcas grises para las unidades fuera de la muestra';
    const { lines, truncated } = wrapText(long, 160, 12);
    expect(lines.length).toBe(2);
    expect(truncated).toBe(true);
    expect(lines[1]?.endsWith('...')).toBe(true);
    for (const line of lines) expect(textWidth(line, 12)).toBeLessThanOrEqual(160);
  });
});
