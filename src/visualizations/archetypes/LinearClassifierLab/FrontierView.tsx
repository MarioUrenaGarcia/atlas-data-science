import { useMemo } from 'react';
import { fitLogistic, logisticProbability } from '../../../lib/ml/classifiers.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ClassifierPlane } from './ClassifierPlane.tsx';
import { logit, planeDomain, twoClassData } from './data.ts';
import styles from './LinearClassifierLab.module.css';
import type { ModeConfig } from './schema.ts';

const FIT_STEPS = 3000;
const FIT_RATE = 0.5;
const THRESHOLD_STEP = 0.05;
const FIRST_THRESHOLD = 0.05;
const STEPS_PER_SECOND = 2;
/** Length of the drawn normal vector, in data units. */
const ARROW_LENGTH = 1.2;

interface FrontierViewProps {
  config: ModeConfig<'frontera'>;
  title: string;
  seed: number;
}

/**
 * Geometry of a linear decision boundary. A fitted logistic model gives the
 * score w0 + w1 x1 + w2 x2; the boundary is the line where the score equals
 * logit(t) for a probability threshold t. The vector (w1, w2) is normal to the
 * line and points toward class 1; changing t moves the line parallel to
 * itself, by logit(t) / ||(w1, w2)||, and trades one kind of error for the
 * other. The animation raises the threshold step by step up to the chosen one.
 */
export function FrontierView({ config, title, seed: initialSeed }: FrontierViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'umbral',
        label: 'Umbral de probabilidad',
        symbol: 't',
        min: 0.05,
        max: 0.95,
        step: 0.05,
        digits: 2,
        default: config.umbral ?? 0.5,
      },
      {
        type: 'number',
        key: 'separacion',
        label: 'Separación entre las clases',
        symbol: 'd',
        min: 0,
        max: 8,
        step: 0.25,
        digits: 2,
        default: config.separacion ?? 2.5,
      },
    ],
    [config.umbral, config.separacion],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const target = Number(values.umbral);
  const separation = Number(values.separacion);
  const count = config.puntos ?? 80;
  const seed = useSeed(initialSeed);

  const data = useMemo(
    () => twoClassData(new Random(seed.seed), count, separation),
    [seed.seed, count, separation],
  );
  const model = useMemo(() => fitLogistic(data, FIT_STEPS, FIT_RATE), [data]);
  const steps = Math.max(0, Math.round((target - FIRST_THRESHOLD) / THRESHOLD_STEP));
  const { index, playback } = useStepTimeline({
    count: steps,
    labels: Array.from(
      { length: steps + 1 },
      (_, k) => `Umbral ${formatNumber(FIRST_THRESHOLD + k * THRESHOLD_STEP, 2)}`,
    ),
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${count}|${separation}|${target}`,
  });
  const t = FIRST_THRESHOLD + index * THRESHOLD_STEP;
  const level = logit(t);
  const w = model.w;
  const norm = Math.hypot(w[1], w[2]);
  const shift = norm > 0 ? level / norm : 0;
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;
  const errors = new Set<number>();
  data.forEach((p, i) => {
    const predicted = logisticProbability(model, p) >= t ? 1 : 0;
    if (predicted === 1 && p.label === 1) tp += 1;
    else if (predicted === 1) fp += 1;
    else if (p.label === 1) fn += 1;
    else tn += 1;
    if (predicted !== p.label) errors.add(i);
  });
  const precision = tp + fp > 0 ? tp / (tp + fp) : 1;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const domain = useMemo(() => planeDomain(data), [data]);
  const f = (v: number, d = 3) => formatNumber(v, d);

  // Foot of the perpendicular from the origin of the plot center to the boundary, where the arrow starts.
  const cx = (domain.x[0] + domain.x[1]) / 2;
  const cy = (domain.y[0] + domain.y[1]) / 2;
  const scoreAtCenter = w[0] + w[1] * cx + w[2] * cy - level;
  const footX = norm > 0 ? cx - (scoreAtCenter * w[1]) / (norm * norm) : cx;
  const footY = norm > 0 ? cy - (scoreAtCenter * w[2]) / (norm * norm) : cy;
  const tipX = footX + (norm > 0 ? (ARROW_LENGTH * w[1]) / norm : 0);
  const tipY = footY + (norm > 0 ? (ARROW_LENGTH * w[2]) / norm : 0);

  const header = `w_0 + w_1 x_1 + w_2 x_2 = \\operatorname{logit}(t) \\;\\Longleftrightarrow\\; ${f(w[0], 2)} + ${f(w[1], 2)}\\, x_1 + ${f(w[2], 2)}\\, x_2 = \\log\\frac{${f(t, 2)}}{${f(1 - t, 2)}} = ${f(level, 2)}`;
  const description =
    `Frontera lineal de una regresión logística ajustada, con umbral ${f(t, 2)}. La línea se desplaza ${f(shift, 3)} unidades respecto a la de umbral 1/2. ` +
    `Verdaderos positivos ${tp}, falsos positivos ${fp}, falsos negativos ${fn} y verdaderos negativos ${tn}; precisión ${f(precision)} y sensibilidad ${f(recall)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Umbral t', value: f(t, 2) },
        { label: 'Nivel del puntaje logit(t)', value: f(level, 3) },
        { label: 'Vector normal (w₁, w₂)', value: `(${f(w[1], 2)}, ${f(w[2], 2)})` },
        { label: 'Desplazamiento respecto a t = 1/2', value: f(shift, 3) },
        { label: 'VP, FP, FN, VN', value: `${tp}, ${fp}, ${fn}, ${tn}` },
        { label: 'Precisión', value: f(precision), color: DATA_COLORS.primary },
        { label: 'Sensibilidad', value: f(recall), color: DATA_COLORS.highlight },
      ]}
      legend={[
        { label: 'Clase 1', color: seriesColor(1), shape: 'circle' },
        { label: 'Clase 0', color: seriesColor(0), shape: 'circle' },
        { label: 'Frontera con umbral t', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Frontera con umbral 1/2', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Vector normal hacia la clase 1', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Frontera, vector normal y errores (anillos)</p>
      <ClassifierPlane
        points={data}
        domain={domain}
        region={(px, py) => (w[0] + w[1] * px + w[2] * py >= level ? 1 : 0)}
        lines={[
          { w, level: 0, color: DATA_COLORS.muted, width: 1.4, dashed: true },
          { w, level, color: DATA_COLORS.text, width: 2.5 },
        ]}
        ringed={errors}
        label={description}
      >
        {({ x, y }) => (
          <g>
            <line
              x1={x(footX)}
              y1={y(footY)}
              x2={x(tipX)}
              y2={y(tipY)}
              stroke={DATA_COLORS.highlight}
              strokeWidth={3}
            />
            <circle cx={x(tipX)} cy={y(tipY)} r={4} fill={DATA_COLORS.highlight} />
          </g>
        )}
      </ClassifierPlane>
    </VizFrame>
  );
}
