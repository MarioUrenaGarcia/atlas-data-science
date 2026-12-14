import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  firstPassageCdf,
  firstPassageDensity,
  firstPassageMean,
  hittingProbability,
  reflectAfterHit,
  simulateFirstPassage,
} from '../../../lib/stochastic/brownian.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { LineCanvas, type CanvasMark, type CanvasSeries } from '../../shared/LineCanvas.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './BrownianLab.module.css';
import type { ModeConfig } from './schema.ts';

const DT = 0.004;
const FRAMES = 120;
const FRAMES_PER_SECOND = 10;
const DRAWN = 30;
const BINS = 40;
const CURVE_POINTS = 160;
/** Free paths drawn until one reaches the level, so its reflection is visible. */
const REFERENCE_ATTEMPTS = 40;
/** A level no path reaches, which turns the passage simulation into a free path. */
const FREE_LEVEL = 1e9;

interface FirstPassageViewProps {
  config: ModeConfig<'primer-paso'>;
  title: string;
  seed: number;
}

/**
 * First time tau_a that X_t = mu t + sigma W_t reaches the level a. Many
 * paths run at once; each one stops at its hitting time. The histogram of the
 * hitting times so far is compared with the inverse Gaussian density and the
 * share already stopped with P(tau_a <= t). One path is shown together with
 * its reflection after the hit, the picture behind the reflection principle.
 */
