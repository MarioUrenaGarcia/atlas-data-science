import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  doobL2Bound,
  doobMaximalBound,
  walkExpectedPositivePart,
  walkMaximumTail,
  walkMaximumTailCurve,
} from '../../../lib/stochastic/martingales.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { MartingaleCanvas } from './MartingaleCanvas.tsx';
import styles from './MartingaleLab.module.css';
import type { ModeConfig } from './schema.ts';
import { useReveal } from './useReveal.ts';

const SPREAD = 3.2;

interface MaximalViewProps {
  title: string;
  config: ModeConfig<'maximal'>;
  seed: number;
}

/**
 * Doob's maximal inequalities on symmetric simple walks. In the maximal
 * form, the paths whose running maximum has reached lambda change color and
 * the share of them is compared with the exact probability (reflection
 * principle) and with the bound E[S_n^+] / lambda. In the L2 form the mean
 * of the squared running maximum is compared with 4 E[S_n^2].
 */
export function MaximalView({ title, config, seed: initialSeed }: MaximalViewProps) {
  const l2 = config.desigualdad === 'l2';
  const definitions = useMemo(
    () =>
      [
        {
          type: 'number' as const,
          key: 'lambda',
          label: 'Nivel',
          symbol: 'λ',
          min: 1,
          max: 60,
          step: 1,
          default: config.lambda ?? 15,
        },
        {
          type: 'number' as const,
          key: 'pasos',
          label: 'Pasos',
          symbol: 'n',
          min: 10,
          max: 1000,
          step: 10,
          default: config.pasos ?? 100,
        },
        {
          type: 'number' as const,
          key: 'trayectorias',
          label: 'Trayectorias',
          symbol: 'K',
          min: 10,
          max: 400,
          step: 10,
          default: config.trayectorias ?? 300,
        },
      ].filter((definition) => !(l2 && definition.key === 'lambda')),
    [l2, config.lambda, config.pasos, config.trayectorias],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const lambda = values.lambda ?? 15;
  const steps = values.pasos ?? 100;
  const count = values.trayectorias ?? 300;
  const seed = useSeed(initialSeed);

  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => {
      const path = new Float64Array(steps + 1);
      for (let n = 1; n <= steps; n += 1) {
        path[n] = (path[n - 1] ?? 0) + (random.bernoulli(0.5) ? 1 : -1);
      }
      return path;
    });
  }, [seed.seed, count, steps]);
  const crossings = useMemo(
    () =>
      paths.map((path) => {
        const index = path.findIndex((value) => value >= lambda);
        return index < 0 ? null : index;
      }),
    [paths, lambda],
  );
  // Mean over paths of max_{k <= n} S_k^2 for every n.
  const meanSquaredMax = useMemo(() => {
    const result = new Float64Array(steps + 1);
    for (const path of paths) {
      let best = 0;
      for (let n = 0; n <= steps; n += 1) {
        best = Math.max(best, (path[n] ?? 0) ** 2);
        result[n] = (result[n] ?? 0) + best / paths.length;
      }
    }
    return result;
  }, [paths, steps]);
  const { revealed, playback } = useReveal(`${seed.seed}|${steps}|${count}|${l2}`, steps + 1);
  const n = revealed - 1;

  const crossed = crossings.filter((index) => index !== null && index <= n).length;
  const share = crossed / Math.max(1, count);
  const positivePart = walkExpectedPositivePart(n);
  const exact = walkMaximumTail(n, lambda);
  const bound = doobMaximalBound(positivePart, lambda);
  const colors = crossings.map((index) =>
    index !== null && index <= n ? DATA_COLORS.highlight : null,
  );

  const spread = Math.ceil(SPREAD * Math.sqrt(steps));
  const yDomain: [number, number] = [-spread, spread];
  const references = useMemo(
    () =>
      l2
        ? [{ value: 0, color: DATA_COLORS.muted, dashed: true }]
        : [
            { value: lambda, color: DATA_COLORS.negative, label: `λ = ${lambda}` },
            { value: 0, color: DATA_COLORS.muted, dashed: true },
          ],
    [l2, lambda],
  );

  // Tail curves as a function of the level, at the current time.
  const lambdaMax = Math.max(lambda + 2, spread);
  const tailSeries = useMemo(() => {
    const levels = Array.from({ length: lambdaMax }, (_, k) => k + 1);
    const ePlus = walkExpectedPositivePart(n);
    const exactCurve = walkMaximumTailCurve(n, lambdaMax);
    const maxima = paths.map((path) => {
      let best = 0;
      for (let k = 0; k <= n; k += 1) best = Math.max(best, path[k] ?? 0);
      return best;
    });
    return [
      {
        points: levels.map((level) => ({ x: level, y: doobMaximalBound(ePlus, level) })),
        color: DATA_COLORS.negative,
        width: 2.5,
      },
      {
        points: levels.map((level, k) => ({ x: level, y: exactCurve[k] ?? 0 })),
        color: DATA_COLORS.secondary,
        width: 2.5,
        step: true,
      },
      {
        points: levels.map((level) => ({
          x: level,
          y: maxima.filter((value) => value >= level).length / Math.max(1, maxima.length),
        })),
        color: DATA_COLORS.highlight,
        dots: true,
      },
    ];
  }, [paths, n, lambdaMax]);
  const l2Series = useMemo(
    () => [
      {
        points: Array.from({ length: n + 1 }, (_, k) => ({ x: k, y: doobL2Bound(k) })),
        color: DATA_COLORS.negative,
        width: 2.5,
      },
      {
        points: Array.from({ length: n + 1 }, (_, k) => ({ x: k, y: meanSquaredMax[k] ?? 0 })),
        color: DATA_COLORS.highlight,
        width: 2.5,
      },
      {
        points: Array.from({ length: n + 1 }, (_, k) => ({ x: k, y: k })),
        color: DATA_COLORS.secondary,
        width: 2,
        dashed: true,
      },
    ],
    [n, meanSquaredMax],
  );

  const squaredMax = meanSquaredMax[n] ?? 0;
  const header = l2
    ? `\\mathbb{E}\\Big[\\max_{k \\le ${n}} S_k^2\\Big] \\approx ${formatNumber(squaredMax, 1)} \\;\\le\\; 4\\,\\mathbb{E}[S_{${n}}^2] = 4 \\cdot ${n} = ${4 * n}`
    : `P\\Big(\\max_{k \\le ${n}} S_k \\ge ${lambda}\\Big) = ${formatNumber(exact, 3)} \\;\\le\\; \\frac{\\mathbb{E}[S_{${n}}^+]}{\\lambda} = \\frac{${formatNumber(positivePart, 3)}}{${lambda}} = ${formatNumber(bound, 3)}`;
  const description = l2
    ? `${count} caminatas simples simétricas hasta n = ${n}. El promedio del máximo de S_k al cuadrado es ${formatNumber(squaredMax, 1)}, ` +
      `entre E[S_n^2] = ${n} y la cota de Doob 4n = ${4 * n}.`
    : `${count} caminatas simples simétricas hasta n = ${n}; ${crossed} ya alcanzaron el nivel ${lambda} (${formatNumber(share, 3)}). ` +
      `La probabilidad exacta es ${formatNumber(exact, 3)} y la cota de Doob E[S_n^+]/λ vale ${formatNumber(bound, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={
        l2
          ? [
              { label: 'Tiempo n', value: String(n) },
              {
                label: 'Promedio de máx S²ₖ',
                value: formatNumber(squaredMax, 1),
                color: DATA_COLORS.highlight,
              },
              { label: 'E[S²ₙ] = n', value: String(n), color: DATA_COLORS.secondary },
              { label: 'Cota 4 E[S²ₙ]', value: String(4 * n), color: DATA_COLORS.negative },
              {
                label: 'Cociente promedio / E[S²ₙ]',
                value: n > 0 ? formatNumber(squaredMax / n, 3) : 'no definido',
              },
            ]
          : [
              { label: 'Tiempo n', value: String(n) },
              {
                label: 'Fracción con máximo ≥ λ',
                value: formatNumber(share, 3),
                color: DATA_COLORS.highlight,
              },
              {
                label: 'P(máx Sₖ ≥ λ) exacta',
                value: formatNumber(exact, 4),
                color: DATA_COLORS.secondary,
              },
              { label: 'E[Sₙ⁺]', value: formatNumber(positivePart, 3) },
              {
                label: 'Cota de Doob E[Sₙ⁺]/λ',
                value: formatNumber(bound, 4),
                color: DATA_COLORS.negative,
              },
            ]
      }
      legend={
        l2
          ? [
              { label: 'Promedio de máx S²ₖ', color: DATA_COLORS.highlight, shape: 'line' },
              { label: 'E[S²ₙ] = n', color: DATA_COLORS.secondary, shape: 'dashed' },
              { label: 'Cota de Doob 4n', color: DATA_COLORS.negative, shape: 'line' },
            ]
          : [
              { label: 'Aún no alcanza λ', color: DATA_COLORS.neutral, shape: 'line' },
              { label: 'Ya alcanzó λ', color: DATA_COLORS.highlight, shape: 'line' },
              { label: 'Probabilidad exacta', color: DATA_COLORS.secondary, shape: 'line' },
              { label: 'Cota de Doob', color: DATA_COLORS.negative, shape: 'line' },
            ]
      }
      description={description}
      graphic="canvas"
    >
      <FormulaLine tex={header} />
      <MartingaleCanvas
        paths={paths}
        revealed={revealed}
        colors={l2 ? undefined : colors}
        highlighted={l2 ? 1 : 0}
        marks={l2 ? undefined : crossings}
        horizon={steps}
        yDomain={yDomain}
        references={references}
        label={description}
        xLabel="paso n"
        aspect={0.45}
      />
      {l2 ? (
        <>
          <p className={styles.panelTitle}>Segundo momento del máximo contra la cota de Doob</p>
          <SeriesChart
            series={l2Series}
            xDomain={[0, steps]}
            yDomain={[0, 4 * steps]}
            label={description}
            xLabel="paso n"
            yLabel="momento"
            aspect={0.32}
          />
        </>
      ) : (
        <>
          <p className={styles.panelTitle}>
            Probabilidad de que el máximo alcance cada nivel, en n = {n}
          </p>
          <SeriesChart
            series={tailSeries}
            xDomain={[1, lambdaMax]}
            yDomain={[0, 1]}
            label={`Cola del máximo contra la cota de Doob. ${description}`}
            xLabel="nivel λ"
            yLabel="probabilidad"
            aspect={0.32}
          >
            {({ x, box }) => (
              <line
                aria-hidden="true"
                x1={x(lambda)}
                x2={x(lambda)}
                y1={box.inner.top}
                y2={box.inner.top + box.inner.height}
                stroke={DATA_COLORS.muted}
                strokeDasharray="4 4"
              />
            )}
          </SeriesChart>
        </>
      )}
    </VizFrame>
  );
}
