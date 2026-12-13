import { scaleBand, scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { useMemo, useState } from 'react';
import { binShares, ksTwoSample, psi, referenceEdges } from '../../../lib/dataprep/shift.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { ecdf } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './DatasetProblemsViz.module.css';

const N = 500;
const BINS = 10;
const MIN_CURRENT = 20;
const CASES_PER_SECOND = 60;

function psiReading(v: number): string {
  if (v < 0.1) return 'estable';
  if (v < 0.25) return 'cambio moderado';
  return 'cambio importante';
}

/**
 * The scores of the current month are compared with those of the reference
 * month. Ten bins at the reference deciles give the population stability
 * index; the empirical distribution functions give the Kolmogorov-Smirnov
 * statistic, the largest vertical gap between them.
 */
export function DriftDetectionView({
  title,
  shift,
  scale,
  seed: seed0,
}: {
  title: string;
  shift: number;
  scale: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'shift',
      label: 'Desplazamiento de la media actual',
      min: 0,
      max: 2,
      step: 0.05,
      default: shift,
      digits: 2,
    },
    {
      type: 'number',
      key: 'scale',
      label: 'Escala de la distribución actual',
      min: 0.5,
      max: 2,
      step: 0.05,
      default: scale,
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const mu = Number(parameters.values.shift);
  const sd = Number(parameters.values.scale);
  const seed = useSeed(seed0);
  const { reference, current } = useMemo(() => {
    const random = new Random(seed.seed);
    const ref = Array.from({ length: N }, () => random.normal());
    const cur = Array.from({ length: N }, () => random.normal(mu, sd));
    return { reference: ref, current: cur };
  }, [mu, sd, seed.seed]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${mu}|${sd}|${run}`, () =>
    reducedMotion ? N : MIN_CURRENT,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(N, v + 1)),
    stepMany: (count) => update((v) => Math.min(N, v + count)),
    reset: () => setRun((v) => v + 1),
    rate: CASES_PER_SECOND,
    done: shown >= N,
  });
  const cur = current.slice(0, shown);
  const edges = useMemo(() => referenceEdges(reference, BINS), [reference]);
  const expected = binShares(reference, edges);
  const actual = binShares(cur, edges);
  const index = psi(expected, actual);
  const ks = ksTwoSample(reference, cur);
  const g = (v: number) => formatNumber(v, 3);
  const header = `\\mathrm{PSI} = \\sum_{b} (a_b - e_b)\\ln\\frac{a_b}{e_b} = ${g(index.total)},\\quad D = \\sup_x |F_{\\text{ref}}(x) - F_{\\text{act}}(x)| = ${g(ks.statistic)}`;
  const description =
    `${shown} casos actuales comparados con ${N} de referencia. PSI ${g(index.total)} (${psiReading(index.total)}); ` +
    `estadístico de Kolmogorov-Smirnov ${g(ks.statistic)} con valor p ${formatNumber(ks.pValue, 4)}.`;
  const Fr = ecdf(reference);
  const Fc = ecdf(cur);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Casos actuales', value: `${shown} de ${N}` },
        {
          label: 'PSI',
          value: `${g(index.total)} (${psiReading(index.total)})`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Estadístico KS (D)', value: g(ks.statistic) },
        { label: 'Valor p de la prueba KS', value: formatNumber(ks.pValue, 4) },
      ]}
      legend={[
        { label: 'Referencia', color: DATA_COLORS.primary },
        { label: 'Actual', color: DATA_COLORS.secondary },
        { label: 'Distancia máxima D', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Proporción por intervalo de referencia',
        columns: ['Intervalo', 'Referencia', 'Actual', 'Aporte al PSI'],
        rows: expected.map((e, b) => [b + 1, g(e), g(actual[b] ?? 0), g(index.terms[b] ?? 0)]),
      }}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChartSvg
          label={description}
          aspect={0.7}
          minHeight={240}
          maxHeight={340}
          margins={{ top: 12, right: 12, bottom: 46, left: 56 }}
        >
          {(box) => {
            const { left, top, width, height } = box.inner;
            const x = scaleBand<number>()
              .domain(expected.map((_, b) => b))
              .range([left, left + width])
              .padding(0.15);
            const y = scaleLinear()
              .domain([0, Math.max(0.2, ...expected, ...actual)])
              .nice()
              .range([top + height, top]);
            const half = x.bandwidth() / 2;
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={left}
                  gridLength={width}
                  ticks={4}
                  label="Proporción"
                />
                <g aria-hidden="true">
                  {expected.map((e, b) => (
                    <g key={b}>
                      <rect
                        x={x(b)}
                        y={y(e)}
                        width={half}
                        height={top + height - y(e)}
                        fill={DATA_COLORS.primary}
                        fillOpacity={0.7}
                      />
                      <rect
                        x={(x(b) ?? 0) + half}
                        y={y(actual[b] ?? 0)}
                        width={half}
                        height={top + height - y(actual[b] ?? 0)}
                        fill={DATA_COLORS.secondary}
                        fillOpacity={0.8}
                      />
                      <text
                        x={(x(b) ?? 0) + half}
                        y={top + height + 14}
                        textAnchor="middle"
                        className={styles.chartLabel}
                      >
                        {b + 1}
                      </text>
                    </g>
                  ))}
                  <text
                    x={left + width / 2}
                    y={top + height + 34}
                    textAnchor="middle"
                    className={styles.chartLabel}
                  >
                    Intervalo (deciles de la referencia)
                  </text>
                </g>
              </g>
            );
          }}
        </ChartSvg>
        <ChartSvg
          label={`Funciones de distribución empíricas. ${description}`}
          aspect={0.7}
          minHeight={240}
          maxHeight={340}
          margins={{ top: 12, right: 12, bottom: 46, left: 56 }}
        >
          {(box) => {
            const { left, top, width, height } = box.inner;
            const x = scaleLinear()
              .domain([-4, 5])
              .range([left, left + width]);
            const y = scaleLinear()
              .domain([0, 1])
              .range([top + height, top]);
            const grid = Array.from({ length: 181 }, (_, i) => -4 + (9 * i) / 180);
            const pathRef =
              line<number>()
                .x((v) => x(v))
                .y((v) => y(Fr(v)))(grid) ?? '';
            const pathCur =
              line<number>()
                .x((v) => x(v))
                .y((v) => y(Fc(v)))(grid) ?? '';
            return (
              <g>
                <Axis
                  scale={y}
                  orientation="left"
                  position={left}
                  gridLength={width}
                  ticks={4}
                  label="Proporción acumulada"
                />
                <Axis
                  scale={x}
                  orientation="bottom"
                  position={top + height}
                  ticks={6}
                  label="Puntaje"
                />
                <g aria-hidden="true">
                  <path d={pathRef} fill="none" stroke={DATA_COLORS.primary} strokeWidth={2.2} />
                  <path d={pathCur} fill="none" stroke={DATA_COLORS.secondary} strokeWidth={2.2} />
                  <line
                    x1={x(ks.at)}
                    x2={x(ks.at)}
                    y1={y(Fr(ks.at))}
                    y2={y(Fc(ks.at))}
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={3}
                  />
                </g>
              </g>
            );
          }}
        </ChartSvg>
      </div>
    </VizFrame>
  );
}
