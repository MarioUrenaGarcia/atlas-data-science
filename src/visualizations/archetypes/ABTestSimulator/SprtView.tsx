import { useMemo, useState } from 'react';
import { bernoulliLogLikelihoodRatio, sprtLimits } from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ABTestSimulator.module.css';
import { pct } from './format.ts';
import type { SprtConfig } from './schema.ts';
import { TimeChart } from './TimeChart.tsx';

const FRAMES = 60;
const FRAMES_PER_SECOND = 8;
const MAX_PATHS = 40;

interface Path {
  llr: number[];
  decision: 'H1' | 'H0' | null;
  at: number;
}

/** Wald's sequential probability ratio test: log likelihood ratio walks between two thresholds. */
export function SprtView({
  config,
  title,
  conceptId,
}: {
  config: SprtConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'real',
        label: 'Tasa real de conversión',
        symbol: 'p',
        min: 0.005,
        max: 0.5,
        step: 0.005,
        default: config.tasaReal,
        digits: 3,
      },
    ],
    [config.tasaReal],
  );
  const parameters = useParameters(definitions);
  const pReal = Number(parameters.values.real);
  const { upper, lower } = sprtLimits(config.alfa, config.beta);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  const paths = useMemo<Path[]>(() => {
    const random = new Random(seed.seed + 13 * run);
    return Array.from({ length: config.experimentos }, () => {
      let s = 0;
      const llr: number[] = [0];
      for (let i = 1; i <= config.maximo; i += 1) {
        s += bernoulliLogLikelihoodRatio(
          random.next() < pReal ? 1 : 0,
          config.tasaNula,
          config.tasaAlternativa,
        );
        llr.push(s);
        if (s >= upper) return { llr, decision: 'H1', at: i };
        if (s <= lower) return { llr, decision: 'H0', at: i };
      }
      return { llr, decision: null, at: config.maximo };
    });
  }, [
    seed.seed,
    run,
    config.experimentos,
    config.maximo,
    config.tasaNula,
    config.tasaAlternativa,
    pReal,
    upper,
    lower,
  ]);
  const reducedMotion = useReducedMotion();
  const [frame, update] = useResettableState<number>(`${pReal}|${seed.seed}|${run}`, () =>
    reducedMotion ? FRAMES : 1,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(FRAMES, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: FRAMES_PER_SECOND,
    done: frame >= FRAMES,
  });
  const horizon = Math.max(10, Math.ceil(Math.max(...paths.map((p) => p.at)) * 1.05));
  const t = Math.round((horizon * frame) / FRAMES);
  const decided = paths.filter((p) => p.decision && p.at <= t);
  const h1 = decided.filter((p) => p.decision === 'H1').length;
  const h0 = decided.filter((p) => p.decision === 'H0').length;
  const asn = paths.reduce((a, p) => a + p.at, 0) / paths.length;
  const step = Math.max(1, Math.round(horizon / 160));
  const thin = (values: number[]) => values.filter((_, i) => i % step === 0);
  const header = `\\Lambda_n = \\sum_{i=1}^{n} \\log\\frac{f_1(x_i)}{f_0(x_i)},\\quad A = \\log\\frac{1-\\beta}{\\alpha} = ${formatNumber(upper, 3)},\\quad B = \\log\\frac{\\beta}{1-\\alpha} = ${formatNumber(lower, 3)}`;
  const description =
    `Prueba secuencial de ${config.tasaNula} contra ${config.tasaAlternativa} con tasa real ${formatNumber(pReal, 3)}. ` +
    `Tras ${t} observaciones, ${h1} experimentos aceptaron la alternativa y ${h0} la nula; tamaño promedio al decidir ${formatNumber(asn, 0)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Observaciones', value: String(t) },
        {
          label: 'Deciden a favor de p₁',
          value: `${h1} (${pct(h1 / paths.length, 1)})`,
          color: DATA_COLORS.negative,
        },
        {
          label: 'Deciden a favor de p₀',
          value: `${h0} (${pct(h0 / paths.length, 1)})`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'Observaciones promedio hasta decidir',
          value: formatNumber(asn, 0),
          color: DATA_COLORS.highlight,
        },
        { label: 'Umbral superior A', value: formatNumber(upper, 3) },
        { label: 'Umbral inferior B', value: formatNumber(lower, 3) },
      ]}
      legend={[
        { label: 'Experimento que aceptó p₁', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Experimento que aceptó p₀', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Experimento sin decisión', color: DATA_COLORS.neutral, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>
        Razón de verosimilitudes acumulada; cada camino se detiene al tocar un umbral
      </p>
      <TimeChart
        label={description}
        length={Math.ceil(horizon / step) + 1}
        yDomain={[lower * 1.3, upper * 1.3]}
        xLabel={`Paso (cada paso equivale a ${step} observaciones)`}
        yLabel="Log razón de verosimilitudes"
        references={[
          { value: upper, color: DATA_COLORS.negative, label: 'A: aceptar p₁' },
          { value: lower, color: DATA_COLORS.primary, label: 'B: aceptar p₀' },
        ]}
        series={paths.slice(0, MAX_PATHS).map((p) => ({
          values: thin(p.llr.slice(0, Math.min(t, p.at) + 1)),
          color:
            p.at <= t && p.decision === 'H1'
              ? DATA_COLORS.negative
              : p.at <= t && p.decision === 'H0'
                ? DATA_COLORS.primary
                : DATA_COLORS.neutral,
          width: 1.2,
          opacity: 0.7,
        }))}
      />
    </VizFrame>
  );
}
