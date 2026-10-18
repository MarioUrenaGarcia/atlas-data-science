import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { jamesStein, jamesSteinToMean, squaredError } from '../../../lib/inference/shrinkage.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';

const MAX_REPLICATIONS = 300;
const STEPS_PER_SECOND = 4;
/** Each observation is the true mean plus standard normal noise. */
const SIGMA = 1;

type Target = 'cero' | 'media';

interface Sim {
  replications: number;
  x: number[];
  js: number[];
  factor: number;
  totalMle: number;
  totalJs: number;
  wins: number;
}

interface JamesSteinViewProps {
  title: string;
  p: number;
  spread: number;
  center: number;
  target: Target;
  seed: SeedState;
}

/**
 * Many means estimated at once from one noisy observation each. The
 * James-Stein estimate pulls every observation toward a common target by
 * the same factor; averaged over repetitions, its total squared error is
 * smaller than that of the observations themselves whenever p is at least 3.
 */
export function JamesSteinView({
  title,
  p: p0,
  spread: s0,
  center,
  target: t0,
  seed,
}: JamesSteinViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'p',
        label: 'Número de medias',
        symbol: 'p',
        min: 3,
        max: 50,
        step: 1,
        default: p0,
      },
      {
        type: 'number',
        key: 'spread',
        label: 'Dispersión de las medias verdaderas',
        symbol: 'τ',
        min: 0,
        max: 5,
        step: 0.25,
        default: s0,
        digits: 2,
      },
      {
        type: 'select',
        key: 'target',
        label: 'Contraer hacia',
        options: [
          { value: 'cero', label: 'Cero' },
          { value: 'media', label: 'La media de las observaciones' },
        ],
        default: t0,
      },
    ],
    [p0, s0, t0],
  );
  const parameters = useParameters(definitions);
  const p = Number(parameters.values.p);
  const spread = Number(parameters.values.spread);
  const target = String(parameters.values.target) as Target;
  const truth = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: p }, () => center + spread * random.normal(0, 1));
  }, [seed.seed, p, spread, center]);
  const [run, setRun] = useState(0);
  const runKey = `${p}|${spread}|${target}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const empty: Sim = {
    replications: 0,
    x: [],
    js: [],
    factor: 1,
    totalMle: 0,
    totalJs: 0,
    wins: 0,
  };
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => empty);
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      let next = prev;
      for (let k = 0; k < count && next.replications < MAX_REPLICATIONS; k += 1) {
        const x = truth.map((t) => t + g.normal(0, SIGMA));
        const result =
          target === 'cero' ? jamesStein(x, SIGMA * SIGMA) : jamesSteinToMean(x, SIGMA * SIGMA);
        const eMle = squaredError(x, truth);
        const eJs = squaredError(result.estimate, truth);
        next = {
          replications: next.replications + 1,
          x,
          js: result.estimate,
          factor: result.factor,
          totalMle: next.totalMle + eMle,
          totalJs: next.totalJs + eJs,
          wins: next.wins + (eJs < eMle ? 1 : 0),
        };
      }
      return next;
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.replications >= MAX_REPLICATIONS,
  });
  const r = Math.max(1, sim.replications);
  const riskMle = sim.totalMle / r;
  const riskJs = sim.totalJs / r;
  const lastMle = sim.x.length ? squaredError(sim.x, truth) : Number.NaN;
  const lastJs = sim.js.length ? squaredError(sim.js, truth) : Number.NaN;
  const constant = target === 'cero' ? 'p - 2' : 'p - 3';
  const center0 = target === 'cero' ? '0' : '\\bar{X}';
  const header = `\\hat{\\theta}_i^{\\text{JS+}} = ${center0} + \\max\\Big(0,\\ 1 - \\frac{${constant}}{\\sum_j (X_j - ${center0})^2}\\Big)(X_i - ${center0}),\\quad \\text{factor} = ${formatNumber(sim.factor, 3)},\\quad \\overline{\\text{ECM}}: ${formatNumber(riskMle, 2)}\\ \\text{(X)}\\ \\text{vs}\\ ${formatNumber(riskJs, 2)}\\ \\text{(JS)}`;
  const description =
    `${p} medias verdaderas con dispersión ${formatNumber(spread, 2)} alrededor de ${formatNumber(center, 1)}, contracción hacia ${target === 'cero' ? 'cero' : 'la media de las observaciones'}. ` +
    `Tras ${sim.replications} repeticiones, el error cuadrático total medio es ${formatNumber(riskMle, 2)} con las observaciones y ${formatNumber(riskJs, 2)} con James-Stein; ` +
    `James-Stein ganó en ${sim.replications ? formatNumber((100 * sim.wins) / sim.replications, 0) : '0'} % de las repeticiones.`;
  const values = [...truth, ...sim.x, ...sim.js, 0];
  const lo = Math.min(...values) - 0.5;
  const hi = Math.max(...values) + 0.5;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Repeticiones', value: String(sim.replications) },
        {
          label: 'Factor de contracción',
          value: formatNumber(sim.factor, 3),
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'Error total de X en esta repetición',
          value: formatNumber(lastMle, 2),
          color: DATA_COLORS.neutral,
        },
        {
          label: 'Error total de James-Stein en esta repetición',
          value: formatNumber(lastJs, 2),
          color: DATA_COLORS.tertiary,
        },
        { label: 'Error total medio de X (teórico p)', value: formatNumber(riskMle, 2) },
        { label: 'Error total medio de James-Stein', value: formatNumber(riskJs, 2) },
      ]}
      legend={[
        { label: 'Media verdadera', color: DATA_COLORS.text, shape: 'circle' },
        { label: 'Observación X', color: DATA_COLORS.neutral, shape: 'circle' },
        {
          label: 'Estimación de James-Stein de parte positiva',
          color: DATA_COLORS.tertiary,
          shape: 'circle',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={400}
        margins={{ top: 12, right: 20, bottom: 46, left: 56 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0.5, p + 0.5])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([lo, hi])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const radius = Math.max(2.5, Math.min(6, box.inner.width / p / 5));
          const targetValue =
            target === 'cero' ? 0 : sim.x.length ? sim.x.reduce((a, b) => a + b, 0) / p : center;
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="Valor"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={Math.min(p, 10)}
                format={(v) => formatNumber(v, 0)}
                label="Índice de la media i"
              />
              <g aria-hidden="true">
                <line
                  x1={box.inner.left}
                  x2={box.inner.left + box.inner.width}
                  y1={y(targetValue)}
                  y2={y(targetValue)}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="5 4"
                />
                {truth.map((t, i) => (
                  <g key={i}>
                    {sim.x.length > 0 && (
                      <line
                        x1={x(i + 1)}
                        x2={x(i + 1)}
                        y1={y(sim.x[i] ?? t)}
                        y2={y(sim.js[i] ?? t)}
                        stroke={DATA_COLORS.tertiary}
                        strokeWidth={1.5}
                      />
                    )}
                    <circle
                      cx={x(i + 1)}
                      cy={y(t)}
                      r={radius + 1.5}
                      fill="none"
                      stroke={DATA_COLORS.text}
                      strokeWidth={2}
                    />
                    {sim.x.length > 0 && (
                      <>
                        <circle
                          cx={x(i + 1)}
                          cy={y(sim.x[i] ?? t)}
                          r={radius}
                          fill={DATA_COLORS.neutral}
                        />
                        <circle
                          cx={x(i + 1)}
                          cy={y(sim.js[i] ?? t)}
                          r={radius}
                          fill={DATA_COLORS.tertiary}
                        />
                      </>
                    )}
                  </g>
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
