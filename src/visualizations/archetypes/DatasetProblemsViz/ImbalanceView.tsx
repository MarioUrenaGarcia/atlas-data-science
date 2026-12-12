import { useMemo, useState } from 'react';
import { twoClasses } from '../../../lib/dataprep/shift.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ScatterFrame } from '../../shared/ScatterCharts.tsx';
import { evaluate, fitPlane } from './classifier.ts';

const N = 400;
const TEST = 4000;
const POINTS_PER_SECOND = 60;
const MIN_POINTS = 40;
const DOMAIN: [number, number] = [-4.5, 4.5];

/**
 * Transactions with a rare positive class. A logistic classifier fitted on
 * them places its boundary deep inside the minority cloud: accuracy looks
 * excellent while most positives are missed, and the trivial rule "always
 * negative" scores almost the same.
 */
export function ImbalanceView({
  title,
  share,
  separation,
  seed: seed0,
}: {
  title: string;
  share: number;
  separation: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'p',
      label: 'Proporción de la clase minoritaria',
      min: 0.01,
      max: 0.5,
      step: 0.01,
      default: share,
      symbol: 'π',
      digits: 2,
    },
    {
      type: 'number',
      key: 'sep',
      label: 'Separación entre clases',
      min: 0.5,
      max: 4,
      step: 0.1,
      default: separation,
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const p = Number(parameters.values.p);
  const sep = Number(parameters.values.sep);
  const seed = useSeed(seed0);
  const { train, test } = useMemo(() => {
    const random = new Random(seed.seed);
    const nPos = Math.max(2, Math.round(N * p));
    const all = random.shuffle(twoClasses(nPos, N - nPos, sep, random));
    const nPosTest = Math.round(TEST * p);
    return { train: all, test: twoClasses(nPosTest, TEST - nPosTest, sep, random) };
  }, [p, sep, seed.seed]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${p}|${sep}|${run}`, () =>
    reducedMotion ? N : MIN_POINTS,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(N, v + 1)),
    stepMany: (count) => update((v) => Math.min(N, v + count)),
    reset: () => setRun((v) => v + 1),
    rate: POINTS_PER_SECOND,
    done: shown >= N,
  });
  const visible = train.slice(0, shown);
  const model = useMemo(() => fitPlane(visible), [visible]);
  const m = evaluate(model, test);
  const trivial = 1 - p;
  const g = (v: number) => (Number.isFinite(v) ? formatNumber(v, 3) : 'no definida');
  const header = `\\text{exactitud} = ${g(m.accuracy)}\\ \\text{frente a}\\ 1 - \\pi = ${g(trivial)};\\quad \\text{sensibilidad} = ${g(m.recall)}`;
  const description =
    `${shown} transacciones de entrenamiento con ${formatNumber(p * 100, 0)} % de positivos. En prueba: exactitud ${g(m.accuracy)}, ` +
    `sensibilidad ${g(m.recall)}, exactitud balanceada ${g(m.balancedAccuracy)}. Siempre decir "negativo" daría exactitud ${g(trivial)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Exactitud del modelo', value: g(m.accuracy) },
        { label: 'Exactitud de decir siempre negativo', value: g(trivial) },
        {
          label: 'Sensibilidad (positivos detectados)',
          value: g(m.recall),
          color: DATA_COLORS.highlight,
        },
        { label: 'Precisión', value: g(m.precision) },
        { label: 'Exactitud balanceada', value: g(m.balancedAccuracy) },
      ]}
      legend={[
        { label: 'Clase mayoritaria (legítima)', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Clase minoritaria (fraude)', color: DATA_COLORS.negative, shape: 'circle' },
        { label: 'Frontera de decisión', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ScatterFrame
        xDomain={DOMAIN}
        yDomain={DOMAIN}
        xLabel="Variable 1 (estandarizada)"
        yLabel="Variable 2 (estandarizada)"
        label={description}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {visible.map((pt, i) => (
              <circle
                key={i}
                cx={x(pt.x)}
                cy={y(pt.y)}
                r={pt.label ? 4.5 : 3}
                fill={pt.label ? DATA_COLORS.negative : DATA_COLORS.neutral}
                fillOpacity={pt.label ? 0.9 : 0.45}
              />
            ))}
            <line
              x1={x(DOMAIN[0])}
              y1={y(model.boundaryAt(DOMAIN[0]))}
              x2={x(DOMAIN[1])}
              y2={y(model.boundaryAt(DOMAIN[1]))}
              stroke={DATA_COLORS.highlight}
              strokeWidth={2.5}
            />
          </g>
        )}
      </ScatterFrame>
    </VizFrame>
  );
}
