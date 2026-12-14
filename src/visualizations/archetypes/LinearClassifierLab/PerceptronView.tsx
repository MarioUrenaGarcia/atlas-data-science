import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  geometricMargin,
  misclassified,
  perceptronEpoch,
  perceptronMistakeBound,
  signedLabel,
  type LinearWeights,
} from '../../../lib/ml/linear.ts';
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
import { planeDomain, twoClassData } from './data.ts';
import styles from './LinearClassifierLab.module.css';
import type { ModeConfig } from './schema.ts';

const UPDATES_PER_SECOND = 3;

interface Step {
  index: number;
  epoch: number;
  before: LinearWeights;
  after: LinearWeights;
}

interface PerceptronViewProps {
  config: ModeConfig<'perceptron'>;
  title: string;
  seed: number;
}

/**
 * The perceptron learning rule, one update per animation step. Each update
 * takes a misclassified point and adds rate * y * (1, x1, x2) to the weights,
 * which turns the boundary toward that point. With separable classes the
 * updates stop after finitely many steps (Novikoff); with overlapping classes
 * they never stop and the boundary keeps jumping.
 */
export function PerceptronView({ config, title, seed: initialSeed }: PerceptronViewProps) {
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
        default: config.separacion ?? 5,
      },
      {
        type: 'number',
        key: 'tasa',
        label: 'Tasa de aprendizaje',
        symbol: 'η',
        min: 0.05,
        max: 2,
        step: 0.05,
        digits: 2,
        default: config.tasa ?? 1,
      },
      {
        type: 'number',
        key: 'puntos',
        label: 'Puntos',
        symbol: 'n',
        min: 10,
        max: 300,
        step: 10,
        default: config.puntos ?? 40,
      },
    ],
    [config.separacion, config.tasa, config.puntos],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const separation = Number(values.separacion);
  const rate = Number(values.tasa);
  const count = Number(values.puntos);
  const maxEpochs = config.epocas ?? 20;
  const seed = useSeed(initialSeed);

  const data = useMemo(
    () => twoClassData(new Random(seed.seed), count, separation),
    [seed.seed, count, separation],
  );
  const run = useMemo(() => {
    const steps: Step[] = [];
    let w: LinearWeights = [0, 0, 0];
    let converged = false;
    let epochs = 0;
    for (let epoch = 1; epoch <= maxEpochs; epoch += 1) {
      const result = perceptronEpoch(w, data, undefined, rate);
      result.updates.forEach((u) =>
        steps.push({ index: u.index, epoch, before: u.before, after: u.after }),
      );
      w = result.w;
      epochs = epoch;
      if (result.updates.length === 0) {
        converged = true;
        break;
      }
    }
    return { steps, converged, epochs, final: w };
  }, [data, rate, maxEpochs]);
  const { steps, converged, epochs, final } = run;

  const { index, playback } = useStepTimeline({
    count: steps.length,
    labels: [
      'Pesos en cero',
      ...steps.map(
        (s, k) => `Actualización ${k + 1} (época ${s.epoch}) con el punto ${s.index + 1}`,
      ),
    ],
    rate: UPDATES_PER_SECOND,
    resetKey: `${seed.seed}|${count}|${separation}|${rate}|${maxEpochs}`,
  });
  const step = index > 0 ? steps[index - 1] : undefined;
  const w: LinearWeights = step ? step.after : [0, 0, 0];
  const errors = misclassified(w, data);
  const ringed = new Set(errors);
  const margin = geometricMargin(w, data);
  const bound = converged ? perceptronMistakeBound(final, data) : Infinity;
  const domain = useMemo(() => planeDomain(data), [data]);
  const errorCurve = useMemo(
    () => [
      { x: 0, y: data.length },
      ...steps.map((s, k) => ({ x: k + 1, y: misclassified(s.after, data).length })),
    ],
    [steps, data],
  );
  const f = (v: number, d = 2) => formatNumber(v, d);
  const point = step ? data[step.index] : undefined;
  const y = point ? signedLabel(point.label) : 0;

  const header =
    step && point
      ? `\\mathbf{w} \\leftarrow \\mathbf{w} + \\eta\\, y\\, \\tilde{\\mathbf{x}} = (${step.before.map((v) => f(v)).join(', ')}) + ${f(rate)} \\cdot (${y}) \\cdot (1, ${f(point.x)}, ${f(point.y)}) = (${w.map((v) => f(v)).join(', ')})`
      : `\\hat{y} = \\operatorname{signo}(w_0 + w_1 x_1 + w_2 x_2), \\qquad \\text{si } y\\, \\mathbf{w}^\\top \\tilde{\\mathbf{x}} \\le 0: \\ \\mathbf{w} \\leftarrow \\mathbf{w} + \\eta\\, y\\, \\tilde{\\mathbf{x}}`;
  const description =
    `Perceptrón con ${count} puntos y separación ${f(separation)}. Actualización ${index} de ${steps.length}` +
    (step ? `, época ${step.epoch}, con el punto ${step.index + 1}` : '') +
    `: quedan ${errors.length} puntos mal clasificados. ` +
    (converged
      ? `El algoritmo convergió en ${epochs} épocas con ${steps.length} actualizaciones; la cota de Novikoff es ${f(bound, 0)}.`
      : `En ${maxEpochs} épocas no encontró una frontera sin errores: las clases no son separables o el límite es corto.`);

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Actualización', value: `${index} de ${steps.length}` },
        { label: 'Época', value: step ? String(step.epoch) : '0' },
        { label: 'Pesos (w₀, w₁, w₂)', value: `(${w.map((v) => f(v)).join(', ')})` },
        {
          label: 'Puntos mal clasificados',
          value: String(errors.length),
          color: DATA_COLORS.negative,
        },
        { label: 'Margen geométrico', value: margin > 0 ? f(margin, 3) : 'sin separar' },
        {
          label: '¿Convergió?',
          value: converged ? `sí, en ${epochs} épocas` : `no en ${maxEpochs} épocas`,
        },
        {
          label: 'Cota de Novikoff (R/γ)²',
          value: Number.isFinite(bound) ? f(bound, 0) : 'no aplica',
        },
      ]}
      legend={[
        { label: 'Clase +1', color: seriesColor(1), shape: 'circle' },
        { label: 'Clase -1', color: seriesColor(0), shape: 'circle' },
        { label: 'Frontera actual', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Frontera antes de la actualización', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Mal clasificado (anillo)', color: DATA_COLORS.text, shape: 'ring' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Frontera y regiones de decisión</p>
          <ClassifierPlane
            points={data}
            domain={domain}
            region={index > 0 ? (px, py) => (w[0] + w[1] * px + w[2] * py > 0 ? 1 : 0) : null}
            lines={[
              ...(step
                ? [{ w: step.before, color: DATA_COLORS.muted, width: 1.5, dashed: true }]
                : []),
              { w, color: DATA_COLORS.text, width: 2.5 },
            ]}
            ringed={ringed}
            focus={step ? step.index : null}
            label={description}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Errores después de cada actualización</p>
          <SeriesChart
            series={[
              {
                points: errorCurve.slice(0, index + 1),
                color: DATA_COLORS.negative,
                width: 1.8,
                step: true,
              },
            ]}
            xDomain={[0, Math.max(1, steps.length)]}
            yDomain={[0, data.length]}
            xLabel="actualización"
            yLabel="mal clasificados"
            label={`Número de puntos mal clasificados después de cada actualización; ahora ${errors.length}.`}
            aspect={0.75}
          />
        </div>
      </div>
    </VizFrame>
  );
}
