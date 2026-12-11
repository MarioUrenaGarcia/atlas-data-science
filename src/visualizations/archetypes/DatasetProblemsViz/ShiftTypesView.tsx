import { line } from 'd3-shape';
import { useMemo, useState } from 'react';
import { binaryMetrics, ksTwoSample } from '../../../lib/dataprep/shift.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { HBars } from '../../shared/HBars.tsx';
import { ScatterFrame } from '../../shared/ScatterCharts.tsx';
import type { ShiftTypeKind } from './schema.ts';
import { SHIFT_TYPE_KINDS } from './schema.ts';
import styles from './DatasetProblemsViz.module.css';

const N = 1200;
const CASES_PER_SECOND = 300;
const X_DOMAIN: [number, number] = [-5, 6];
const BIN = 0.5;
/** Slope of the training log-odds in x: classes centered at -1 and +1 with unit variance. */
const SLOPE = 2;
const KIND_NAMES: Record<ShiftTypeKind, string> = {
  ninguno: 'Sin cambio',
  covariables: 'Cambio de covariables',
  etiquetas: 'Cambio de etiquetas',
  concepto: 'Deriva de concepto',
};
const INVARIANT: Record<ShiftTypeKind, string> = {
  ninguno: 'p(x, y)',
  covariables: 'p(y \\mid x)',
  etiquetas: 'p(x \\mid y)',
  concepto: 'p(x)',
};

interface Case {
  x: number;
  y: number;
}

const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));

/** Share of positives in production for a given kind and intensity. */
function productionPrior(kind: ShiftTypeKind, delta: number): number {
  return kind === 'etiquetas' ? Math.max(0.05, 0.5 - 0.15 * delta) : 0.5;
}

/** True P(y = 1 | x) in production. */
function productionPosterior(kind: ShiftTypeKind, delta: number, x: number): number {
  if (kind === 'concepto') return sigmoid(SLOPE * (x - delta));
  if (kind === 'etiquetas') {
    const prior = productionPrior(kind, delta);
    return sigmoid(SLOPE * x + Math.log(prior / (1 - prior)));
  }
  return sigmoid(SLOPE * x);
}

/** Training cases: balanced classes with x | y ~ N(2y - 1, 1). */
function trainingCase(random: Random): Case {
  const y = random.next() < 0.5 ? 1 : 0;
  return { x: random.normal(2 * y - 1, 1), y };
}

function productionCase(kind: ShiftTypeKind, delta: number, random: Random): Case {
  if (kind === 'etiquetas') {
    const y = random.next() < productionPrior(kind, delta) ? 1 : 0;
    return { x: random.normal(2 * y - 1, 1), y };
  }
  const base = trainingCase(random);
  if (kind === 'covariables') {
    const x = base.x + delta;
    return { x, y: random.next() < sigmoid(SLOPE * x) ? 1 : 0 };
  }
  if (kind === 'concepto') {
    return { x: base.x, y: random.next() < sigmoid(SLOPE * (base.x - delta)) ? 1 : 0 };
  }
  return base;
}

/** Histogram heights normalized to a density, one value per bin. */
function density(values: readonly number[]): number[] {
  const bins = Math.ceil((X_DOMAIN[1] - X_DOMAIN[0]) / BIN);
  const counts = Array.from({ length: bins }, () => 0);
  for (const v of values) {
    const b = Math.floor((v - X_DOMAIN[0]) / BIN);
    if (b >= 0 && b < bins) counts[b] = (counts[b] ?? 0) + 1;
  }
  return counts.map((c) => c / Math.max(1, values.length) / BIN);
}

/** Observed share of positives inside each x bin with at least a few cases. */
function binnedShare(cases: readonly Case[]): { x: number; share: number }[] {
  const bins = Math.ceil((X_DOMAIN[1] - X_DOMAIN[0]) / BIN);
  const out: { x: number; share: number }[] = [];
  for (let b = 0; b < bins; b += 1) {
    const lo = X_DOMAIN[0] + b * BIN;
    const inside = cases.filter((c) => c.x >= lo && c.x < lo + BIN);
    if (inside.length >= 8)
      out.push({ x: lo + BIN / 2, share: inside.filter((c) => c.y === 1).length / inside.length });
  }
  return out;
}

/**
 * A joint distribution p(x, y) can change in production in three different
 * ways. The panels show the two pieces of the factorization p(x) p(y | x)
 * and the class share, for training and production, so that the piece that
 * stayed fixed is visible, along with the effect on a rule learned in training.
 */
