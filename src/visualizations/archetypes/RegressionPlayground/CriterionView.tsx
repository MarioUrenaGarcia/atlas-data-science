import { useCallback, useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { allSubsets, bestModel, maskMembers, type SubsetModel } from '../../../lib/regression/selection.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import { ModelCloud } from './ModelCloud.tsx';
import type { RegressionConfig } from './schema.ts';
import { SELECTION_P as P, SELECTION_TRUE_MASK, selectionSample } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

export type CriterionMode = 'aic' | 'bic' | 'cp';

const MAX_SAMPLES = 400;
const SAMPLES_PER_SECOND = 4;
const INITIAL_SAMPLES = 40;
const QUICK = 100;
const BAR_WIDTH = 0.7;
const TRUE_SIZE = maskMembers(SELECTION_TRUE_MASK, P).length;
const NAMES: Record<CriterionMode, string> = { aic: 'AIC', bic: 'BIC', cp: 'Cp' };
const MODES: readonly CriterionMode[] = ['aic', 'bic', 'cp'];
const f0 = (x: number) => formatNumber(x, 0);
const f1 = (x: number) => formatNumber(x, 1);

type Outcome = 'exacto' | 'de-mas' | 'falta';

interface Draw {
  models: SubsetModel[];
  chosen: Record<CriterionMode, number>;
}

/** Whether a chosen model is the true one, contains it plus noise predictors, or misses a real predictor. */
function outcome(mask: number): Outcome {
  if (mask === SELECTION_TRUE_MASK) return 'exacto';
  return (mask & SELECTION_TRUE_MASK) === SELECTION_TRUE_MASK ? 'de-mas' : 'falta';
}

interface CriterionViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
  mode: CriterionMode;
}

/**
 * A model selection criterion applied over and over. Each sample fits the 64
 * subsets of six candidate predictors (three real, three noise) and keeps the
 * model with the lowest AIC, BIC or Mallows' Cp. The left panel shows the
 * criterion of every model in the last sample; the right one counts how
 * many predictors the chosen model had across samples, with the true size
 * marked. AIC tends to keep noise predictors at every n, BIC finds the true
 * model more and more often as n grows.
 */