export function FirstPassageView({ config, title, seed: initialSeed }: FirstPassageViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'nivel',
        label: 'Nivel',
        symbol: 'a',
        min: 0.25,
        max: 3,
        step: 0.25,
        digits: 2,
        default: config.nivel ?? 1,
      },
      {
        type: 'number',
        key: 'deriva',
        label: 'Deriva',
        symbol: 'μ',
        min: -1,
        max: 2,
        step: 0.1,
        digits: 1,
        default: config.deriva ?? 0,
      },
      {
        type: 'number',
        key: 'sigma',
        label: 'Volatilidad',
        symbol: 'σ',
        min: 0.2,
        max: 2,
        step: 0.1,
        digits: 1,
        default: config.sigma ?? 1,
      },
      {
        type: 'number',
        key: 'trayectorias',
        label: 'Trayectorias',
        symbol: 'M',
        min: 100,
        max: 4000,
        step: 100,
        default: config.trayectorias ?? 1000,
      },
    ],
    [config.nivel, config.deriva, config.sigma, config.trayectorias],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const a = Number(values.nivel);
  const mu = Number(values.deriva);
  const sigma = Number(values.sigma);
  const count = Number(values.trayectorias);
  const horizon = config.horizonte ?? 5;
  const seed = useSeed(initialSeed);

  const run = useMemo(() => {
    const random = new Random(seed.seed);
    const passages = Array.from({ length: count }, (_, i) =>
      simulateFirstPassage(a, mu, sigma, DT, horizon, random, i < DRAWN),
    );
    // A free path of the same law that reaches the level, for the reflection picture.
    let reference: Float64Array = new Float64Array(1);
    for (let attempt = 0; attempt < REFERENCE_ATTEMPTS; attempt += 1) {
      reference = simulateFirstPassage(FREE_LEVEL, mu, sigma, DT, horizon, random, true).path;
      if (reference.some((value) => value >= a)) break;
    }
    return { passages, times: passages.map((p) => p.time), reference };
  }, [seed.seed, count, a, mu, sigma, horizon]);
  const { passages, times, reference } = run;

  const { index, playback } = useStepTimeline({
    count: FRAMES,
    rate: FRAMES_PER_SECOND,
    resetKey: `${seed.seed}|${count}|${a}|${mu}|${sigma}|${horizon}`,
  });
  const t = (horizon * index) / FRAMES;
  const hitSoFar = times.filter((time) => time !== null && time <= t) as number[];
  const share = hitSoFar.length / count;
  const exact = firstPassageCdf(a, t, mu, sigma);
  const ever = hittingProbability(a, mu, sigma);
  const meanTime = firstPassageMean(a, mu);
  const f = (v: number, d = 3) => formatNumber(v, d);

  const visible = Math.floor(t / DT);
  const drawn: CanvasSeries[] = passages.slice(0, DRAWN).map((p, i) => ({
    values: p.path,
    x0: 0,
    dx: DT,
    count: Math.min(p.path.length, visible + 1),
    color: p.time !== null && p.time <= t ? DATA_COLORS.highlight : DATA_COLORS.neutral,
    width: i === 0 ? 1.8 : 1,
    alpha: i === 0 ? 1 : 0.55,
  }));
  const marks: CanvasMark[] = passages
    .slice(0, DRAWN)
    .filter((p) => p.time !== null && p.time <= t)
    .map((p) => ({ x: p.time ?? 0, y: a, color: DATA_COLORS.highlight, radius: 3.5 }));
  const reflected = useMemo(() => reflectAfterHit(reference, a), [reference, a]);
  const reachable = 4 * sigma * Math.sqrt(horizon);
  const yDomain: [number, number] = [
    Math.min(-reachable, mu * horizon - reachable),
    Math.max(a + sigma, mu * horizon + reachable * 0.6, a * 2),
  ];

  const width = horizon / BINS;
  const counts = new Array<number>(BINS).fill(0);
  for (const time of hitSoFar) {
    const k = Math.min(BINS - 1, Math.floor(time / width));
    counts[k] = (counts[k] ?? 0) + 1;
  }
  const densities = counts.map((c, k) => ((k + 1) * width <= t + 1e-9 ? c / (count * width) : 0));
  const cdfPoints = Array.from({ length: CURVE_POINTS + 1 }, (_, k) => {
    const s = (horizon * k) / CURVE_POINTS;
    return { x: s, y: firstPassageCdf(a, s, mu, sigma) };
  });
  const empiricalPoints = Array.from({ length: index + 1 }, (_, k) => {
    const s = (horizon * k) / FRAMES;
    return { x: s, y: times.filter((time) => time !== null && time <= s).length / count };
  });

  const header =
    mu === 0
      ? `P(\\tau_a \\le t) = 2\\,P(W_t \\ge a) = 2\\Big(1 - \\Phi\\big(\\tfrac{a}{\\sigma\\sqrt{t}}\\big)\\Big) = ${f(exact)} \\quad (t = ${f(t, 2)}), \\qquad \\text{simulado: } ${f(share)}`
      : `f_{\\tau_a}(t) = \\frac{a}{\\sigma\\sqrt{2\\pi t^3}}\\, e^{-\\frac{(a - \\mu t)^2}{2\\sigma^2 t}}, \\qquad P(\\tau_a \\le ${f(t, 2)}) = ${f(exact)}, \\qquad \\text{simulado: } ${f(share)}`;
  const description =
    `Nivel a = ${f(a, 2)}, deriva ${f(mu, 1)}, volatilidad ${f(sigma, 1)}. En t = ${f(t, 2)} ya llegaron ${hitSoFar.length} de ${count} trayectorias (${f(share)}), ` +
    `contra la probabilidad exacta ${f(exact)}. La probabilidad de llegar alguna vez es ${f(ever)}` +
    (Number.isFinite(meanTime)
      ? ` y el tiempo medio de llegada es ${f(meanTime, 2)}.`
      : ' y el tiempo medio de llegada es infinito.');

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tiempo t', value: f(t, 2) },
        { label: 'Fracción que ya llegó', value: f(share), color: DATA_COLORS.highlight },
        { label: 'P(τₐ ≤ t) exacta', value: f(exact), color: DATA_COLORS.secondary },
        { label: 'P(llegar alguna vez)', value: f(ever) },
        { label: 'E[τₐ]', value: Number.isFinite(meanTime) ? f(meanTime, 2) : 'infinito' },
      ]}
      legend={[
        { label: 'Trayectoria que aún no llega', color: DATA_COLORS.neutral, shape: 'line' },
        {
          label: 'Trayectoria que ya llegó y su instante τₐ',
          color: DATA_COLORS.highlight,
          shape: 'circle',
        },
        { label: 'Densidad o probabilidad exacta', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Reflejo después de tocar a', color: DATA_COLORS.tertiary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Trayectorias que se detienen al tocar a</p>
          <LineCanvas
            series={drawn}
            marks={marks}
            xDomain={[0, horizon]}
            yDomain={yDomain}
            hRules={[
              { value: a, color: DATA_COLORS.secondary, dashed: true, label: `a = ${f(a, 2)}` },
            ]}
            label={description}
            xLabel="tiempo t"
            aspect={0.7}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Una trayectoria y su reflejo en a</p>
          <LineCanvas
            series={[
              {
                values: reference,
                x0: 0,
                dx: DT,
                count: visible + 1,
                color: DATA_COLORS.primary,
                width: 1.4,
              },
              {
                values: reflected,
                x0: 0,
                dx: DT,
                count: visible + 1,
                color: DATA_COLORS.tertiary,
                width: 1.4,
                dashed: true,
              },
            ]}
            xDomain={[0, horizon]}
            yDomain={yDomain}
            hRules={[{ value: a, color: DATA_COLORS.secondary, dashed: true }]}
            label="Una trayectoria libre y su reflejo respecto al nivel a a partir del primer contacto."
            xLabel="tiempo t"
            aspect={0.7}
          />
        </div>
      </div>
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Tiempos de llegada hasta t</p>
          <DensityHistogram
            start={0}
            width={width}
            densities={densities}
            curves={[
              {
                f: (s: number) => firstPassageDensity(a, s, mu, sigma),
                color: DATA_COLORS.secondary,
              },
            ]}
            domain={[0, horizon]}
            label={`Histograma de los ${hitSoFar.length} tiempos de llegada hasta t = ${f(t, 2)} contra la densidad exacta.`}
            axisLabel="tiempo de llegada"
            aspect={0.6}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Fracción que ya llegó contra P(τₐ ≤ t)</p>
          <SeriesChart
            series={[
              { points: cdfPoints, color: DATA_COLORS.secondary, width: 1.6 },
              { points: empiricalPoints, color: DATA_COLORS.highlight, width: 2, step: true },
            ]}
            xDomain={[0, horizon]}
            yDomain={[0, 1]}
            xLabel="tiempo t"
            label={`Fracción de trayectorias que ya llegaron, ${f(share)}, contra la probabilidad exacta ${f(exact)}.`}
            aspect={0.6}
          />
        </div>
      </div>
    </VizFrame>
  );
}
