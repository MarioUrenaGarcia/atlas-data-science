import { useMemo } from 'react';
import { fitLogistic, logisticProbability } from '../../../lib/ml/classifiers.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  oneVsOne,
  oneVsOneVotes,
  oneVsRest,
  oneVsRestPredict,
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
import { ClassifierPlane, type PlaneLine } from './ClassifierPlane.tsx';
import { accuracy, multiClassData, planeDomain } from './data.ts';
import styles from './LinearClassifierLab.module.css';
import type { ModeConfig } from './schema.ts';

const FIT_STEPS = 1500;
const FIT_RATE = 0.5;
const STEPS_PER_SECOND = 0.8;
/** Shading of cells where the binary models disagree. */
const AMBIGUOUS_STRENGTH = 0.25;
const AREA_SAMPLES = 60;

type Strategy = 'uno-contra-todos' | 'uno-contra-uno';

const STRATEGY_LABELS: Record<Strategy, string> = {
  'uno-contra-todos': 'Uno contra todos',
  'uno-contra-uno': 'Uno contra uno',
};

interface Binary {
  /** Name shown in the step list. */
  name: string;
  w: LinearWeights;
  /** Classes on the positive and negative side; negative is null for "the rest". */
  positive: number;
  negative: number | null;
}

interface MulticlassViewProps {
  config: ModeConfig<'multiclase'>;
  title: string;
  seed: number;
}

/**
 * Multiclass classification with binary linear models. One against the rest
 * trains K models, each separating one class from all others, and predicts the
 * class whose model is most confident; one against one trains a model for
 * every pair and lets them vote. The animation adds one binary model per step
 * and ends with the combined regions, where the cells in which the binary
 * decisions conflict are drawn faint.
 */
