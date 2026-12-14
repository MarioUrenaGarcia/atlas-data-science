import { useMemo } from 'react';
import {
  logisticLoss,
  logisticProbability,
  logisticStep,
  type LogisticModel,
} from '../../../lib/ml/classifiers.ts';
import { logisticGradient } from '../../../lib/ml/linear.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { ClassifierPlane } from './ClassifierPlane.tsx';
import { accuracy, logit, planeDomain, twoClassData } from './data.ts';
import styles from './LinearClassifierLab.module.css';
import type { ModeConfig } from './schema.ts';

const TARGET_SECONDS = 12;
/** Probability contours drawn around the boundary. */
const CONTOURS = [0.1, 0.25, 0.75, 0.9];

interface LogisticViewProps {
  config: ModeConfig<'logistica'>;
  title: string;
  seed: number;
}

/**
 * Logistic regression as a classifier: the background shades each region by
 * the predicted probability of class 1, the solid line is the boundary where
 * that probability is 1/2 and the dashed lines are the contours at 0.1, 0.25,
 * 0.75 and 0.9, all parallel because the probability depends on the point
 * only through the linear score. Each step is one gradient iteration.
 */
export function LogisticView({ config, title, seed: initialSeed }: LogisticViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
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
      {
        type: 'number',
        key: 'tasa',
        label: 'Tasa de aprendizaje',
        symbol: 'η',
        min: 0.01,
        max: 5,
        step: 0.01,
        digits: 2,
        default: config.tasa ?? 0.5,
      },
      {
        type: 'number',
        key: 'puntos',
        label: 'Puntos',
        symbol: 'n',
        min: 10,
        max: 300,
        step: 10,
        default: config.puntos ?? 80,
      },
    ],
    [config.separacion, config.tasa, config.puntos],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const separation = Number(values.separacion);
  const rate = Number(values.tasa);
  const count = Number(values.puntos);
  const iterations = config.iteraciones ?? 150;
  const seed = useSeed(initialSeed);

  const data = useMemo(
    () => twoClassData(new Random(seed.seed), count, separation),
    [seed.seed, count, separation],
  );
  const models = useMemo(() => {
    const list: LogisticModel[] = [{ w: [0, 0, 0] }];
    for (let k = 0; k < iterations; k += 1)
      list.push(logisticStep(list[k] ?? { w: [0, 0, 0] }, data, rate));
    return list;
  }, [data, rate, iterations]);
  const losses = useMemo(() => models.map((m) => logisticLoss(m, data)), [models, data]);

  const { index, playback } = useStepTimeline({
    count: iterations,
    rate: Math.max(2, iterations / TARGET_SECONDS),
    resetKey: `${seed.seed}|${count}|${separation}|${rate}|${iterations}`,
  });
  const model = models[index] ?? models[0] ?? { w: [0, 0, 0] };
  const w = model.w;
  const loss = losses[index] ?? 0;
  const acc = accuracy(data, (p) => (logisticProbability(model, p) >= 0.5 ? 1 : 0));
  const gradient = logisticGradient(model, data);
  const errors = new Set(
    data.flatMap((p, i) => ((logisticProbability(model, p) >= 0.5 ? 1 : 0) === p.label ? [] : [i])),
  );
  const domain = useMemo(() => planeDomain(data), [data]);
  const f = (v: number, d = 3) => formatNumber(v, d);
  const flat = Math.hypot(w[1], w[2]) < 1e-9;

  const header = `P(Y = 1 \\mid \\mathbf{x}) = \\sigma(${f(w[0], 2)} + ${f(w[1], 2)}\\, x_1 + ${f(w[2], 2)}\\, x_2), \\qquad \\sigma(z) = \\frac{1}{1 + e^{-z}}, \\qquad \\text{entropía cruzada} = ${f(loss)}`;
  const description =
    `Regresión logística con ${count} puntos, iteración ${index} de ${iterations}. ` +
    `La entropía cruzada media es ${f(loss)}, la exactitud con umbral 1/2 es ${f(acc * 100, 1)} % y la norma del gradiente ${f(gradient.norm, 4)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Iteración', value: `${index} de ${iterations}` },
        { label: 'Pesos (w₀, w₁, w₂)', value: `(${w.map((v) => f(v, 2)).join(', ')})` },
        { label: 'Entropía cruzada media', value: f(loss), color: DATA_COLORS.highlight },
        { label: 'Exactitud', value: `${f(acc * 100, 1)} %` },
        { label: 'Norma del gradiente', value: f(gradient.norm, 4) },
        {
          label: 'Puntos mal clasificados',
          value: String(errors.size),
          color: DATA_COLORS.negative,
        },
      ]}
      legend={[
        { label: 'Clase 1', color: seriesColor(1), shape: 'circle' },
        { label: 'Clase 0', color: seriesColor(0), shape: 'circle' },
        { label: 'Frontera P = 1/2', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Contornos P = 0.1, 0.25, 0.75, 0.9', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Probabilidad de la clase 1 y frontera</p>
          <ClassifierPlane
            points={data}
            domain={domain}
            region={
              flat
                ? null
                : (px, py) => (logisticProbability(model, { x: px, y: py }) >= 0.5 ? 1 : 0)
            }
            regionStrength={(px, py) =>
              Math.abs(2 * logisticProbability(model, { x: px, y: py }) - 1)
            }
            lines={
              flat
                ? []
                : [
                    ...CONTOURS.map((q) => ({
                      w,
                      level: logit(q),
                      color: DATA_COLORS.muted,
                      width: 1,
                      dashed: true,
                    })),
                    { w, color: DATA_COLORS.text, width: 2.5 },
                  ]
            }
            ringed={errors}
            label={description}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Entropía cruzada por iteración</p>
          <SeriesChart
            series={[
              {
                points: losses.slice(0, index + 1).map((y, x) => ({ x, y })),
                color: DATA_COLORS.highlight,
                width: 2,
              },
            ]}
            xDomain={[0, iterations]}
            yDomain={[0, Math.max(...losses) * 1.05]}
            xLabel="iteración"
            yLabel="pérdida"
            label={`Entropía cruzada media en cada iteración; ahora ${f(loss)}.`}
            aspect={0.75}
          />
        </div>
      </div>
    </VizFrame>
  );
}
