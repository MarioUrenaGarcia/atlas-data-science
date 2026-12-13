import { useMemo, useState } from 'react';
import {
  oversample,
  smote,
  twoClasses,
  undersample,
  type LabeledPoint,
} from '../../../lib/dataprep/shift.ts';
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
import { RESAMPLE_METHODS, type ResampleMethod } from './schema.ts';

const N = 300;
const TEST = 4000;
const STEPS = 30;
const STEPS_PER_SECOND = 8;
const SEPARATION = 2.2;
const DOMAIN: [number, number] = [-4.5, 4.5];

const METHOD_NAMES: Record<ResampleMethod, string> = {
  ninguno: 'Sin ajuste',
  submuestreo: 'Submuestreo de la mayoritaria',
  sobremuestreo: 'Sobremuestreo de la minoritaria',
  smote: 'SMOTE',
  pesos: 'Pesos de clase',
};

interface ResampleViewProps {
  title: string;
  method: ResampleMethod;
  share: number;
  weight: number;
  neighbors: number;
  seed: number;
}

/**
 * The same imbalanced training set is rebalanced step by step: majority
 * points removed, minority points duplicated or interpolated, or minority
 * errors made more expensive. The boundary moves from the dashed original
 * toward the majority class, trading precision for recall.
 */
export function ResampleView(props: ResampleViewProps) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'metodo',
      label: 'Método',
      options: RESAMPLE_METHODS.map((m) => ({ value: m, label: METHOD_NAMES[m] })),
      default: props.method,
    },
    {
      type: 'number',
      key: 'p',
      label: 'Proporción de la clase minoritaria',
      min: 0.02,
      max: 0.5,
      step: 0.01,
      default: props.share,
      symbol: 'π',
      digits: 2,
    },
    {
      type: 'number',
      key: 'peso',
      label: 'Peso de la clase minoritaria',
      min: 1,
      max: 30,
      step: 1,
      default: props.weight,
      symbol: 'w',
      shownWhen: { key: 'metodo', values: ['pesos'] },
    },
    {
      type: 'number',
      key: 'vecinos',
      label: 'Vecinos considerados por SMOTE',
      min: 1,
      max: 10,
      step: 1,
      default: props.neighbors,
      symbol: 'k',
      shownWhen: { key: 'metodo', values: ['smote'] },
    },
  ];
  const parameters = useParameters(definitions);
  const method = String(parameters.values.metodo) as ResampleMethod;
  const p = Number(parameters.values.p);
  const w = Number(parameters.values.peso);
  const k = Number(parameters.values.vecinos);
  const seed = useSeed(props.seed);
  const base = useMemo(() => {
    const random = new Random(seed.seed);
    const nPos = Math.max(3, Math.round(N * p));
    const train = twoClasses(nPos, N - nPos, SEPARATION, random);
    const nPosTest = Math.round(TEST * p);
    const test = twoClasses(nPosTest, TEST - nPosTest, SEPARATION, random);
    const nMinor = train.filter((pt) => pt.label === 1).length;
    const nMajor = train.length - nMinor;
    return {
      train,
      test,
      nMinor,
      nMajor,
      under: undersample(train, nMinor, new Random(seed.seed + 1)),
      over: oversample(train, nMajor, new Random(seed.seed + 2)),
      synthetic: smote(train, nMajor - nMinor, k, new Random(seed.seed + 3)),
    };
  }, [p, seed.seed, k]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [step, update] = useResettableState<number>(
    `${seed.seed}|${p}|${method}|${w}|${k}|${run}`,
    () => (reducedMotion ? STEPS : 0),
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(STEPS, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= STEPS,
  });
  const t = step / STEPS;
  const original = useMemo(() => fitPlane(base.train), [base]);
  const minority = base.train.filter((pt) => pt.label === 1);
  const majority = base.train.filter((pt) => pt.label === 0);
  let current: LabeledPoint[] = base.train;
  let weights: number[] | undefined;
  let synthShown = base.synthetic.slice(0, 0);
  if (method === 'submuestreo') {
    const keep = new Set(base.under.filter((pt) => pt.label === 0));
    const drop = majority.filter((pt) => !keep.has(pt));
    const dropped = new Set(drop.slice(0, Math.round(drop.length * t)));
    current = base.train.filter((pt) => !dropped.has(pt));
  } else if (method === 'sobremuestreo') {
    const extra = base.over.slice(base.train.length);
    current = [...base.train, ...extra.slice(0, Math.round(extra.length * t))];
  } else if (method === 'smote') {
    synthShown = base.synthetic.slice(0, Math.round(base.synthetic.length * t));
    current = [...base.train, ...synthShown];
  } else if (method === 'pesos') {
    const wt = 1 + (w - 1) * t;
    weights = base.train.map((pt) => (pt.label === 1 ? wt : 1));
  }
  const model = method === 'ninguno' ? original : fitPlane(current, weights);
  const before = evaluate(original, base.test);
  const after = evaluate(model, base.test);
  const nMinorNow = current.filter((pt) => pt.label === 1).length;
  const nMajorNow = current.length - nMinorNow;
  const g = (v: number) => (Number.isFinite(v) ? formatNumber(v, 3) : 'no definida');
  const header =
    method === 'pesos'
      ? `L = -\\sum_i w_{y_i}\\left[y_i \\log \\hat{p}_i + (1 - y_i)\\log(1 - \\hat{p}_i)\\right],\\quad w_1 = ${formatNumber(1 + (w - 1) * t, 1)},\\ w_0 = 1`
      : method === 'smote'
        ? `\\mathbf{x}_{\\text{nuevo}} = \\mathbf{x}_i + u\\,(\\mathbf{x}_{\\text{vecino}} - \\mathbf{x}_i),\\ u \\sim U(0, 1):\\quad ${synthShown.length} \\text{ sintéticos}`
        : `n_{\\text{minoritaria}} : n_{\\text{mayoritaria}} = ${nMinorNow} : ${nMajorNow}`;
  const description =
    `${METHOD_NAMES[method]} con ${formatNumber(p * 100, 0)} % de positivos. Conjunto de entrenamiento actual: ${nMinorNow} positivos y ${nMajorNow} negativos. ` +
    `En prueba, sensibilidad ${g(before.recall)} antes y ${g(after.recall)} después; precisión ${g(before.precision)} antes y ${g(after.precision)} después.`;

  return (
    <VizFrame
      title={props.title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Positivos y negativos para entrenar', value: `${nMinorNow} y ${nMajorNow}` },
        {
          label: 'Sensibilidad antes y después',
          value: `${g(before.recall)} y ${g(after.recall)}`,
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Precisión antes y después',
          value: `${g(before.precision)} y ${g(after.precision)}`,
        },
        {
          label: 'Exactitud balanceada antes y después',
          value: `${g(before.balancedAccuracy)} y ${g(after.balancedAccuracy)}`,
        },
      ]}
      legend={[
        { label: 'Negativo', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Positivo', color: DATA_COLORS.negative, shape: 'circle' },
        ...(method === 'smote'
          ? [
              {
                label: 'Positivo sintético',
                color: DATA_COLORS.highlight,
                shape: 'circle' as const,
              },
            ]
          : []),
        ...(method === 'sobremuestreo'
          ? [
              {
                label: 'Positivo duplicado (anillo)',
                color: DATA_COLORS.negative,
                shape: 'circle' as const,
              },
            ]
          : []),
        { label: 'Frontera original', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Frontera actual', color: DATA_COLORS.highlight, shape: 'line' },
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
        {({ x, y }) => {
          const shownSet = new Set(current);
          return (
            <g aria-hidden="true">
              {majority.map((pt, i) => (
                <circle
                  key={`n${i}`}
                  cx={x(pt.x)}
                  cy={y(pt.y)}
                  r={3}
                  fill={DATA_COLORS.neutral}
                  fillOpacity={shownSet.has(pt) ? 0.45 : 0.08}
                />
              ))}
              {method === 'smote' &&
                synthShown.map((s, i) => {
                  const a = minority[s.from];
                  const b = minority[s.to];
                  return a && b ? (
                    <line
                      key={`l${i}`}
                      x1={x(a.x)}
                      y1={y(a.y)}
                      x2={x(b.x)}
                      y2={y(b.y)}
                      stroke={DATA_COLORS.highlight}
                      strokeOpacity={0.35}
                    />
                  ) : null;
                })}
              {minority.map((pt, i) => (
                <circle
                  key={`p${i}`}
                  cx={x(pt.x)}
                  cy={y(pt.y)}
                  r={method === 'pesos' ? 3 + 3 * t * Math.min(1, (w - 1) / 20) : 4.5}
                  fill={DATA_COLORS.negative}
                />
              ))}
              {method === 'sobremuestreo' &&
                current
                  .slice(base.train.length)
                  .map((pt, i) => (
                    <circle
                      key={`d${i}`}
                      cx={x(pt.x)}
                      cy={y(pt.y)}
                      r={7}
                      fill="none"
                      stroke={DATA_COLORS.negative}
                      strokeOpacity={0.5}
                    />
                  ))}
              {method === 'smote' &&
                synthShown.map((s, i) => (
                  <circle
                    key={`s${i}`}
                    cx={x(s.x)}
                    cy={y(s.y)}
                    r={3.5}
                    fill={DATA_COLORS.highlight}
                  />
                ))}
              <line
                x1={x(DOMAIN[0])}
                y1={y(original.boundaryAt(DOMAIN[0]))}
                x2={x(DOMAIN[1])}
                y2={y(original.boundaryAt(DOMAIN[1]))}
                stroke={DATA_COLORS.muted}
                strokeWidth={2}
                strokeDasharray="6 4"
              />
              <line
                x1={x(DOMAIN[0])}
                y1={y(model.boundaryAt(DOMAIN[0]))}
                x2={x(DOMAIN[1])}
                y2={y(model.boundaryAt(DOMAIN[1]))}
                stroke={DATA_COLORS.highlight}
                strokeWidth={2.5}
              />
            </g>
          );
        }}
      </ScatterFrame>
    </VizFrame>
  );
}