export function CriterionView({ config, conceptId, title, mode }: CriterionViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('n', 'Observaciones por muestra', 'n', 15, 400, 1, initial.n ?? 60, 0),
      num('efecto', 'Escala de los efectos reales', 'c', 0.1, 2, 0.05, initial.efecto ?? 0.6, 2),
      num('rho', 'Correlación de x₄ (ruido) con x₁', 'ρ', 0, 0.95, 0.05, initial.rho ?? 0.3, 2),
    ],
    [initial.n, initial.efecto, initial.rho],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const n = Number(v.n);
  const effect = Number(v.efecto);
  const rho = Number(v.rho);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random): Draw => {
      const sample = selectionSample(random, n, effect, rho);
      const models = allSubsets(sample.columns, sample.y);
      const chosen = { aic: bestModel(models, 'aic')?.mask ?? 0, bic: bestModel(models, 'bic')?.mask ?? 0, cp: bestModel(models, 'cp')?.mask ?? 0 };
      return { models, chosen };
    },
    [n, effect, rho],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${n}|${effect}|${rho}`, draw, { max: MAX_SAMPLES, rate: SAMPLES_PER_SECOND, initial: INITIAL_SAMPLES });
  const last = samples[samples.length - 1];
  const counts = Array.from({ length: P + 1 }, (_, k) => samples.filter((s) => maskMembers(s.chosen[mode], P).length === k).length);
  const share = (criterion: CriterionMode, kind: Outcome) =>
    samples.length === 0 ? 0 : (100 * samples.filter((s) => outcome(s.chosen[criterion]) === kind).length) / samples.length;
  const maxCount = Math.max(1, ...counts);
  const lastChosen = last?.chosen[mode] ?? 0;
  const value = (m: SubsetModel) => m[mode];
  const penalty = mode === 'aic' ? '2k' : mode === 'bic' ? `k\\log n = ${f1(Math.log(n))}\\,k` : '2p';
  const formula =
    mode === 'cp'
      ? `C_p = \\frac{\\text{SCR}_p}{\\hat\\sigma^2_{\\text{completo}}} - n + 2p,\\qquad \\text{modelo adecuado: } C_p \\approx p`
      : `\\text{${NAMES[mode]}} = -2\\log\\hat L + ${penalty}`;
  const description =
    `${samples.length} muestras de ${n} observaciones. Con ${NAMES[mode]} el modelo elegido fue exactamente el verdadero en ${f0(share(mode, 'exacto'))} %, ` +
    `tuvo predictores de ruido de más en ${f0(share(mode, 'de-mas'))} % y le faltó algún predictor real en ${f0(share(mode, 'falta'))} %. ` +
    `Aciertos exactos de los otros criterios: ${MODES.filter((m) => m !== mode).map((m) => `${NAMES[m]} ${f0(share(m, 'exacto'))} %`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK} onClick={() => stepMany(QUICK)} />}
      readouts={[
        { label: 'Muestras', value: String(samples.length) },
        { label: 'Elige el modelo verdadero', value: `${f0(share(mode, 'exacto'))} %`, color: DATA_COLORS.primary },
        { label: 'Con predictores de más', value: `${f0(share(mode, 'de-mas'))} %` },
        { label: 'Le falta un predictor real', value: `${f0(share(mode, 'falta'))} %` },
        ...MODES.filter((m) => m !== mode).map((m) => ({ label: `${NAMES[m]}: elige el verdadero`, value: `${f0(share(m, 'exacto'))} %` })),
      ]}
      legend={[
        { label: 'Los 64 modelos de la última muestra', color: DATA_COLORS.muted, shape: 'circle' as const },
        { label: `Elegido por ${NAMES[mode]}`, color: DATA_COLORS.text, shape: 'ring' as const },
        { label: 'Modelo verdadero', color: DATA_COLORS.tertiary, shape: 'ring' as const },
        { label: 'Tamaño elegido en cada muestra', color: DATA_COLORS.primary, shape: 'square' as const },
        ...(mode === 'cp' ? [{ label: 'Recta Cp = p', color: DATA_COLORS.negative, shape: 'dashed' as const }] : []),
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={formula} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.5rem', width: '100%' }}>
        {last && (
          <ModelCloud
            models={mode === 'cp' ? last.models.filter((m) => m.cp < 4 * (P + 1) + 20) : last.models}
            p={P}
            value={value}
            yLabel={NAMES[mode]}
            label={`${NAMES[mode]} de los 64 modelos de la última muestra; elegido ${maskMembers(lastChosen, P).map((j) => `x${j + 1}`).join(', ') || 'solo intercepto'}`}
            selected={lastChosen}
            trueMask={SELECTION_TRUE_MASK}
            reference={mode === 'cp' ? (size) => size + 1 : undefined}
          />
        )}
        <FunctionPlot
          xDomain={[-0.6, P + 0.6]}
          yDomain={[0, maxCount * 1.15]}
          aspect={0.8}
          xLabel="predictores en el modelo elegido"
          label={`Número de predictores del modelo elegido por ${NAMES[mode]} en cada muestra`}
          curves={[]}
          overlay={(scales) => <YAxisTitle box={scales.box} text="muestras" />}
        >
          {(scales) => (
            <g aria-hidden="true">
              {counts.map((count, k) => (
                <rect
                  key={k}
                  x={scales.x(k - BAR_WIDTH / 2)}
                  y={scales.y(count)}
                  width={scales.x(k + BAR_WIDTH / 2) - scales.x(k - BAR_WIDTH / 2)}
                  height={scales.y(0) - scales.y(count)}
                  fill={DATA_COLORS.primary}
                  fillOpacity={k === TRUE_SIZE ? 1 : 0.6}
                  stroke={k === TRUE_SIZE ? DATA_COLORS.tertiary : 'none'}
                  strokeWidth={2.5}
                />
              ))}
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
