import { scaleLog } from 'd3-scale';
import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  acf,
  arfimaAcf,
  fractionalDifferenceWeights,
  hurstExponent,
  simulateArfima,
} from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CurvePath } from '../../core/svg/CurvePath.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';

const LENGTH = 2048;
const MAX_LAG = 100;
const SIZES = [8, 16, 32, 64, 128, 256, 512];
const ACF_STEPS = [1, 2, 5, 10, 20, 50, 100];

/**
 * Long memory in two readings. In the ARFIMA mode, the theoretical ACF of
 * ARFIMA(0, d, 0) on log-log axes, next to an AR(1) with the same first
 * autocorrelation, appears lag range by lag range. In the Hurst mode, the
 * rescaled range of windows of growing size builds the log-log line whose
 * slope estimates H.
 */
export function LongMemoryView({
  title,
  hurst,
  d: d0,
  seed: seed0,
}: {
  title: string;
  hurst: boolean;
  d: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'd',
      label: 'Orden de diferenciación fraccionaria',
      min: -0.4,
      max: 0.45,
      step: 0.05,
      default: d0,
      symbol: 'd',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const d = Number(parameters.values.d);
  const seed = useSeed(seed0);
  const series = useMemo(
    () => simulateArfima(d, LENGTH, new Random(seed.seed), 600),
    [d, seed.seed],
  );
  const estimate = useMemo(() => (hurst ? hurstExponent(series, SIZES) : null), [hurst, series]);
  const theory = arfimaAcf(d, MAX_LAG);
  const rho1 = theory[1] ?? 0;
  const arAcf = theory.map((_, h) => rho1 ** h);
  const sample = useMemo(() => acf(series, MAX_LAG), [series]);
  const weights = fractionalDifferenceWeights(d, 4);
  const count = hurst ? SIZES.length : ACF_STEPS.length;
  const { index, playback } = useStepTimeline({
    count,
    labels: [
      'Serie',
      ...(hurst
        ? SIZES.map((s) => `Ventanas de ${s} datos`)
        : ACF_STEPS.map((h) => `Rezagos hasta ${h}`)),
    ],
    rate: 1.2,
    resetKey: `${seed.seed}|${d}|${hurst}`,
  });
  const g = (v: number) => formatNumber(v, 3);
  const upToLag = ACF_STEPS[index - 1] ?? 0;
  const shownSizes = estimate ? estimate.sizes.slice(0, index) : [];
  const hEstimate = estimate?.hurst ?? Number.NaN;
  const tex = hurst
    ? index > 0 && estimate
      ? `n = ${SIZES[index - 1]}:\\ \\overline{R/S} = ${g(estimate.rs[index - 1] ?? 0)}${index === count ? `,\\quad \\hat{H} = ${g(hEstimate)}` : ''}`
      : `\\mathbb{E}[R(n)/S(n)] \\approx C\\, n^{H},\\quad H = d + 0.5 = ${g(d + 0.5)}`
    : `(1 - B)^{${g(d)}} = 1 ${weights
        .slice(1)
        .map((w) => `${w < 0 ? '-' : '+'} ${g(Math.abs(w))}B`)
        .join(' ')} \\dots,\\quad \\rho(1) = \\frac{d}{1 - d} = ${g(rho1)}`;
  const description = hurst
    ? `Serie ARFIMA con d = ${g(d)}, para la que H = ${g(d + 0.5)}. ${index} de ${count} tamaños de ventana; ` +
      `${index === count ? `pendiente estimada ${g(hEstimate)}.` : 'la pendiente se calcula al final.'}`
    : `ARFIMA(0, ${g(d)}, 0): ρ(1) = ${g(rho1)}, ρ(10) = ${g(theory[10] ?? 0)}, ρ(100) = ${g(theory[100] ?? 0)}; ` +
      `un AR(1) con la misma ρ(1) tendría ρ(10) = ${g(arAcf[10] ?? 0)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={
        hurst
          ? [
              { label: 'H teórico (d + 0.5)', value: g(d + 0.5), color: DATA_COLORS.tertiary },
              {
                label: 'H estimado por R/S',
                value: index === count ? g(hEstimate) : 'al terminar',
                color: DATA_COLORS.highlight,
              },
            ]
          : [
              { label: 'ρ(1)', value: g(rho1) },
              { label: 'ρ(10) del ARFIMA', value: g(theory[10] ?? 0), color: DATA_COLORS.primary },
              {
                label: 'ρ(10) del AR(1) con igual ρ(1)',
                value: g(arAcf[10] ?? 0),
                color: DATA_COLORS.tertiary,
              },
              {
                label: 'ρ(100) del ARFIMA',
                value: g(theory[100] ?? 0),
                color: DATA_COLORS.primary,
              },
              {
                label: 'ρ(100) muestral',
                value: g(sample[100] ?? 0),
                color: DATA_COLORS.secondary,
              },
            ]
      }
      legend={
        hurst
          ? [
              { label: 'R/S promedio por tamaño', color: DATA_COLORS.highlight, shape: 'circle' },
              {
                label: 'Pendiente 0.5 de la memoria corta',
                color: DATA_COLORS.muted,
                shape: 'dashed',
              },
            ]
          : [
              { label: 'ACF teórica del ARFIMA', color: DATA_COLORS.primary, shape: 'line' },
              { label: 'AR(1) con igual ρ(1)', color: DATA_COLORS.tertiary, shape: 'dashed' },
              { label: 'ACF muestral', color: DATA_COLORS.secondary, shape: 'circle' },
            ]
      }
      description={description}
      dataTable={
        hurst && estimate
          ? {
              caption: 'R/S promedio por tamaño de ventana',
              columns: ['tamaño', 'R/S'],
              rows: estimate.sizes.map((s, i) => [s, g(estimate.rs[i] ?? 0)]),
            }
          : {
              caption: 'Autocorrelaciones',
              columns: ['rezago', 'ARFIMA', 'AR(1)'],
              rows: ACF_STEPS.map((h) => [h, g(theory[h] ?? 0), g(arAcf[h] ?? 0)]),
            }
      }
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Serie ARFIMA"
        series={[
          {
            points: series.slice(0, 512).map((y, t) => ({ x: t + 1, y })),
            color: DATA_COLORS.primary,
            width: 0.9,
          },
        ]}
        xDomain={[1, 512]}
        yDomain={[Math.min(...series.slice(0, 512)) - 0.3, Math.max(...series.slice(0, 512)) + 0.3]}
        xLabel="tiempo t (primeros 512 datos)"
        yLabel="valor"
        aspect={0.22}
        minHeight={150}
      />
      <p className={styles.panelTitle}>
        {hurst
          ? 'R/S contra el tamaño de ventana (escala logarítmica)'
          : 'Autocorrelación contra el rezago (escala logarítmica)'}
      </p>
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={240}
        maxHeight={360}
        margins={{ left: 70, bottom: 46 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          if (hurst && estimate) {
            const x = scaleLog()
              .domain([6, 700])
              .range([left, left + width]);
            const y = scaleLog()
              .domain([1, 200])
              .range([top + height, top]);
            const first = estimate.rs[0] ?? 1;
            const ref = SIZES.map((s) => ({ x: s, y: first * Math.sqrt(s / (SIZES[0] ?? 1)) }));
            return (
              <>
                <Axis
                  scale={y}
                  orientation="left"
                  position={left}
                  gridLength={width}
                  tickValues={[1, 2, 5, 10, 20, 50, 100]}
                  label="R/S"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={top + height}
                  tickValues={SIZES}
                  label="tamaño de ventana n"
                />
                <CurvePath
                  points={ref}
                  xScale={x}
                  yScale={y}
                  color={DATA_COLORS.muted}
                  dashed
                  animate={false}
                />
                {shownSizes.map((s, i) => (
                  <circle
                    key={s}
                    cx={x(s)}
                    cy={y(estimate.rs[i] ?? 1)}
                    r={6}
                    fill={DATA_COLORS.highlight}
                  />
                ))}
              </>
            );
          }
          const x = scaleLog()
            .domain([1, MAX_LAG])
            .range([left, left + width]);
          const y = scaleLog()
            .domain([0.001, 1])
            .range([top + height, top]);
          const clampY = (v: number) => Math.max(0.001, Math.min(1, v));
          const lags = Array.from({ length: MAX_LAG }, (_, i) => i + 1).filter((h) => h <= upToLag);
          return (
            <>
              <Axis
                scale={y}
                orientation="left"
                position={left}
                gridLength={width}
                tickValues={[0.001, 0.01, 0.1, 1]}
                label="ρ(h)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={top + height}
                tickValues={[1, 2, 5, 10, 20, 50, 100]}
                label="rezago h"
              />
              {d > 0 && (
                <CurvePath
                  points={lags.map((h) => ({ x: h, y: clampY(theory[h] ?? 0) }))}
                  xScale={x}
                  yScale={y}
                  color={DATA_COLORS.primary}
                  width={2.5}
                  animate={false}
                />
              )}
              {rho1 > 0 && (
                <CurvePath
                  points={lags.map((h) => ({ x: h, y: clampY(arAcf[h] ?? 0) }))}
                  xScale={x}
                  yScale={y}
                  color={DATA_COLORS.tertiary}
                  dashed
                  animate={false}
                />
              )}
              {lags
                .filter((h) => (sample[h] ?? 0) > 0.001)
                .map((h) => (
                  <circle
                    key={h}
                    cx={x(h)}
                    cy={y(clampY(sample[h] ?? 0))}
                    r={2.5}
                    fill={DATA_COLORS.secondary}
                  />
                ))}
            </>
          );
        }}
      </ChartSvg>
      {!hurst && d <= 0 && (
        <p className={styles.caption}>
          Con d negativo las autocorrelaciones son negativas y no se pueden dibujar en escala
          logarítmica; la tabla de datos da sus valores.
        </p>
      )}
    </VizFrame>
  );
}
