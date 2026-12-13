import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { hodgesLehmannOne, hodgesLehmannTwo } from '../../../lib/inference/nonparametric.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, median } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './RankTestLab.module.css';

const SCALE_MIN = 3;
const EFFECT_MIN = 4;
const BASE_ROUTE = 30;
const OUTLIER_STEP = 6;
const OUTLIER_OFFSET = 24;
const BIN_COUNT = 40;

interface HodgesLehmannViewProps {
  title: string;
  samples: 1 | 2;
  n: number;
  effect: number;
  outliers: number;
  seed: SeedState;
}

interface Pair {
  i: number;
  j: number;
  value: number;
}

/**
 * One sample: minutes saved by a new route on n trips; the estimator is the
 * median of the Walsh averages (x_i + x_j)/2. Two samples: trip times on the
 * old and new route; the estimator is the median of all differences y_j - x_i.
 * Each average or difference is added one at a time.
 */
export function HodgesLehmannView({
  title,
  samples: m0,
  n: n0,
  effect: e0,
  outliers: o0,
  seed,
}: HodgesLehmannViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'samples',
        label: 'Problema',
        options: [
          { value: '1', label: 'Una muestra: minutos ahorrados' },
          { value: '2', label: 'Dos muestras: ruta actual contra nueva' },
        ],
        default: String(m0),
      },
      {
        type: 'number',
        key: 'n',
        label: 'Viajes por muestra',
        symbol: 'n',
        min: 3,
        max: 12,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'effect',
        label: 'Efecto real',
        symbol: 'θ',
        unit: 'min',
        min: -12,
        max: 12,
        step: 0.5,
        default: e0 * EFFECT_MIN,
        digits: 1,
      },
      {
        type: 'number',
        key: 'outliers',
        label: 'Viajes con un retraso enorme',
        min: 0,
        max: 4,
        step: 1,
        default: o0,
      },
    ],
    [m0, n0, e0, o0],
  );
  const parameters = useParameters(definitions);
  const samples = Number(parameters.values.samples) === 2 ? 2 : 1;
  const n = Number(parameters.values.n);
  const effect = Number(parameters.values.effect);
  const outliers = Math.min(Number(parameters.values.outliers), n - 1);

  const { x, y } = useMemo(() => {
    const g = new Random(seed.seed);
    const round = (v: number) => Math.round(v * 10) / 10;
    if (samples === 1) {
      const data = Array.from({ length: n }, () => round(effect + SCALE_MIN * g.normal(0, 1)));
      for (let k = 0; k < outliers; k += 1) {
        data[n - 1 - k] = round(effect - OUTLIER_OFFSET - OUTLIER_STEP * k);
      }
      return { x: data, y: [] as number[] };
    }
    const before = Array.from({ length: n }, () => round(BASE_ROUTE + SCALE_MIN * g.normal(0, 1)));
    const after = Array.from({ length: n }, () =>
      round(BASE_ROUTE + effect + SCALE_MIN * g.normal(0, 1)),
    );
    for (let k = 0; k < outliers; k += 1) {
      after[n - 1 - k] = round(BASE_ROUTE + effect + OUTLIER_OFFSET + OUTLIER_STEP * k);
    }
    return { x: before, y: after };
  }, [seed.seed, samples, n, effect, outliers]);

  const pairs = useMemo<Pair[]>(() => {
    const out: Pair[] = [];
    if (samples === 1) {
      for (let i = 0; i < n; i += 1) {
        for (let j = i; j < n; j += 1) {
          out.push({ i, j, value: ((x[i] as number) + (x[j] as number)) / 2 });
        }
      }
    } else {
      for (let i = 0; i < n; i += 1) {
        for (let j = 0; j < n; j += 1)
          out.push({ i, j, value: (y[j] as number) - (x[i] as number) });
      }
    }
    return out;
  }, [samples, n, x, y]);

  const estimate = samples === 1 ? hodgesLehmannOne(x) : hodgesLehmannTwo(x, y);
  const meanEstimate = samples === 1 ? mean(x) : mean(y) - mean(x);
  const medianEstimate = samples === 1 ? median(x) : median(y) - median(x);
  const total = pairs.length;
  const { index: shown, playback } = useStepTimeline({
    count: total + 1,
    rate: Math.max(4, total / 8),
    resetKey: `${seed.seed}|${samples}|${n}|${effect}|${outliers}`,
  });
  const added = Math.min(shown, total);
  const finished = shown > total;
  const current = added > 0 && !finished ? (pairs[added - 1] as Pair) : null;
  const runningMedian = added > 0 ? median(pairs.slice(0, added).map((p) => p.value)) : NaN;

  const header = !current
    ? finished
      ? samples === 1
        ? `\\hat{\\theta}_{HL} = \\operatorname{mediana}_{i \\le j} \\frac{x_i + x_j}{2} = ${formatNumber(estimate, 2)},\\quad \\bar{x} = ${formatNumber(meanEstimate, 2)}`
        : `\\hat{\\Delta}_{HL} = \\operatorname{mediana}_{i, j} (y_j - x_i) = ${formatNumber(estimate, 2)},\\quad \\bar{y} - \\bar{x} = ${formatNumber(meanEstimate, 2)}`
      : samples === 1
        ? `\\text{promedios de Walsh: } \\frac{x_i + x_j}{2},\\ i \\le j,\\ \\text{en total } \\frac{n(n+1)}{2} = ${total}`
        : `\\text{diferencias } y_j - x_i \\text{ para todos los pares: } n^2 = ${total}`
    : samples === 1
      ? `\\frac{x_{${current.i + 1}} + x_{${current.j + 1}}}{2} = \\frac{${formatNumber(x[current.i] as number, 1)} + ${formatNumber(x[current.j] as number, 1)}}{2} = ${formatNumber(current.value, 2)}`
      : `y_{${current.j + 1}} - x_{${current.i + 1}} = ${formatNumber(y[current.j] as number, 1)} - ${formatNumber(x[current.i] as number, 1)} = ${formatNumber(current.value, 1)}`;

  const description =
    (samples === 1
      ? `${n} viajes con la ruta nueva; ${added} de ${total} promedios de Walsh calculados. `
      : `${n} viajes por ruta; ${added} de ${total} diferencias calculadas. `) +
    `Hodges-Lehmann ${formatNumber(estimate, 2)} min, media ${formatNumber(meanEstimate, 2)} min, mediana ${formatNumber(medianEstimate, 2)} min.`;

  const all = [...x, ...y, ...pairs.map((p) => p.value)];
  const dataMin = Math.min(...(samples === 1 ? all : [...x, ...y]));
  const dataMax = Math.max(...(samples === 1 ? all : [...x, ...y]));
  const pairMin = Math.min(...pairs.map((p) => p.value));
  const pairMax = Math.max(...pairs.map((p) => p.value));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: samples === 1 ? 'Promedios de Walsh calculados' : 'Diferencias calculadas',
          value: `${added} de ${total}`,
        },
        {
          label: 'Hodges-Lehmann (mediana de lo calculado)',
          value: added ? `${formatNumber(runningMedian, 2)} min` : 'pendiente',
          color: DATA_COLORS.highlight,
        },
        {
          label: samples === 1 ? 'Media de los viajes' : 'Diferencia de medias',
          value: `${formatNumber(meanEstimate, 2)} min`,
          color: DATA_COLORS.quaternary,
        },
        {
          label: samples === 1 ? 'Mediana de los viajes' : 'Diferencia de medianas',
          value: `${formatNumber(medianEstimate, 2)} min`,
          color: DATA_COLORS.olive,
        },
        { label: 'Efecto real', value: `${formatNumber(effect, 1)} min` },
      ]}
      legend={[
        {
          label: samples === 1 ? 'Viaje (minutos ahorrados)' : 'Ruta actual',
          color: DATA_COLORS.primary,
          shape: 'circle',
        },
        ...(samples === 2
          ? [{ label: 'Ruta nueva', color: DATA_COLORS.secondary, shape: 'circle' as const }]
          : []),
        {
          label: samples === 1 ? 'Promedio de Walsh' : 'Diferencia y - x',
          color: DATA_COLORS.neutral,
          shape: 'circle',
        },
        { label: 'Hodges-Lehmann', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Media', color: DATA_COLORS.quaternary, shape: 'dashed' },
        { label: 'Mediana', color: DATA_COLORS.olive, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: samples === 1 ? 'Promedios de Walsh' : 'Diferencias entre rutas',
        columns: samples === 1 ? ['i', 'j', '(x_i + x_j)/2'] : ['i', 'j', 'y_j - x_i'],
        rows: pairs.slice(0, added).map((p) => [p.i + 1, p.j + 1, formatNumber(p.value, 2)]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.62}
        minHeight={300}
        maxHeight={460}
        margins={{ top: 14, right: 18, bottom: 46, left: 100 }}
      >
        {(box) => {
          const right = box.inner.left + box.inner.width;
          const bottom = box.inner.top + box.inner.height;
          const dataAxisY = box.inner.top + box.inner.height * 0.36;
          const padData = (dataMax - dataMin) * 0.05 || 1;
          const padPair = (pairMax - pairMin) * 0.05 || 1;
          const xd = scaleLinear()
            .domain([dataMin - padData, dataMax + padData])
            .range([box.inner.left, right]);
          const xp =
            samples === 1
              ? xd
              : scaleLinear()
                  .domain([pairMin - padPair, pairMax + padPair])
                  .range([box.inner.left, right]);
          const rowX = samples === 1 ? dataAxisY - 26 : dataAxisY - 44;
          const rowY = dataAxisY - 16;
          // Pairwise values are stacked in bins so the pile shows their distribution.
          const [domainLo = 0, domainHi = 1] = xp.domain();
          const binWidth = (domainHi - domainLo) / BIN_COUNT;
          const heights = new Map<number, number>();
          const stack = pairs.slice(0, added).map((p) => {
            const bin = Math.floor((p.value - domainLo) / binWidth);
            const h = heights.get(bin) ?? 0;
            heights.set(bin, h + 1);
            return { p, bin, h };
          });
          const maxStack = Math.max(1, ...heights.values());
          const dot = Math.min(5, (bottom - dataAxisY - 70) / (2.2 * Math.max(maxStack, 6)));
          const marker = (value: number, color: string, dashed: boolean, top: number) => (
            <line
              x1={xp(value)}
              x2={xp(value)}
              y1={top}
              y2={bottom}
              stroke={color}
              strokeWidth={dashed ? 2 : 3}
              strokeDasharray={dashed ? '6 4' : undefined}
            />
          );
          return (
            <g>
              <Axis
                scale={xd}
                orientation="bottom"
                position={dataAxisY}
                ticks={Math.max(3, Math.round(box.inner.width / 70))}
                label={samples === 1 ? 'Minutos ahorrados por viaje' : 'Duración del viaje (min)'}
              />
              <Axis
                scale={xp}
                orientation="bottom"
                position={bottom}
                ticks={Math.max(3, Math.round(box.inner.width / 70))}
                label={
                  samples === 1
                    ? 'Promedio de Walsh (min)'
                    : 'Diferencia ruta nueva - ruta actual (min)'
                }
              />
              <text
                x={box.inner.left - 8}
                y={rowX}
                dy="0.35em"
                textAnchor="end"
                className={styles.chartLabel}
              >
                {samples === 1 ? 'Viajes' : 'Ruta actual'}
              </text>
              {samples === 2 && (
                <text
                  x={box.inner.left - 8}
                  y={rowY}
                  dy="0.35em"
                  textAnchor="end"
                  className={styles.chartLabel}
                >
                  Ruta nueva
                </text>
              )}
              <text
                x={box.inner.left - 8}
                y={bottom - 10}
                dy="0.35em"
                textAnchor="end"
                className={styles.chartLabel}
              >
                {samples === 1 ? 'Promedios' : 'Diferencias'}
              </text>
              <g aria-hidden="true">
                {x.map((v, i) => (
                  <circle
                    key={`x${i}`}
                    cx={xd(v)}
                    cy={rowX}
                    r={6}
                    fill={DATA_COLORS.primary}
                    stroke={current && current.i === i ? DATA_COLORS.highlight : 'none'}
                    strokeWidth={3}
                  />
                ))}
                {y.map((v, j) => (
                  <circle
                    key={`y${j}`}
                    cx={xd(v)}
                    cy={rowY}
                    r={6}
                    fill={DATA_COLORS.secondary}
                    stroke={current && current.j === j ? DATA_COLORS.highlight : 'none'}
                    strokeWidth={3}
                  />
                ))}
                {samples === 1 && current && (
                  <path
                    d={`M ${xd(x[current.i] as number)} ${rowX - 6} Q ${(xd(x[current.i] as number) + xd(x[current.j] as number)) / 2} ${rowX - 40} ${xd(x[current.j] as number)} ${rowX - 6}`}
                    fill="none"
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2}
                  />
                )}
                {stack.map(({ p, bin, h }, k) => (
                  <circle
                    key={k}
                    cx={xp(domainLo + (bin + 0.5) * binWidth)}
                    cy={bottom - dot - h * dot * 2.2}
                    r={dot}
                    fill={
                      k === added - 1 && !finished ? DATA_COLORS.highlight : DATA_COLORS.neutral
                    }
                  >
                    <title>{formatNumber(p.value, 2)}</title>
                  </circle>
                ))}
                {added > 0 && marker(runningMedian, DATA_COLORS.highlight, false, dataAxisY + 40)}
                {finished && marker(meanEstimate, DATA_COLORS.quaternary, true, dataAxisY + 40)}
                {finished && marker(medianEstimate, DATA_COLORS.olive, true, dataAxisY + 40)}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        {samples === 1
          ? 'Arriba, los minutos ahorrados en cada viaje. Abajo se apilan los promedios de cada par de viajes (incluido cada viaje consigo mismo); la línea ámbar es su mediana, el estimador de Hodges-Lehmann.'
          : 'Arriba, la duración de los viajes en cada ruta. Abajo se apilan las diferencias entre cada viaje de la ruta nueva y cada viaje de la actual; la línea ámbar es su mediana, el estimador de Hodges-Lehmann del desplazamiento.'}
      </p>
    </VizFrame>
  );
}
