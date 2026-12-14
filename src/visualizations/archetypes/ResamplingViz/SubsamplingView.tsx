import { useMemo } from 'react';
import { exponential, normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { resample, subsample } from '../../../lib/inference/resampling.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, quantile } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ReplicateHistogram } from './ReplicateHistogram.tsx';
import styles from './ResamplingViz.module.css';

const THETA = 10;
const REPLICATES = 500;

type SubStatistic = 'maximo' | 'media';

interface SubsamplingViewProps {
  title: string;
  n: number;
  b: number;
  statistic: SubStatistic;
  seed: SeedState;
}

const max = (x: readonly number[]) => Math.max(...x);

/**
 * Waits for a bus that passes every theta = 10 minutes are uniform on
 * (0, 10). The maximum of n waits estimates theta. The bootstrap of the
 * maximum fails: about 63 % of the resamples contain the sample maximum, so
 * the replicates pile up at 0. Subsamples of size b, drawn without
 * replacement and rescaled by b instead of n, approach the right limit.
 */
export function SubsamplingView({
  title,
  n: n0,
  b: b0,
  statistic: s0,
  seed,
}: SubsamplingViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'statistic',
        label: 'Estadístico',
        options: [
          { value: 'maximo', label: 'Máximo de las esperas' },
          { value: 'media', label: 'Media de las esperas' },
        ],
        default: s0,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Esperas registradas',
        symbol: 'n',
        min: 20,
        max: 200,
        step: 10,
        default: n0,
      },
      {
        type: 'number',
        key: 'b',
        label: 'Tamaño del submuestreo',
        symbol: 'b',
        min: 4,
        max: 100,
        step: 1,
        default: b0,
      },
    ],
    [n0, b0, s0],
  );
  const parameters = useParameters(definitions);
  const statistic = String(parameters.values.statistic) as SubStatistic;
  const n = Number(parameters.values.n);
  const b = Math.min(Number(parameters.values.b), n - 1);
  const isMax = statistic === 'maximo';
  const stat = isMax ? max : mean;

  const waits = useMemo(() => {
    const g = new Random(seed.seed);
    return Array.from({ length: n }, () => g.uniform(0, THETA));
  }, [seed.seed, n]);
  const estimate = stat(waits);
  const { boot, sub } = useMemo(() => {
    const g = new Random(seed.seed + 1);
    const maximum = statistic === 'maximo';
    const f = maximum ? max : mean;
    const center = f(waits);
    // Rates of convergence: m for the maximum of a uniform, sqrt(m) for the mean. The
    // maximum lies below theta, so its root uses center - value.
    const root = (m: number, value: number) =>
      maximum ? m * (center - value) : Math.sqrt(m) * (value - center);
    const bootValues: number[] = [];
    const subValues: number[] = [];
    for (let k = 0; k < REPLICATES; k += 1) {
      bootValues.push(root(n, f(resample(g, waits))));
      subValues.push(root(b, f(subsample(g, waits, b))));
    }
    return { boot: bootValues, sub: subValues };
  }, [seed.seed, waits, n, b, statistic]);
  const limit = isMax ? exponential(1 / THETA) : normal(0, THETA / Math.sqrt(12));

  const { index: shown, playback } = useStepTimeline({
    count: REPLICATES,
    rate: 25,
    resetKey: `${seed.seed}|${n}|${b}|${statistic}`,
  });
  const bootDone = boot.slice(0, shown);
  const subDone = sub.slice(0, shown);
  const atZero = shown ? bootDone.filter((v) => Math.abs(v) < 1e-12).length / shown : NaN;
  const q95 = (v: readonly number[]) =>
    v.length >= 20 ? formatNumber(quantile(v, 0.95), 2) : 'pendiente';
  const trueQ = limit.quantile(0.95);

  const header = isMax
    ? `n(\\hat{\\theta} - \\hat{\\theta}^{*})\\ \\text{(bootstrap)}\\quad \\text{contra}\\quad b(\\hat{\\theta} - \\hat{\\theta}^{*}_b)\\ \\text{(submuestreo)},\\quad \\hat{\\theta} = \\max_i x_i = ${formatNumber(estimate, 3)}`
    : `\\sqrt{n}(\\bar{x}^{*} - \\bar{x})\\quad \\text{contra}\\quad \\sqrt{b}(\\bar{x}^{*}_b - \\bar{x}),\\quad \\bar{x} = ${formatNumber(estimate, 3)}`;
  const description =
    `${n} esperas uniformes entre 0 y 10 minutos; ${isMax ? 'máximo' : 'media'} ${formatNumber(estimate, 3)}. ${shown} réplicas. ` +
    (isMax
      ? `El ${formatNumber(100 * atZero, 1)} % de las réplicas bootstrap valen exactamente 0. `
      : '') +
    `Cuantil 95 %: bootstrap ${q95(bootDone)}, submuestreo con b = ${b} ${q95(subDone)}, límite teórico ${formatNumber(trueQ, 2)}.`;
  const hi = isMax ? THETA * 4 : (THETA / Math.sqrt(12)) * 4;
  const lo = isMax ? 0 : -hi;
  const shared = {
    domain: [lo, hi] as [number, number],
    density: { f: (v: number) => limit.pdf(v), color: DATA_COLORS.tertiary },
  };

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: isMax ? 'Máximo observado θ̂' : 'Media observada',
          value: `${formatNumber(estimate, 3)} min`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Réplicas', value: `${shown} de ${REPLICATES}` },
        ...(isMax
          ? [
              {
                label: 'Réplicas bootstrap iguales a 0',
                value: shown ? `${formatNumber(100 * atZero, 1)} %` : 'pendiente',
                color: DATA_COLORS.negative,
              },
            ]
          : []),
        { label: 'Cuantil 95 % del bootstrap', value: q95(bootDone), color: DATA_COLORS.primary },
        {
          label: `Cuantil 95 % del submuestreo (b = ${b})`,
          value: q95(subDone),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Cuantil 95 % del límite',
          value: formatNumber(trueQ, 2),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        { label: 'Bootstrap (n con reemplazo)', color: DATA_COLORS.primary, shape: 'square' },
        { label: `Submuestreo (b sin reemplazo)`, color: DATA_COLORS.secondary, shape: 'square' },
        {
          label: isMax
            ? 'Límite: exponencial con media θ = 10'
            : 'Límite: normal con varianza θ²/12',
          color: DATA_COLORS.tertiary,
          shape: 'line',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Cuantiles de las dos aproximaciones',
        columns: ['Método', 'Cuantil 50 %', 'Cuantil 95 %'],
        rows:
          shown >= 20
            ? [
                [
                  'Bootstrap',
                  formatNumber(quantile(bootDone, 0.5), 2),
                  formatNumber(quantile(bootDone, 0.95), 2),
                ],
                [
                  'Submuestreo',
                  formatNumber(quantile(subDone, 0.5), 2),
                  formatNumber(quantile(subDone, 0.95), 2),
                ],
                ['Límite teórico', formatNumber(limit.quantile(0.5), 2), formatNumber(trueQ, 2)],
              ]
            : [],
      }}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ReplicateHistogram
          values={bootDone}
          {...shared}
          aspect={0.75}
          xLabel={isMax ? 'n (θ̂ - θ̂*) en minutos' : '√n (x̄* - x̄)'}
          label="Réplicas bootstrap reescaladas"
          note={
            isMax
              ? 'Bootstrap: cuando la réplica contiene al máximo observado, la diferencia vale 0; esa barra alta junto al 0 no tiene contraparte en el límite continuo.'
              : 'Bootstrap: para la media, las réplicas reescaladas siguen bien a la normal límite.'
          }
        />
        <ReplicateHistogram
          values={subDone}
          {...shared}
          aspect={0.75}
          color={DATA_COLORS.secondary}
          xLabel={isMax ? `b (θ̂ - θ̂*_b) en minutos` : '√b (x̄*_b - x̄)'}
          label="Réplicas de submuestreo reescaladas"
          note={`Submuestreo: subconjuntos de ${b} esperas sin reemplazo, reescalados con b. La curva verde es la distribución límite en ambos paneles.`}
        />
      </div>
    </VizFrame>
  );
}