export function MulticlassView({ config, title, seed: initialSeed }: MulticlassViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'estrategia',
        label: 'Estrategia',
        options: (['uno-contra-todos', 'uno-contra-uno'] as const).map((value) => ({
          value,
          label: STRATEGY_LABELS[value],
        })),
        default: config.estrategia ?? 'uno-contra-todos',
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
    [config.estrategia, config.dispersion],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const strategy = values.estrategia as Strategy;
  const sd = Number(values.dispersion);
  const classes = config.clases ?? 3;
  const count = config.puntos ?? 120;
  const seed = useSeed(initialSeed);

  const data = useMemo(
    () => multiClassData(new Random(seed.seed), count, classes, sd),
    [seed.seed, count, classes, sd],
  );
  const fit = useMemo(() => {
    const train = (binary: typeof data) => fitLogistic(binary, FIT_STEPS, FIT_RATE);
    const rest = oneVsRest(data, classes, train);
    const pairs = oneVsOne(data, classes, train);
    return { rest, pairs };
  }, [data, classes]);
  const binaries: Binary[] =
    strategy === 'uno-contra-todos'
      ? fit.rest.map((m, k) => ({
          name: `Clase ${k + 1} contra el resto`,
          w: m.w,
          positive: k,
          negative: null,
        }))
      : fit.pairs.map((pair) => ({
          name: `Clase ${pair.a + 1} contra clase ${pair.b + 1}`,
          w: pair.model.w,
          positive: pair.a,
          negative: pair.b,
        }));

  const { index, playback } = useStepTimeline({
    count: binaries.length + 1,
    labels: ['Datos', ...binaries.map((b) => b.name), 'Combinación de los modelos'],
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${count}|${classes}|${sd}|${strategy}`,
  });
  const combined = index > binaries.length;
  const current = index > 0 && !combined ? binaries[index - 1] : undefined;

  const predict = (p: { x: number; y: number }) =>
    strategy === 'uno-contra-todos'
      ? oneVsRestPredict(fit.rest, p)
      : oneVsOneVotes(fit.pairs, classes, p).winner;
  const ambiguous = (p: { x: number; y: number }) => {
    if (strategy === 'uno-contra-todos') {
      const positives = fit.rest.filter((m) => logisticProbability(m, p) >= 0.5).length;
      return positives !== 1;
    }
    const { votes } = oneVsOneVotes(fit.pairs, classes, p);
    const top = Math.max(...votes);
    return votes.filter((v) => v === top).length > 1;
  };
  const domain = useMemo(() => planeDomain(data), [data]);
  const area = (() => {
    let amb = 0;
    for (let i = 0; i < AREA_SAMPLES; i += 1) {
      for (let j = 0; j < AREA_SAMPLES; j += 1) {
        const p = {
          x: domain.x[0] + ((i + 0.5) / AREA_SAMPLES) * (domain.x[1] - domain.x[0]),
          y: domain.y[0] + ((j + 0.5) / AREA_SAMPLES) * (domain.y[1] - domain.y[0]),
        };
        if (ambiguous(p)) amb += 1;
      }
    }
    return amb / (AREA_SAMPLES * AREA_SAMPLES);
  })();
  const acc = accuracy(data, predict);
  const errors = new Set(data.flatMap((p, i) => (combined && predict(p) !== p.label ? [i] : [])));
  const f = (v: number, d = 3) => formatNumber(v, d);

  const lines: PlaneLine[] = binaries.slice(0, combined ? binaries.length : index).map((b, k) => ({
    w: b.w,
    color: combined || k < index - 1 ? DATA_COLORS.muted : DATA_COLORS.text,
    width: combined || k < index - 1 ? 1.2 : 2.5,
    dashed: !combined && k < index - 1,
  }));
  const region = combined
    ? (px: number, py: number) => predict({ x: px, y: py })
    : current
      ? (px: number, py: number) => {
          const positive = current.w[0] + current.w[1] * px + current.w[2] * py >= 0;
          if (positive) return current.positive;
          return current.negative;
        }
      : null;
  const strength = combined
    ? (px: number, py: number) => (ambiguous({ x: px, y: py }) ? AMBIGUOUS_STRENGTH : 1)
    : null;
  const used = current
    ? data.filter(
        (p) =>
          current.negative === null || p.label === current.positive || p.label === current.negative,
      ).length
    : 0;

  const header =
    strategy === 'uno-contra-todos'
      ? `\\hat{y} = \\arg\\max_k\\, P_k(\\mathbf{x}), \\qquad P_k = \\sigma(\\mathbf{w}_k^\\top \\tilde{\\mathbf{x}}): \\ ${classes} \\text{ modelos}`
      : `\\hat{y} = \\arg\\max_k\\, \\#\\{\\text{votos para } k\\}: \\ \\tbinom{${classes}}{2} = ${(classes * (classes - 1)) / 2} \\text{ modelos}`;
  const description =
    `${STRATEGY_LABELS[strategy]} con ${classes} clases. ` +
    (combined
      ? `Combinando los ${binaries.length} modelos binarios, la exactitud es ${f(acc * 100, 1)} % y el ${f(area * 100, 1)} % del plano queda en zonas donde los modelos no coinciden.`
      : current
        ? `Modelo ${index} de ${binaries.length}: ${current.name}, entrenado con ${used} puntos.`
        : 'Datos de entrenamiento.');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Modelos binarios', value: String(binaries.length) },
        { label: 'Paso', value: combined ? 'combinación' : current ? current.name : 'datos' },
        ...(current ? [{ label: 'Puntos usados por este modelo', value: String(used) }] : []),
        { label: 'Exactitud combinada', value: `${f(acc * 100, 1)} %`, color: DATA_COLORS.primary },
        {
          label: 'Fracción del plano en conflicto',
          value: `${f(area * 100, 1)} %`,
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        ...Array.from({ length: classes }, (_, k) => ({
          label: `Clase ${k + 1}`,
          color: seriesColor(k),
          shape: 'circle' as const,
        })),
        { label: 'Frontera del modelo actual', color: DATA_COLORS.text, shape: 'line' },
        { label: 'Fronteras anteriores', color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>
        {combined
          ? 'Regiones combinadas; las tenues son zonas en conflicto'
          : current
            ? current.name
            : 'Datos'}
      </p>
      <ClassifierPlane
        points={data}
        domain={domain}
        region={region}
        regionStrength={strength}
        lines={lines}
        ringed={errors}
        label={description}
      />
    </VizFrame>
  );
}
