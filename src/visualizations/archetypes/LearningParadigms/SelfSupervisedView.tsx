import { useMemo } from 'react';
import { fitFeatures, predict } from '../../../lib/ml/regression.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { interpolate } from '../BiasVarianceViz/common.ts';
import type { ParadigmsConfig } from './schema.ts';

const LENGTH = 120;
const REVEALS_PER_SECOND = 3;
const MASK_SALT = 0x3d9a;
const OFFSETS = [-2, -1, 1, 2];

function isVisible(masked: readonly boolean[], t: number): boolean {
  return t >= 0 && t < masked.length && !masked[t];
}

/** Values around t used as inputs; hidden neighbors are replaced by the mean of the visible ones. */
function contextOf(series: readonly number[], masked: readonly boolean[], t: number): number[] {
  const known = OFFSETS.filter((o) => isVisible(masked, t + o)).map((o) => series[t + o] ?? 0);
  const fallback = known.length > 0 ? known.reduce((s, x) => s + x, 0) / known.length : 18;
  return OFFSETS.map((o) => (isVisible(masked, t + o) ? (series[t + o] ?? 0) : fallback));
}

interface SelfSupervisedViewProps {
  config: ParadigmsConfig;
  conceptId: string;
  title: string;
}

/**
 * Self-supervised learning on a series of hourly temperatures: some
 * readings are hidden and the model learns to fill them from their
 * neighbors. The training pairs come from the series itself (any visible
 * reading is a target for its visible neighbors), so no human label is
 * needed. Playback fills the hidden readings one by one.
 */
export function SelfSupervisedView({ config, conceptId, title }: SelfSupervisedViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('oculto', 'Fracción de lecturas ocultas', 'f', 0.05, 0.4, 0.05, initial.oculto ?? 0.15, 2),
      num('ruido', 'Ruido de medición', 'σ', 0, 1.5, 0.1, initial.ruido ?? 0.4, 1),
    ],
    [initial.oculto, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const fraction = Number(v.oculto);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const series = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from(
      { length: LENGTH },
      (_, t) => 18 + 5 * Math.sin((2 * Math.PI * (t - 8)) / 24) + 1.2 * Math.sin((2 * Math.PI * t) / 9) + random.normal(0, sigma),
    );
  }, [seed.seed, sigma]);
  const masked = useMemo(() => {
    const random = new Random((seed.seed ^ MASK_SALT) >>> 0);
    return Array.from({ length: LENGTH }, (_, t) => t >= 2 && t < LENGTH - 2 && random.uniform() < fraction);
  }, [seed.seed, fraction]);
  const model = useMemo(() => {
    const targets = Array.from({ length: LENGTH }, (_, t) => t).filter(
      (t) => isVisible(masked, t) && OFFSETS.every((o) => isVisible(masked, t + o)),
    );
    return {
      pairs: targets.length,
      fit: fitFeatures(targets, targets.map((t) => series[t] ?? 0), (t) => [1, ...contextOf(series, masked, t)]),
    };
  }, [series, masked]);
  const hidden = useMemo(() => masked.flatMap((m, t) => (m ? [t] : [])), [masked]);
  const visibleMean = series.filter((_, t) => isVisible(masked, t)).reduce((s, x) => s + x, 0) / Math.max(1, LENGTH - hidden.length);
  // A figure can open with some readings already filled; restart always goes back to none.
  const [revealed, update] = useResettableState(`${seed.seed}|${fraction}|${sigma}`, () =>
    Math.min(hidden.length, initial.rellenadas ?? 0),
  );
  const playback = usePlayback({
    step: () => update((r) => Math.min(hidden.length, r + 1)),
    reset: () => update(() => 0),
    rate: REVEALS_PER_SECOND,
    done: revealed >= hidden.length,
    autoplay: false,
  });
  const filled = hidden.slice(0, revealed).map((t) => ({ t, guess: predict(model.fit, t), truth: series[t] ?? 0 }));
  const modelError = filled.length === 0 ? 0 : filled.reduce((s, f) => s + (f.guess - f.truth) ** 2, 0) / filled.length;
  const baselineError = filled.length === 0 ? 0 : filled.reduce((s, f) => s + (visibleMean - f.truth) ** 2, 0) / filled.length;
  const w = model.fit.weights;
  const current = filled[filled.length - 1];
  const description =
    `${hidden.length} de ${LENGTH} lecturas ocultas; el modelo aprendió de ${model.pairs} pares tomados de la propia serie. ` +
    `${filled.length} lecturas rellenadas: error cuadrático medio ${formatNumber(modelError, 3)} contra ${formatNumber(baselineError, 3)} al usar el promedio.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Lecturas ocultas', value: `${hidden.length} de ${LENGTH}` },
        { label: 'Pares de entrenamiento sacados de la serie', value: String(model.pairs) },
        { label: 'Rellenadas', value: `${filled.length} de ${hidden.length}` },
        { label: 'ECM del modelo', value: formatNumber(modelError, 3), color: DATA_COLORS.secondary },
        { label: 'ECM de usar el promedio', value: formatNumber(baselineError, 3) },
      ]}
      legend={[
        { label: 'Lectura visible', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Lectura oculta (valor real)', color: DATA_COLORS.muted, shape: 'circle' as const },
        { label: 'Valor rellenado por el modelo', color: DATA_COLORS.secondary, shape: 'circle' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          current
            ? `\\hat x_{${current.t}} = ${formatNumber(w[0] ?? 0, 2)} ${OFFSETS.map((o, i) => `${(w[i + 1] ?? 0) >= 0 ? '+' : '-'} ${formatNumber(Math.abs(w[i + 1] ?? 0), 2)}\\,x_{${current.t + o}}`).join(' ')} = ${formatNumber(current.guess, 2)},\\quad x_{${current.t}} = ${formatNumber(current.truth, 2)}`
            : `\\hat x_t = w_0 + w_1 x_{t-2} + w_2 x_{t-1} + w_3 x_{t+1} + w_4 x_{t+2},\\quad \\text{${model.pairs} pares de la propia serie}`
        }
      />
      <FunctionPlot
        xDomain={[0, LENGTH - 1]}
        yDomain={[8, 28]}
        xLabel="hora"
        label={description}
        curves={[
          {
            f: interpolate(
              series.map((_, t) => t),
              series,
            ),
            color: DATA_COLORS.grid,
            width: 1.2,
          },
        ]}
        background={({ x, box }) => (
          <g aria-hidden="true">
            {hidden.map((t) => (
              <rect key={t} x={x(t - 0.5)} y={box.inner.top} width={x(1) - x(0)} height={box.inner.height} fill={DATA_COLORS.muted} fillOpacity={0.1} />
            ))}
          </g>
        )}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {series.map((value, t) => (
              <circle
                key={t}
                cx={x(t)}
                cy={y(value)}
                r={2.6}
                fill={masked[t] ? 'none' : DATA_COLORS.primary}
                stroke={masked[t] ? DATA_COLORS.muted : 'none'}
                strokeWidth={1.4}
              />
            ))}
            {filled.map((f) => (
              <g key={f.t}>
                <line x1={x(f.t)} x2={x(f.t)} y1={y(f.truth)} y2={y(f.guess)} stroke={DATA_COLORS.secondary} strokeWidth={1.5} />
                <circle cx={x(f.t)} cy={y(f.guess)} r={4} fill={DATA_COLORS.secondary} />
              </g>
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