export function ShiftTypesView({
  title,
  kind: kind0,
  intensity,
  seed: seed0,
}: {
  title: string;
  kind: ShiftTypeKind;
  intensity: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'tipo',
      label: 'Tipo de cambio',
      options: SHIFT_TYPE_KINDS.map((k) => ({ value: k, label: KIND_NAMES[k] })),
      default: kind0,
    },
    {
      type: 'number',
      key: 'int',
      label: 'Intensidad del cambio',
      min: 0,
      max: 3,
      step: 0.1,
      default: intensity,
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const kind = parameters.values.tipo as ShiftTypeKind;
  const delta = kind === 'ninguno' ? 0 : Number(parameters.values.int);
  const seed = useSeed(seed0);
  const train = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: N }, () => trainingCase(random));
  }, [seed.seed]);
  const production = useMemo(() => {
    const random = new Random(seed.seed + 1);
    return Array.from({ length: N }, () => productionCase(kind, delta, random));
  }, [kind, delta, seed.seed]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${kind}|${delta}|${run}`, () =>
    reducedMotion ? N : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(N, v + 1)),
    stepMany: (count) => update((v) => Math.min(N, v + count)),
    reset: () => setRun((v) => v + 1),
    rate: CASES_PER_SECOND,
    done: shown >= N,
  });
  const visible = production.slice(0, Math.max(1, shown));
  const ks = ksTwoSample(
    train.map((c) => c.x),
    visible.map((c) => c.x),
  );
  const rule = (cases: readonly Case[]) =>
    binaryMetrics(
      cases.map((c) => c.y),
      cases.map((c) => (c.x > 0 ? 1 : 0)),
    );
  const before = rule(train);
  const after = rule(visible);
  const trainShare = mean(train.map((c) => c.y));
  const prodShare = mean(visible.map((c) => c.y));
  const g = (v: number) => (Number.isFinite(v) ? formatNumber(v, 3) : 'no definida');
  const header = `p(x, y) = p(x)\\,p(y \\mid x) = p(y)\\,p(x \\mid y);\\quad \\text{${KIND_NAMES[kind]}: no cambia } ${INVARIANT[kind]}`;
  const description =
    `${KIND_NAMES[kind]} con intensidad ${formatNumber(delta, 1)}. Estadístico de Kolmogorov-Smirnov entre las x de entrenamiento y producción ${g(ks.statistic)}; ` +
    `proporción de positivos ${g(trainShare)} en entrenamiento y ${g(prodShare)} en producción. ` +
    `Regla aprendida x > 0: exactitud ${g(before.accuracy)} y precisión ${g(before.precision)} en entrenamiento; ${g(after.accuracy)} y ${g(after.precision)} en producción.`;
  const trainDensity = density(train.map((c) => c.x));
  const prodDensity = density(visible.map((c) => c.x));
  const maxDensity = Math.max(0.05, ...trainDensity, ...prodDensity) * 1.1;
  const grid = Array.from(
    { length: 80 },
    (_, i) => X_DOMAIN[0] + ((X_DOMAIN[1] - X_DOMAIN[0]) * i) / 79,
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Distancia KS entre las x', value: g(ks.statistic) },
        {
          label: 'Positivos: entrenamiento y producción',
          value: `${g(trainShare)} y ${g(prodShare)}`,
        },
        {
          label: 'Exactitud de la regla x > 0',
          value: `${g(before.accuracy)} y ${g(after.accuracy)}`,
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Precisión de la regla x > 0',
          value: `${g(before.precision)} y ${g(after.precision)}`,
        },
      ]}
      legend={[
        { label: 'Entrenamiento', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Producción', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Curva verdadera al entrenar', color: DATA_COLORS.primary, shape: 'dashed' },
        { label: 'Curva verdadera en producción', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Regla aprendida, x > 0', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <h4 className={styles.panelTitle}>Distribución de la variable, p(x)</h4>
          <ScatterFrame
            xDomain={X_DOMAIN}
            yDomain={[0, maxDensity]}
            xLabel="Variable x"
            yLabel="Densidad"
            label={`Densidades de x. ${description}`}
          >
            {({ x, y }) => {
              const path = (d: readonly number[]) =>
                d
                  .map((h, b) => {
                    const lo = X_DOMAIN[0] + b * BIN;
                    return `${b === 0 ? 'M' : 'L'} ${x(lo)} ${y(h)} L ${x(lo + BIN)} ${y(h)}`;
                  })
                  .join(' ');
              return (
                <g aria-hidden="true">
                  <path
                    d={path(trainDensity)}
                    fill="none"
                    stroke={DATA_COLORS.primary}
                    strokeWidth={2}
                  />
                  <path
                    d={path(prodDensity)}
                    fill="none"
                    stroke={DATA_COLORS.secondary}
                    strokeWidth={2.5}
                  />
                </g>
              );
            }}
          </ScatterFrame>
        </div>
        <div>
          <h4 className={styles.panelTitle}>Probabilidad de la clase, p(y = 1 | x)</h4>
          <ScatterFrame
            xDomain={X_DOMAIN}
            yDomain={[0, 1]}
            xLabel="Variable x"
            yLabel="Proporción de positivos"
            label={`Proporción de positivos según x. ${description}`}
          >
            {({ x, y }) => {
              const curve = (f: (v: number) => number) =>
                line<number>()
                  .x((v) => x(v))
                  .y((v) => y(f(v)))(grid) ?? '';
              return (
                <g aria-hidden="true">
                  <path
                    d={curve((v) => sigmoid(SLOPE * v))}
                    fill="none"
                    stroke={DATA_COLORS.primary}
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                  />
                  <path
                    d={curve((v) => productionPosterior(kind, delta, v))}
                    fill="none"
                    stroke={DATA_COLORS.muted}
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                  />
                  <line
                    x1={x(0)}
                    x2={x(0)}
                    y1={y(0)}
                    y2={y(1)}
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={1.5}
                  />
                  {binnedShare(train).map((p) => (
                    <circle
                      key={`t${p.x}`}
                      cx={x(p.x)}
                      cy={y(p.share)}
                      r={3.5}
                      fill={DATA_COLORS.primary}
                    />
                  ))}
                  {binnedShare(visible).map((p) => (
                    <rect
                      key={`p${p.x}`}
                      x={x(p.x) - 4}
                      y={y(p.share) - 4}
                      width={8}
                      height={8}
                      fill={DATA_COLORS.secondary}
                    />
                  ))}
                </g>
              );
            }}
          </ScatterFrame>
        </div>
      </div>
      <HBars
        labels={['Entrenamiento', 'Producción']}
        values={[trainShare, prodShare]}
        highlight={1}
        axisLabel="Proporción de positivos, p(y = 1)"
        decimals={3}
        domain={[0, 1]}
        labelWidth={120}
        label={description}
      />
      <p className={styles.formulaNote}>
        La línea vertical marca la regla aprendida en entrenamiento: positivo cuando x &gt; 0.
      </p>
    </VizFrame>
  );
}
