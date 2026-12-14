import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { knnVote, leaveOneOutErrors, trainingError } from '../../../lib/ml/instance.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { ClassifierPlane } from '../LinearClassifierLab/ClassifierPlane.tsx';
import { multiClassData, planeDomain } from '../LinearClassifierLab/data.ts';
import styles from './InstanceLab.module.css';
import type { ModeConfig } from './schema.ts';

const CLASSES = 3;
const STEPS_PER_SECOND = 1.5;

interface ChoiceViewProps {
  config: ModeConfig<'eleccion-k'>;
  title: string;
  seed: number;
}

/**
 * Choosing k in kNN. Each step uses the next odd k: with k = 1 the regions
 * follow every training point and the training error is zero; with large k
 * they become smooth and eventually ignore the small groups. The leave-one-out
 * error, which classifies each point with the others, estimates the test
 * error and has its minimum at an intermediate k.
 */
export function ChoiceView({ config, title, seed: initialSeed }: ChoiceViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'dispersion',
        label: 'Dispersión de los grupos',
        symbol: 's',
        min: 0.3,
        max: 3,
        step: 0.1,
        digits: 1,
        default: config.dispersion ?? 1.4,
      },
      {
        type: 'number',
        key: 'kMaximo',
        label: 'k máximo',
        symbol: 'k',
        min: 5,
        max: 61,
        step: 2,
        default: config.kMaximo ?? 41,
      },
    ],
    [config.dispersion, config.kMaximo],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const sd = Number(values.dispersion);
  const kMax = Number(values.kMaximo);
  const count = config.puntos ?? 90;
  const seed = useSeed(initialSeed);

  const data = useMemo(
    () => multiClassData(new Random(seed.seed), count, CLASSES, sd),
    [seed.seed, count, sd],
  );
  const ks = useMemo(
    () => Array.from({ length: Math.floor((kMax + 1) / 2) }, (_, i) => 2 * i + 1),
    [kMax],
  );
  const curves = useMemo(
    () => ({
      loo: leaveOneOutErrors(data, ks, CLASSES),
      train: ks.map((k) => trainingError(data, k, CLASSES)),
    }),
    [data, ks],
  );
  const { index, playback } = useStepTimeline({
    count: ks.length - 1,
    labels: ks.map((k) => `k = ${k}`),
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${count}|${sd}|${kMax}`,
  });
  const k = ks[index] ?? 1;
  const loo = curves.loo[index] ?? 0;
  const train = curves.train[index] ?? 0;
  const bestIndex = curves.loo.indexOf(Math.min(...curves.loo));
  const bestK = ks[bestIndex] ?? 1;
  const domain = useMemo(() => planeDomain(data), [data]);
  const f = (v: number, d = 3) => formatNumber(v, d);

  const header = `\\widehat{\\text{Err}}_{\\text{LOO}}(k) = \\frac{1}{n}\\sum_{i=1}^{n} \\mathbf{1}\\{\\hat{y}_{-i}(\\mathbf{x}_i) \\ne y_i\\}, \\qquad k = ${k}: \\ ${f(loo)}, \\qquad \\text{mínimo en } k = ${bestK}`;
  const description =
    `kNN con k = ${k} sobre ${count} puntos. Error de entrenamiento ${f(train)} y error de dejar uno fuera ${f(loo)}. ` +
    `El menor error de dejar uno fuera, ${f(curves.loo[bestIndex] ?? 0)}, se alcanza con k = ${bestK}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'k', value: String(k) },
        { label: 'Error de entrenamiento', value: f(train), color: DATA_COLORS.secondary },
        { label: 'Error de dejar uno fuera', value: f(loo), color: DATA_COLORS.primary },
        {
          label: 'Mejor k por dejar uno fuera',
          value: String(bestK),
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        ...Array.from({ length: CLASSES }, (_, c) => ({
          label: `Clase ${c + 1}`,
          color: seriesColor(c),
          shape: 'circle' as const,
        })),
        { label: 'Error de dejar uno fuera', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Error de entrenamiento', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Regiones de kNN con k = {k}</p>
          <ClassifierPlane
            points={data}
            domain={domain}
            region={(px, py) => knnVote(data, { x: px, y: py }, k, CLASSES).winner}
            regionStrength={() => 0.7}
            label={description}
            equalAspect
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Errores contra k</p>
          <SeriesChart
            series={[
              {
                points: ks.slice(0, index + 1).map((kk, i) => ({ x: kk, y: curves.loo[i] ?? 0 })),
                color: DATA_COLORS.primary,
                width: 2,
                dots: true,
              },
              {
                points: ks.slice(0, index + 1).map((kk, i) => ({ x: kk, y: curves.train[i] ?? 0 })),
                color: DATA_COLORS.secondary,
                width: 1.6,
                dashed: true,
              },
            ]}
            xDomain={[1, kMax]}
            yDomain={[0, Math.max(0.1, ...curves.loo, ...curves.train) * 1.15]}
            xLabel="k"
            yLabel="error"
            label={`Error de entrenamiento y de dejar uno fuera contra k; el mínimo está en k = ${bestK}.`}
            aspect={0.75}
          />
        </div>
      </div>
    </VizFrame>
  );
}
