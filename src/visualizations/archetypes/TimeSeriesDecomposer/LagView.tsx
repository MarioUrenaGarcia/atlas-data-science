import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { monthlyRain, range, toPoints } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const YEARS = 2;
const ROWS_PER_SECOND = 1.2;
const LAG_COLORS = [DATA_COLORS.secondary, DATA_COLORS.tertiary, DATA_COLORS.quaternary];

/** Polynomial 1 - c1 B - c2 B^2 - ... written in LaTeX. */
function polynomialTex(c: readonly number[], g: (v: number) => string): string {
  return (
    '1' +
    c
      .map((value, i) => {
        if (value === 0) return '';
        const power = i === 0 ? 'B' : `B^{${i + 1}}`;
        return ` ${value > 0 ? '-' : '+'} ${g(Math.abs(value))}${power}`;
      })
      .join('')
  );
}

/**
 * A table of the series and its lagged copies: the highlighted row walks down
 * the table and the chart marks the values that form that row, so the lag
 * operator reads as "the value k periods back".
 */
export function LagView({
  title,
  data,
  lag,
  polynomial,
  seed: seed0,
}: {
  title: string;
  data?: readonly number[];
  lag: number;
  polynomial?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'k',
      label: 'Rezago adicional',
      min: 1,
      max: 12,
      step: 1,
      default: lag,
      symbol: 'k',
    },
  ];
  const parameters = useParameters(definitions);
  const k = Number(parameters.values.k);
  const seed = useSeed(seed0);
  const series = useMemo(
    () => (data ? [...data] : monthlyRain(YEARS, seed.seed).map((v) => Math.round(v))),
    [data, seed.seed],
  );
  const n = series.length;
  const lags = [...new Set([1, 2, k])].sort((a, b) => a - b);
  const { index, playback } = useStepTimeline({
    count: n,
    rate: ROWS_PER_SECOND,
    resetKey: `${seed.seed}|${k}|${n}`,
  });
  const row = index - 1;
  const g = (v: number) => formatNumber(v, 1);
  const lagged = (t: number, h: number) => (t - h >= 0 ? series[t - h] : undefined);
  const applied = (t: number) => {
    if (!polynomial) return undefined;
    let value = series[t] ?? 0;
    for (let i = 0; i < polynomial.length; i += 1) {
      const past = lagged(t, i + 1);
      if (past === undefined) return undefined;
      value -= (polynomial[i] ?? 0) * past;
    }
    return value;
  };
  const complete = series.filter((_, t) => t - k >= 0).length;
  let tex = `B^k y_t = y_{t-k}`;
  if (row >= 0) {
    const parts = lags.map((h) => {
      const v = lagged(row, h);
      return `B^{${h}} y_{${row + 1}} = ${v === undefined ? '\\text{no existe}' : g(v)}`;
    });
    tex = parts.join(',\\quad ');
    const result = applied(row);
    if (polynomial) {
      const terms = polynomial
        .map((c, i) => {
          const v = lagged(row, i + 1);
          return `${c >= 0 ? '-' : '+'} ${g(Math.abs(c))} \\times ${v === undefined ? '\\square' : g(v)}`;
        })
        .join(' ');
      tex = `(${polynomialTex(polynomial, g)})\\,y_{${row + 1}} = ${g(series[row] ?? 0)} ${terms}${result === undefined ? '' : ` = ${g(result)}`}`;
    }
  }
  const description =
    `Serie de ${n} valores con sus rezagos ${lags.join(', ')}. ` +
    (row >= 0 ? `Fila resaltada: t = ${row + 1}. ` : '') +
    `${complete} filas tienen el rezago ${k} completo.`;
  const unit = data ? 'valor' : 'lluvia (mm)';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={data ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Fila resaltada', value: row >= 0 ? `t = ${row + 1}` : 'ninguna' },
        { label: `Filas con el rezago ${k} completo`, value: `${complete} de ${n}` },
        ...(polynomial && row >= 0
          ? [
              {
                label: 'Polinomio aplicado en la fila',
                value: applied(row) === undefined ? 'faltan rezagos' : g(applied(row) ?? 0),
                color: DATA_COLORS.highlight,
              },
            ]
          : []),
      ]}
      legend={[
        { label: 'Valor en t', color: DATA_COLORS.primary, shape: 'circle' },
        ...lags.map((h, i) => ({
          label: `rezago ${h}`,
          color: LAG_COLORS[i] ?? DATA_COLORS.neutral,
          shape: 'ring' as const,
        })),
      ]}
      description={description}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          { points: toPoints(series), color: DATA_COLORS.primary, width: 1.2 },
          { points: toPoints(series), color: DATA_COLORS.primary, dots: true },
        ]}
        xDomain={[0.5, n + 0.5]}
        yDomain={range(series)}
        xLabel={data ? 'periodo t' : 'mes t'}
        yLabel={unit}
        aspect={0.32}
      >
        {({ x, y }) =>
          row >= 0 ? (
            <g>
              <circle
                cx={x(row + 1)}
                cy={y(series[row] ?? 0)}
                r={7}
                fill={DATA_COLORS.highlight}
                opacity={0.6}
              />
              {lags.map((h, i) => {
                const v = lagged(row, h);
                return v === undefined ? null : (
                  <circle
                    key={h}
                    cx={x(row + 1 - h)}
                    cy={y(v)}
                    r={7}
                    fill="none"
                    stroke={LAG_COLORS[i]}
                    strokeWidth={2.5}
                  />
                );
              })}
            </g>
          ) : null
        }
      </SeriesChart>
      <div className={styles.tableScroll} role="region" aria-label="Tabla de rezagos" tabIndex={0}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">t</th>
              <th scope="col">
                y<sub>t</sub>
              </th>
              {lags.map((h) => (
                <th key={h} scope="col">
                  y<sub>t-{h}</sub>
                </th>
              ))}
              {polynomial && (
                <th scope="col">
                  φ(B) y<sub>t</sub>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {series.map((v, t) => (
              <tr key={t} className={t === row ? styles.activeRow : undefined}>
                <td>{t + 1}</td>
                <td>{g(v)}</td>
                {lags.map((h) => {
                  const value = lagged(t, h);
                  return (
                    <td key={h} className={value === undefined ? styles.empty : undefined}>
                      {value === undefined ? 'sin dato' : g(value)}
                    </td>
                  );
                })}
                {polynomial && (
                  <td className={applied(t) === undefined ? styles.empty : undefined}>
                    {applied(t) === undefined ? 'sin dato' : g(applied(t) ?? 0)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </VizFrame>
  );
}
