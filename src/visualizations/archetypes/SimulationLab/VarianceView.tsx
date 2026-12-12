import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  antitheticEstimate,
  antitheticVariance,
  controlEstimate,
  controlVariance,
  exactMoments,
  integrand,
  INTEGRAND_IDS,
  optimalControl,
  plainEstimate,
  plainVariance,
  sampleVariance,
  stratifiedEstimate,
  stratifiedVariance,
  stratumVariances,
  type IntegrandId,
} from '../../../lib/stochastic/varianceReduction.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import type { ModeConfig } from './schema.ts';
import styles from './SimulationLab.module.css';

type Method = 'antiteticas' | 'control' | 'estratificado';

const REPLICAS_PER_SECOND = 12;
const CURVE_POINTS = 120;

const INTEGRAND_LABELS: Record<IntegrandId, string> = {
  exponencial: 'e^u en (0, 1)',
  'cuarto-de-circulo': 'Cuarto de círculo (π)',
  logaritmo: '1 / (1 + u), da log 2',
  simetrica: '6u(1 - u), simétrica',
  opcion: 'Opción de compra europea',
};

const METHOD_LABELS: Record<Method, string> = {
  antiteticas: 'antitéticas',
  control: 'variable de control',
  estratificado: 'estratificado',
};

interface Replica {
  plain: number;
  improved: number;
  /** Points used by the improved estimator in this replica, for the picture. */
  points: number[];
}

interface VarianceViewProps {
  method: Method;
  config: ModeConfig<Method>;
  title: string;
  seed: number;
}

/**
 * Monte Carlo estimation of theta = E[f(U)] with the same number of
 * evaluations of f, with and without a variance reduction technique. Each
 * step adds one replica of both estimators; the two histograms of estimates
 * share the axis, so the narrower one is visibly the better estimator, and
 * the simulated variances are compared with the exact ones.
 */
