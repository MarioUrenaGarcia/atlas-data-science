import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  linearScore,
  softmax,
  softmaxLoss,
  softmaxPredict,
  softmaxProbabilities,
  softmaxStep,
  type LinearWeights,
  type SoftmaxModel,
} from '../../../lib/ml/linear.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { RowBars } from '../MarkovAnalysis/RowBars.tsx';
import { ClassifierPlane } from './ClassifierPlane.tsx';
import { accuracy, multiClassData, planeDomain } from './data.ts';
import styles from './LinearClassifierLab.module.css';
import type { ModeConfig } from './schema.ts';

const TARGET_SECONDS = 12;
const RATE = 0.5;
/** Point whose class probabilities are shown, between the groups. */
const QUERY = { x: 0.3, y: 0.2 };

interface SoftmaxViewProps {
  config: ModeConfig<'softmax'>;
  title: string;
  seed: number;
}

/**
 * Multinomial logistic regression with the softmax function. Each class has
 * its own linear score; the softmax turns the scores into probabilities that
 * add up to one. The regions show the most probable class, shaded by its
 * probability, while gradient descent on the cross entropy runs one step per
 * animation step. The bars show the probabilities at one point, and the
 * temperature control divides the scores to sharpen or flatten them.
 */
export function SoftmaxView({ config, title, seed: initialSeed }: SoftmaxViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'temperatura',
        label: 'Temperatura',
        symbol: 'T',
        min: 0.1,
        max: 5,
        step: 0.1,
        digits: 1,
        default: config.temperatura ?? 1,
      },
      {
        type: 'number',
        key: 'dispersion',
        label: 'Dispersión de los grupos',
        symbol: 's',
        min: 0.3,
        max: 3,
        step: 0.1,
        digits: 1,
        default: config.dispersion ?? 1,
      },
    ],
    [config.temperatura, config.dispersion],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const temperature = Number(values.temperatura);
  const sd = Number(values.dispersion);
  const classes = config.clases ?? 3;
  const count = config.puntos ?? 120;
  const iterations = config.iteraciones ?? 120;
  const seed = useSeed(initialSeed);

  const data = useMemo(
    () => multiClassData(new Random(seed.seed), count, classes, sd),
    [seed.seed, count, classes, sd],
  );
  const models = useMemo(() => {
    const list: SoftmaxModel[] = [Array.from({ length: classes }, (): LinearWeights => [0, 0, 0])];
    for (let k = 0; k < iterations; k += 1)
      list.push(softmaxStep(list[k] ?? list[0] ?? [], data, RATE));
    return list;
  }, [data, classes, iterations]);

  const { index, playback } = useStepTimeline({
    count: iterations,
    rate: Math.max(2, iterations / TARGET_SECONDS),
    resetKey: `${seed.seed}|${count}|${classes}|${sd}|${iterations}`,
  });
  const model = models[index] ?? models[0] ?? [];
  const loss = softmaxLoss(model, data);
  const acc = accuracy(data, (p) => softmaxPredict(model, p));
  const scores = model.map((w) => linearScore(w, QUERY));
  const probs = softmax(scores.map((z) => z / temperature));
  const plain = softmax(scores);
  const errors = new Set(data.flatMap((p, i) => (softmaxPredict(model, p) === p.label ? [] : [i])));
  const domain = useMemo(() => planeDomain(data), [data]);
  const flat = index === 0;
  const f = (v: number, d = 3) => formatNumber(v, d);

  const header = `P(Y = k \\mid \\mathbf{x}) = \\frac{e^{z_k / T}}{\\sum_j e^{z_j / T}}, \\qquad z = (${scores.map((z) => f(z, 2)).join(', ')}), \\quad T = ${f(temperature, 1)}: \\ p = (${probs.map((p) => f(p, 3)).join(', ')})`;
  const description =
    `Regresión logística multinomial con ${classes} clases, iteración ${index} de ${iterations}. ` +
    `Entropía cruzada ${f(loss)} y exactitud ${f(acc * 100, 1)} %. En el punto (${QUERY.x}, ${QUERY.y}) las probabilidades con temperatura ${f(temperature, 1)} son ${probs.map((p) => f(p, 3)).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Iteración', value: `${index} de ${iterations}` },
        { label: 'Entropía cruzada media', value: f(loss), color: DATA_COLORS.highlight },
        { label: 'Exactitud', value: `${f(acc * 100, 1)} %` },
        { label: 'Puntajes zₖ en el punto marcado', value: scores.map((z) => f(z, 2)).join(', ') },
        { label: 'Probabilidades con T', value: probs.map((p) => f(p, 3)).join(', ') },
        {
          label: 'Suma de probabilidades',
          value: f(
            probs.reduce((a, b) => a + b, 0),
            3,
          ),
        },
      ]}
      legend={[
        ...Array.from({ length: classes }, (_, k) => ({
          label: `Clase ${k + 1}`,
          color: seriesColor(k),
          shape: 'circle' as const,
        })),
        { label: 'Punto marcado', color: DATA_COLORS.text, shape: 'ring' as const },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Clase más probable, sombreada por su probabilidad</p>
          <ClassifierPlane
            points={data}
            domain={domain}
            region={flat ? null : (px, py) => softmaxPredict(model, { x: px, y: py })}
            regionStrength={(px, py) => {
              const p = softmaxProbabilities(model, { x: px, y: py });
              return (Math.max(...p) - 1 / classes) / (1 - 1 / classes);
            }}
            ringed={errors}
            label={description}
          >
            {({ x, y }) => (
              <circle
                cx={x(QUERY.x)}
                cy={y(QUERY.y)}
                r={8}
                fill="none"
                stroke={DATA_COLORS.text}
                strokeWidth={2.5}
              />
            )}
          </ClassifierPlane>
        </div>
        <div>
          <p className={styles.panelTitle}>Probabilidades en el punto marcado</p>
          <RowBars
            rowLabels={[`T = ${f(temperature, 1)}`]}
            rows={[probs]}
            reference={plain}
            referenceLabel="T = 1"
            label={`Probabilidades de cada clase en el punto marcado con temperatura ${f(temperature, 1)} y con temperatura 1.`}
          />
        </div>
      </div>
    </VizFrame>
  );
}
