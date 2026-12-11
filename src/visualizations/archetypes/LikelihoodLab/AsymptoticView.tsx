import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Model } from '../../../lib/inference/likelihood.ts';
import { Random } from '../../../lib/random/index.ts';
import { histogram, mean, standardDeviation } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { MODEL_NAMES, THETA_RANGE, THETA_SYMBOL } from './models.ts';

const REPLICATIONS = 1000;
const BATCH = 25;
const STEPS_PER_SECOND = 8;
const BINS = 32;
const Z_LIMIT = 4;
const CURVE_POINTS = 120;

interface AsymptoticViewProps {
  title: string;
  model: Model;
  theta: number;
  n: number;
  seed: SeedState;
}

/**
 * Each simulated sample gives one maximum likelihood estimate, standardized
 * as sqrt(n I(theta)) (estimate - theta). Their histogram fills in batch by
 * batch and approaches the standard normal density as n grows; for small n
 * the skewness or the discreteness of the model is still visible.
 */
export function AsymptoticView({ title, model, theta: t0, n: n0, seed }: AsymptoticViewProps) {
  const range = THETA_RANGE[model.id];
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'theta',
        label: 'Parámetro verdadero',
        symbol: THETA_SYMBOL[model.id],
        ...range,
        default: t0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 2,
        max: 200,
        step: 1,
        default: n0,
      },
    ],
    [model.id, range, t0, n0],
  );
  const parameters = useParameters(definitions);
  const theta = Number(parameters.values.theta);
  const n = Number(parameters.values.n);
  const scale = Math.sqrt(n * model.fisherInformation(theta));
  const z = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: REPLICATIONS }, () => {
      const estimate = model.mle(Array.from({ length: n }, () => model.sample(theta, random)));
      return scale * (estimate - theta);
    });
  }, [seed.seed, model, theta, n, scale]);
  const steps = REPLICATIONS / BATCH;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, setShown] = useResettableState<number>(`${seed.seed}|${theta}|${n}|${run}`, () =>
    reducedMotion ? steps : 1,
  );
  const playback = usePlayback({
    step: () => setShown((v) => Math.min(steps, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: shown >= steps,
  });
  const count = shown * BATCH;
  const values = z.slice(0, count).filter(Number.isFinite);
  const bins = histogram(
    values.map((v) => Math.max(-Z_LIMIT, Math.min(Z_LIMIT - 1e-9, v))),
    BINS,
    [-Z_LIMIT, Z_LIMIT],
  );
  const width = (2 * Z_LIMIT) / BINS;
  const densities = bins.map((b) => b.count / (values.length * width));
  const standard = normal(0, 1);
  const zMean = mean(values);
  const zSd = standardDeviation(values);
  const inside = values.filter((v) => Math.abs(v) <= 1.96).length / values.length;
  const p = model.parameter;
  const header = `${count}\\ \\text{muestras}:\\quad Z = \\sqrt{${n}\\,I(${p})}\\,(\\hat{${p}} - ${formatNumber(theta, 2)}),\\quad \\bar{Z} = ${formatNumber(zMean, 3)},\\quad s_Z = ${formatNumber(zSd, 3)}`;
  const description =
    `Estimadores de máxima verosimilitud estandarizados en un modelo ${MODEL_NAMES[model.id]} con n = ${n}. ` +
    `Tras ${count} muestras, la media de Z es ${formatNumber(zMean, 3)}, su desviación ${formatNumber(zSd, 3)} ` +
    `y el ${formatNumber(100 * inside, 1)} % cae entre -1.96 y 1.96, frente al 95 % de la normal estándar.`;
  const yMax = Math.max(0.5, ...densities) * 1.1;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Muestras simuladas', value: String(count) },
        { label: 'Media de Z', value: formatNumber(zMean, 3) },
        { label: 'Desviación de Z', value: formatNumber(zSd, 3) },
        { label: 'Proporción en ±1.96', value: `${formatNumber(100 * inside, 1)} %` },
      ]}
      legend={[
        { label: 'Estimadores estandarizados', color: DATA_COLORS.primary },
        { label: 'Normal estándar', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={400}
        margins={{ top: 12, right: 20, bottom: 46, left: 56 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([-Z_LIMIT, Z_LIMIT])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, yMax])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const curve = Array.from({ length: CURVE_POINTS + 1 }, (_, i) => {
            const v = -Z_LIMIT + (2 * Z_LIMIT * i) / CURVE_POINTS;
            return `${x(v)},${y(standard.pdf(v))}`;
          }).join(' ');
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="Densidad"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={8}
                label="Z"
              />
              <g aria-hidden="true">
                {bins.map((b, i) => (
                  <rect
                    key={b.x0}
                    x={x(b.x0) + 0.5}
                    width={Math.max(0, x(b.x1) - x(b.x0) - 1)}
                    y={y(densities[i] ?? 0)}
                    height={y(0) - y(densities[i] ?? 0)}
                    fill={DATA_COLORS.primary}
                    opacity={0.75}
                  />
                ))}
                <polyline
                  points={curve}
                  fill="none"
                  stroke={DATA_COLORS.secondary}
                  strokeWidth={2.5}
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