export function VarianceView({ method, config, title, seed: initialSeed }: VarianceViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'integrando',
        label: 'Integral que se estima',
        options: INTEGRAND_IDS.map((value) => ({ value, label: INTEGRAND_LABELS[value] })),
        default: config.integrando ?? 'exponencial',
      },
      {
        type: 'number',
        key: 'evaluaciones',
        label: 'Evaluaciones de f por estimación',
        symbol: 'n',
        min: 4,
        max: 200,
        step: method === 'estratificado' ? 4 : 2,
        default: config.evaluaciones ?? 20,
      },
    ],
    [config.integrando, config.evaluaciones, method],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const id = values.integrando as IntegrandId;
  const n = Number(values.evaluaciones);
  const replicas = config.replicas ?? 300;
  const strata = Math.max(2, Math.min(n, config.estratos ?? 4));
  const perStratum = Math.max(1, Math.floor(n / strata));
  const seed = useSeed(initialSeed);
  const item = useMemo(() => integrand(id), [id]);
  const moments = useMemo(() => exactMoments(item), [item]);
  const strataVariances = useMemo(() => stratumVariances(item, strata), [item, strata]);
  const exactPlain = plainVariance(moments, n);
  const exactImproved =
    method === 'antiteticas'
      ? antitheticVariance(moments, n)
      : method === 'control'
        ? controlVariance(moments, n)
        : stratifiedVariance(strataVariances, perStratum);
  const cStar = optimalControl(moments);

  const runs = useMemo(() => {
    const plainRandom = new Random(seed.seed);
    const improvedRandom = new Random(seed.seed + 1);
    return Array.from({ length: replicas }, (): Replica => {
      const plain = plainEstimate(item, n, plainRandom).estimate;
      if (method === 'antiteticas') {
        const result = antitheticEstimate(item, n, improvedRandom);
        return {
          plain,
          improved: result.estimate,
          points: result.points.flatMap((u) => [u, 1 - u]),
        };
      }
      if (method === 'control') {
        const result = controlEstimate(item, n, improvedRandom, cStar);
        return { plain, improved: result.estimate, points: result.points };
      }
      const result = stratifiedEstimate(item, strata, perStratum, improvedRandom);
      return { plain, improved: result.estimate, points: result.points };
    });
  }, [item, n, replicas, method, cStar, strata, perStratum, seed.seed]);

  const { index, playback } = useStepTimeline({
    count: replicas,
    rate: REPLICAS_PER_SECOND,
    resetKey: `${method}|${id}|${n}|${replicas}|${seed.seed}`,
  });
  const shown = runs.slice(0, index);
  const current = shown.at(-1) ?? null;
  const plainEstimates = shown.map((r) => r.plain);
  const improvedEstimates = shown.map((r) => r.improved);
  const simulatedPlain = sampleVariance(plainEstimates);
  const simulatedImproved = sampleVariance(improvedEstimates);
  const spread = 4 * Math.sqrt(exactPlain);
  const domain: [number, number] = [item.exact - spread, item.exact + spread];
  const bins = makeBins(domain[0], domain[1], null);
  const curve = Array.from({ length: CURVE_POINTS + 1 }, (_, k) => {
    const u = (k + 0.5) / (CURVE_POINTS + 1);
    return { x: u, y: item.f(u) };
  });
  const yValues = curve.map((p) => p.y);
  const yLo = Math.min(0, ...yValues);
  const yHi = Math.max(...yValues) * 1.15;
  const f = (v: number, d = 4) => formatNumber(v, d);
  const ratio = exactImproved > 0 ? exactPlain / exactImproved : Number.POSITIVE_INFINITY;

  const header =
    method === 'antiteticas'
      ? `\\operatorname{Var}(\\hat\\theta_{\\text{ant}}) = \\frac{\\sigma^2 + \\operatorname{Cov}(f(U), f(1 - U))}{n} = \\frac{${f(moments.plain)} + (${f(moments.antitheticCov)})}{${n}} = ${f(exactImproved, 5)}`
      : method === 'control'
        ? `\\hat\\theta_c = \\bar f + c^*(\\bar g - \\mathbb{E}[g]),\\ g = ${item.control.tex},\\ c^* = -\\frac{\\operatorname{Cov}(f, g)}{\\operatorname{Var}(g)} = ${f(cStar, 3)},\\ \\operatorname{Var}(\\hat\\theta_c) = ${f(exactImproved, 5)}`
        : `\\operatorname{Var}(\\hat\\theta_{\\text{est}}) = \\frac{1}{K^2 m}\\sum_{k=1}^{K} \\sigma_k^2 = \\frac{${f(strataVariances.reduce((s, v) => s + v, 0))}}{${strata}^2 \\cdot ${perStratum}} = ${f(exactImproved, 5)}`;

  const description =
    `Estimación de ${INTEGRAND_LABELS[id]} con ${n} evaluaciones, método ${METHOD_LABELS[method]}. ` +
    `Réplicas: ${index} de ${replicas}. Varianza simulada del estimador simple ${f(simulatedPlain, 5)} (exacta ${f(exactPlain, 5)}); ` +
    `del estimador ${METHOD_LABELS[method]} ${f(simulatedImproved, 5)} (exacta ${f(exactImproved, 5)}). ` +
    `Factor de reducción exacto ${f(ratio, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Réplicas', value: `${index} de ${replicas}` },
        { label: 'Valor exacto θ', value: f(item.exact) },
        {
          label: 'Varianza del estimador simple: simulada y exacta',
          value: `${f(simulatedPlain, 5)} y ${f(exactPlain, 5)}`,
        },
        {
          label: `Varianza con ${METHOD_LABELS[method]}: simulada y exacta`,
          value: `${f(simulatedImproved, 5)} y ${f(exactImproved, 5)}`,
          color: DATA_COLORS.secondary,
        },
        { label: 'Factor de reducción exacto', value: f(ratio, 2), color: DATA_COLORS.highlight },
        ...(current
          ? [
              {
                label: 'Última réplica: simple y mejorada',
                value: `${f(current.plain)} y ${f(current.improved)}`,
              },
            ]
          : []),
      ]}
      legend={[
        { label: 'f(u)', color: DATA_COLORS.text, shape: 'line' },
        {
          label: `Puntos del estimador con ${METHOD_LABELS[method]}`,
          color: DATA_COLORS.secondary,
          shape: 'circle',
        },
        { label: 'Histogramas de las estimaciones', color: DATA_COLORS.secondary },
        { label: 'Valor exacto', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>
        {`f(u) = ${item.tex.replace(/\\/g, '')} y los puntos de la última réplica`}
      </p>
      <SeriesChart
        series={[
          { points: curve, color: DATA_COLORS.text, width: 2 },
          ...(method === 'control'
            ? [
                {
                  points: curve.map((p) => ({ x: p.x, y: item.control.g(p.x) })),
                  color: DATA_COLORS.tertiary,
                  width: 1.5,
                  dashed: true,
                },
              ]
            : []),
          {
            points: (current?.points ?? []).map((u) => ({ x: u, y: item.f(u) })),
            color: DATA_COLORS.secondary,
            dots: true,
            width: 0,
          },
        ]}
        xDomain={[0, 1]}
        yDomain={[yLo, yHi]}
        label="Función que se integra con los puntos usados en la última réplica"
        xLabel="u"
        yLabel="f(u)"
        aspect={0.35}
        minHeight={170}
      >
        {({ x, y }) =>
          method === 'estratificado' ? (
            <g aria-hidden="true">
              {Array.from({ length: strata - 1 }, (_, k) => (
                <line
                  key={k}
                  x1={x((k + 1) / strata)}
                  x2={x((k + 1) / strata)}
                  y1={y(yLo)}
                  y2={y(yHi)}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="3 3"
                />
              ))}
            </g>
          ) : null
        }
      </SeriesChart>
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Estimaciones simples</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={binValues(plainEstimates, bins)}
            domain={domain}
            label="Histograma de las estimaciones del estimador simple"
            axisLabel="estimación de θ"
            aspect={0.8}
          >
            {({ x, y, box }) => (
              <line
                x1={x(item.exact)}
                x2={x(item.exact)}
                y1={y(0)}
                y2={box.inner.top}
                stroke={DATA_COLORS.highlight}
                strokeDasharray="4 3"
                aria-hidden="true"
              />
            )}
          </DensityHistogram>
        </div>
        <div>
          <p className={styles.panelTitle}>{`Estimaciones con ${METHOD_LABELS[method]}`}</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={binValues(improvedEstimates, bins)}
            domain={domain}
            label={`Histograma de las estimaciones con ${METHOD_LABELS[method]}`}
            axisLabel="estimación de θ"
            aspect={0.8}
          >
            {({ x, y, box }) => (
              <line
                x1={x(item.exact)}
                x2={x(item.exact)}
                y1={y(0)}
                y2={box.inner.top}
                stroke={DATA_COLORS.highlight}
                strokeDasharray="4 3"
                aria-hidden="true"
              />
            )}
          </DensityHistogram>
        </div>
      </div>
    </VizFrame>
  );
}
