import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { ols, regressionWithArErrors } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ForecastViz.module.css';

const DAYS = 90;
const AHEAD = 10;
const CHUNKS = 9;

export type ExogenousKind = 'arimax' | 'regresion-arima';

interface Scenario {
  temperature: number[];
  sales: number[];
}

/** Daily temperatures (°C) with a heat wave in the last days, and sales that depend on them. */
function scenario(kind: ExogenousKind, rho: number, seed: number): Scenario {
  const random = new Random(seed);
  let noise = 0;
  const temperature = Array.from({ length: DAYS + AHEAD }, (_, t) => {
    noise = 0.6 * noise + random.normal(0, 1.2);
    return (
      27 + 3 * Math.sin((2 * Math.PI * t) / 60) + noise + (t >= DAYS + 3 && t < DAYS + 8 ? 5 : 0)
    );
  });
  const sales: number[] = [];
  let eta = 0;
  temperature.forEach((x, t) => {
    if (kind === 'arimax') {
      const previous = sales[t - 1] ?? 100;
      sales.push(20 + 0.5 * previous + 3 * x + random.normal(0, 4));
    } else {
      eta = rho * eta + random.normal(0, 4);
      sales.push(50 + 2 * x + eta);
    }
  });
  return { temperature, sales };
}

/**
 * Sales that depend on the temperature. In the ARMAX mode the model uses the
 * previous day's sales and today's temperature; in the regression mode the
 * regression on temperature has autocorrelated errors. The last days carry a
 * heat wave that only a model with the temperature can anticipate.
 */
