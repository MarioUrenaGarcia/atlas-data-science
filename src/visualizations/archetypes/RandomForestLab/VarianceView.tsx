import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CurveChart } from './CurveChart.tsx';
import styles from './RandomForestLab.module.css';
import type { RandomForestConfig } from './schema.ts';

/** Simulated forests used to estimate the variance of the average at each b. */
const REPLICATES = 2000;
const STEPS_PER_SECOND = 3;

interface ViewProps {
  title: string;
  conceptId: string;
  config: RandomForestConfig;
}

/** Variance of the average of b predictions with variance 1 and pairwise correlation rho. */
function averageVariance(rho: number, b: number): number {
  return rho + (1 - rho) / b;
}

/**
 * Variance of an average of correlated predictions. Each simulated forest
 * draws B predictions Z_t = sqrt(rho) W + sqrt(1 - rho) E_t with W and E_t
 * independent standard normals, so every pair has correlation rho and every
 * prediction has variance 1. The dots are the variance of the average of the
 * first b predictions over 2000 simulated forests; the curve is the formula
 * rho + (1 - rho) / b, which never drops below rho.
 */
export function VarianceView({ title, conceptId, config }: ViewProps) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const definitions = useMemo(
    () => [
      {
        type: 'number' as const,
        key: 'rho',
        label: 'Correlación entre árboles',
        symbol: 'ρ',
        min: 0,
        max: 1,
        step: 0.05,
        digits: 2,
        default: config.rho ?? 0.3,
      },
      {
        type: 'number' as const,
        key: 'arboles',
        label: 'Árboles como máximo',
        symbol: 'B',
        min: 5,
        max: 100,
        step: 1,
        digits: 0,
        default: config.arboles ?? 40,
      },
    ],
    [config.rho, config.arboles],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const rho = values.rho ?? 0.3;
  const total = Math.round(values.arboles ?? 40);

  const simulated = useMemo(() => {
    const random = new Random(seed.seed);
    const sums = Array.from({ length: total }, () => 0);
    const squares = Array.from({ length: total }, () => 0);
    const shared = Math.sqrt(rho);
    const own = Math.sqrt(1 - rho);
    for (let r = 0; r < REPLICATES; r += 1) {
      const w = random.normal(0, 1);
      let running = 0;
      for (let b = 0; b < total; b += 1) {
        running += shared * w + own * random.normal(0, 1);
        const average = running / (b + 1);
        sums[b] = (sums[b] ?? 0) + average;
        squares[b] = (squares[b] ?? 0) + average * average;
      }
    }
    return sums.map((sum, b) => {
      const m = sum / REPLICATES;
      return ((squares[b] ?? 0) - REPLICATES * m * m) / (REPLICATES - 1);
    });
  }, [rho, total, seed.seed]);

  const { index, playback } = useStepTimeline({
    count: total - 1,
    labels: Array.from({ length: total }, (_, k) => `b = ${k + 1}`),
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${rho}|${total}`,
  });
  const b = index + 1;
  const theory = averageVariance(rho, b);
  const observed = simulated[b - 1] ?? 0;
  const theoryCurve = Array.from({ length: total }, (_, k) => ({
    x: k + 1,
    y: averageVariance(rho, k + 1),
  }));

  const header =
    `\\operatorname{Var}(\\bar{f}_{${b}}) = \\rho\\sigma^2 + \\frac{1-\\rho}{b}\\sigma^2 = ` +
    `${formatNumber(rho, 2)} + \\frac{${formatNumber(1 - rho, 2)}}{${b}} = ${formatNumber(theory, 3)}`;
  const description =
    `Con correlación ${formatNumber(rho, 2)} entre árboles y varianza 1 por árbol, el promedio de ${b} ` +
    `árboles tiene varianza teórica ${formatNumber(theory, 3)}; en ${REPLICATES} bosques simulados ` +
    `salió ${formatNumber(observed, 3)}. Por muchos árboles que se agreguen, no baja de ${formatNumber(rho, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Árboles promediados', value: String(b) },
        {
          label: 'Varianza teórica del promedio',
          value: formatNumber(theory, 3),
          color: DATA_COLORS.primary,
        },
        {
          label: 'Varianza en los bosques simulados',
          value: formatNumber(observed, 3),
          color: DATA_COLORS.secondary,
        },
        { label: 'Piso ρσ²', value: formatNumber(rho, 3), color: DATA_COLORS.tertiary },
        { label: 'Varianza de un árbol', value: '1' },
      ]}
      legend={[
        { label: 'Fórmula ρσ² + (1 − ρ)σ²/b', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Simulación con 2000 bosques', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Piso ρσ²', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Varianza del promedio de b predicciones correlacionadas',
        columns: ['b', 'fórmula', 'simulación'],
        rows: simulated
          .map((value, k) => [
            k + 1,
            formatNumber(averageVariance(rho, k + 1), 3),
            formatNumber(value, 3),
          ])
          .filter((_, k) => k < 10 || (k + 1) % 10 === 0),
      }}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <CurveChart
        label={description}
        series={[
          {
            key: 'piso',
            points: [
              { x: 1, y: rho },
              { x: total, y: rho },
            ],
            color: DATA_COLORS.tertiary,
            dashed: true,
          },
          { key: 'teoria', points: theoryCurve, color: DATA_COLORS.primary },
          {
            key: 'simulacion',
            points: simulated.slice(0, b).map((value, k) => ({ x: k + 1, y: value })),
            color: DATA_COLORS.secondary,
            dots: true,
          },
        ]}
        xDomain={[1, total]}
        yDomain={[0, 1.05]}
        xLabel="número de árboles promediados, b"
        yLabel="varianza del promedio (σ² = 1)"
        marker={b}
      />
      <p className={styles.caption}>
        Cada punto es la varianza, entre {REPLICATES} bosques simulados, del promedio de los
        primeros b árboles.
      </p>
    </VizFrame>
  );
}