export function ExogenousView({
  title,
  kind,
  rho: rho0,
  include,
  known: known0,
  seed: seed0,
}: {
  title: string;
  kind: ExogenousKind;
  rho: number;
  include: boolean;
  known: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    ...(kind === 'arimax'
      ? [
          {
            type: 'toggle' as const,
            key: 'usar',
            label: 'Incluir la temperatura en el modelo',
            default: include,
          },
        ]
      : [
          {
            type: 'number' as const,
            key: 'rho',
            label: 'Autocorrelación de los errores',
            min: 0,
            max: 0.95,
            step: 0.05,
            default: rho0,
            symbol: 'ρ',
            digits: 2,
          },
        ]),
    {
      type: 'toggle',
      key: 'conocida',
      label: 'Temperatura futura conocida (si no, se usa su promedio)',
      default: known0,
    },
  ];
  const parameters = useParameters(definitions);
  const useX = kind === 'arimax' ? Boolean(parameters.values.usar) : true;
  const rho = kind === 'arimax' ? 0 : Number(parameters.values.rho);
  const known = Boolean(parameters.values.conocida);
  const seed = useSeed(seed0);
  const data = useMemo(() => scenario(kind, rho, seed.seed), [kind, rho, seed.seed]);
  const pastX = data.temperature.slice(0, DAYS);
  const pastY = data.sales.slice(0, DAYS);
  const meanX = pastX.reduce((a, b) => a + b, 0) / DAYS;
  const futureX = data.temperature.slice(DAYS).map((x) => (known ? x : meanX));
  const model = useMemo(() => {
    if (kind === 'arimax') {
      const rows = pastY
        .slice(1)
        .map((_, t) => (useX ? [1, pastY[t] ?? 0, pastX[t + 1] ?? 0] : [1, pastY[t] ?? 0]));
      const fit = ols(rows, pastY.slice(1));
      const c = fit?.coefficients ?? [0, 0, 0];
      const forecast: number[] = [];
      let last = pastY[DAYS - 1] ?? 0;
      futureX.forEach((x) => {
        last = (c[0] ?? 0) + (c[1] ?? 0) * last + (useX ? (c[2] ?? 0) * x : 0);
        forecast.push(last);
      });
      return { type: 'armax' as const, coefficients: c, forecast };
    }
    const fit = regressionWithArErrors(pastY, pastX);
    const forecastOls = futureX.map((x) => (fit?.ols.intercept ?? 0) + (fit?.ols.slope ?? 0) * x);
    const lastEta = fit?.eta[DAYS - 1] ?? 0;
    const forecast = futureX.map(
      (x, h) =>
        (fit?.arError.intercept ?? 0) +
        (fit?.arError.slope ?? 0) * x +
        (fit?.rho ?? 0) ** (h + 1) * lastEta,
    );
    return { type: 'regression' as const, regression: fit, forecast, forecastOls };
  }, [kind, pastX, pastY, futureX, useX]);
  const actual = data.sales.slice(DAYS);
  const rmse = (f: readonly number[]) =>
    Math.sqrt(f.reduce((a, v, h) => a + (v - (actual[h] ?? 0)) ** 2, 0) / AHEAD);
  const { index, playback } = useStepTimeline({
    count: CHUNKS + 1,
    labels: [
      ...Array.from(
        { length: CHUNKS + 1 },
        (_, k) => `Datos hasta el día ${Math.round((k * DAYS) / CHUNKS)}`,
      ),
      'Pronóstico de 10 días',
    ],
    rate: 2,
    resetKey: `${seed.seed}|${kind}|${rho}|${useX}|${known}`,
  });
  const upTo = Math.min(DAYS, Math.round((index * DAYS) / CHUNKS));
  const done = index > CHUNKS;
  const g = (v: number, d = 2) => formatNumber(v, d);
  let tex: string;
  let readouts: { label: string; value: string; color?: string }[];
  if (model.type === 'armax') {
    const c = model.coefficients;
    tex = useX
      ? `\\hat{y}_t = ${g(c[0] ?? 0)} + ${g(c[1] ?? 0)}\\,y_{t-1} + ${g(c[2] ?? 0)}\\,x_t,\\quad \\frac{\\hat{\\beta}}{1 - \\hat{\\phi}} = ${g((c[2] ?? 0) / (1 - (c[1] ?? 0)))}`
      : `\\hat{y}_t = ${g(c[0] ?? 0)} + ${g(c[1] ?? 0)}\\,y_{t-1}`;
    readouts = [
      { label: 'φ estimado', value: g(c[1] ?? 0) },
      ...(useX
        ? [
            { label: 'β estimado (por grado)', value: g(c[2] ?? 0), color: DATA_COLORS.secondary },
            {
              label: 'Efecto de largo plazo de un grado',
              value: g((c[2] ?? 0) / (1 - (c[1] ?? 0))),
            },
          ]
        : []),
      {
        label: 'Error cuadrático medio del pronóstico',
        value: done ? g(rmse(model.forecast)) : 'al terminar',
        color: DATA_COLORS.highlight,
      },
    ];
  } else {
    const r = model.regression;
    tex = `y_t = ${g(r?.arError.intercept ?? 0)} + ${g(r?.arError.slope ?? 0)}\\,x_t + \\eta_t,\\quad \\eta_t = ${g(r?.rho ?? 0)}\\,\\eta_{t-1} + \\varepsilon_t`;
    readouts = [
      {
        label: 'Pendiente por mínimos cuadrados',
        value: `${g(r?.ols.slope ?? 0)} (ee ${g(r?.ols.slopeSe ?? 0)})`,
        color: DATA_COLORS.tertiary,
      },
      {
        label: 'Pendiente con errores AR(1)',
        value: `${g(r?.arError.slope ?? 0)} (ee ${g(r?.arError.slopeSe ?? 0)})`,
        color: DATA_COLORS.secondary,
      },
      { label: 'ρ estimada', value: g(r?.rho ?? 0) },
      {
        label: 'Error del pronóstico: regresión sola',
        value: done ? g(rmse(model.forecastOls)) : 'al terminar',
      },
      {
        label: 'Error del pronóstico: con errores AR(1)',
        value: done ? g(rmse(model.forecast)) : 'al terminar',
        color: DATA_COLORS.highlight,
      },
    ];
  }
  const description =
    `Ventas diarias y temperatura, ${DAYS} días observados y ${AHEAD} por pronosticar con una ola de calor. ` +
    readouts.map((r) => `${r.label}: ${r.value}`).join('; ') +
    '.';
  const allY = [...data.sales, ...model.forecast];
  const lo = Math.min(...allY);
  const hi = Math.max(...allY);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={readouts}
      legend={[
        { label: 'Ventas observadas', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Ventas reales futuras', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Pronóstico del modelo', color: DATA_COLORS.highlight, shape: 'line' },
        ...(kind === 'regresion-arima'
          ? [
              {
                label: 'Pronóstico de la regresión sola',
                color: DATA_COLORS.tertiary,
                shape: 'dashed' as const,
              },
            ]
          : []),
        { label: 'Temperatura usada', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Pronósticos de los 10 días',
        columns: ['día', 'temperatura usada', 'pronóstico', 'real'],
        rows: model.forecast.map((f, h) => [
          DAYS + h + 1,
          g(futureX[h] ?? 0, 1),
          g(f),
          g(actual[h] ?? 0),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: pastY.slice(0, upTo).map((y, t) => ({ x: t + 1, y })),
            color: DATA_COLORS.primary,
            width: 1.3,
          },
          ...(done
            ? [
                {
                  points: actual.map((y, h) => ({ x: DAYS + h + 1, y })),
                  color: DATA_COLORS.muted,
                  width: 1.4,
                  dashed: true,
                },
                ...(model.type === 'regression'
                  ? [
                      {
                        points: model.forecastOls.map((y, h) => ({ x: DAYS + h + 1, y })),
                        color: DATA_COLORS.tertiary,
                        width: 2,
                        dashed: true,
                      },
                    ]
                  : []),
                {
                  points: model.forecast.map((y, h) => ({ x: DAYS + h + 1, y })),
                  color: DATA_COLORS.highlight,
                  width: 2.6,
                },
              ]
            : []),
        ]}
        xDomain={[1, DAYS + AHEAD]}
        yDomain={[lo - 3, hi + 3]}
        xLabel="día t"
        yLabel="ventas (miles de pesos)"
      />
      <p className={styles.panelTitle}>Temperatura (°C)</p>
      <SeriesChart
        label="Temperatura"
        series={[
          {
            points: pastX.slice(0, upTo).map((x, t) => ({ x: t + 1, y: x })),
            color: DATA_COLORS.secondary,
            width: 1.3,
          },
          ...(done
            ? [
                {
                  points: futureX.map((x, h) => ({ x: DAYS + h + 1, y: x })),
                  color: DATA_COLORS.secondary,
                  width: 2.2,
                  dashed: !known,
                },
              ]
            : []),
        ]}
        xDomain={[1, DAYS + AHEAD]}
        yDomain={[Math.min(...data.temperature) - 1, Math.max(...data.temperature) + 1]}
        xLabel="día t"
        yLabel="°C"
        aspect={0.22}
        minHeight={140}
      />
    </VizFrame>
  );
}
