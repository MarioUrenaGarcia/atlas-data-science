import { useCallback, useMemo } from 'react';
import { kFoldAssignment, stratifiedAssignment } from '../../../lib/ml/validation.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import { FoldGrid } from './FoldGrid.tsx';
import type { CrossValidationConfig } from './schema.ts';

const MAX_DRAWS = 500;
const DRAWS_PER_SECOND = 1.5;
const QUICK_DRAWS = 100;

interface StratifiedViewProps {
  config: CrossValidationConfig;
  conceptId: string;
  title: string;
}

/**
 * Stratified k-fold: with a rare class, a random split can leave some
 * folds with no positive cases at all, and their metrics become useless.
 * Stratifying deals each class to the folds separately so every fold keeps
 * the overall proportion. Each step of playback draws a new split and the
 * panel counts how often a fold ended up without positives.
 */
export function StratifiedView({ config, conceptId, title }: StratifiedViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('k', 'Número de pliegues', 'k', 2, 10, 1, initial.k ?? 5, 0),
      num('n', 'Tamaño de la muestra', 'n', 20, 200, 10, initial.n ?? 60, 0),
      num('prevalencia', 'Proporción de la clase rara', 'π', 0.02, 0.5, 0.01, initial.prevalencia ?? 0.1, 2),
      { type: 'toggle' as const, key: 'estratificar', label: 'Estratificar por clase', default: (initial.estratificar ?? 0) === 1 },
    ],
    [initial.k, initial.n, initial.prevalencia, initial.estratificar],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | boolean>;
  const k = Number(v.k);
  const n = Number(v.n);
  const prevalence = Number(v.prevalencia);
  const stratify = Boolean(v.estratificar);
  const positives = Math.max(1, Math.round(n * prevalence));
  const labels = useMemo(() => Array.from({ length: n }, (_, i) => (i < positives ? 1 : 0)), [n, positives]);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random) => (stratify ? stratifiedAssignment(labels, k, random) : kFoldAssignment(n, k, random)),
    [stratify, labels, k, n],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${k}|${n}|${positives}|${stratify}`, draw, {
    max: MAX_DRAWS,
    rate: DRAWS_PER_SECOND,
    initial: 1,
  });
  const assignment = samples[samples.length - 1] ?? labels.map(() => 0);
  const perFold = Array.from({ length: k }, (_, f) => labels.filter((l, i) => l === 1 && assignment[i] === f).length);
  const sizes = Array.from({ length: k }, (_, f) => assignment.filter((a) => a === f).length);
  const shares = perFold.map((p, f) => (sizes[f] ? p / (sizes[f] ?? 1) : 0));
  const emptyDraws = samples.filter((a) => Array.from({ length: k }, (_, f) => labels.some((l, i) => l === 1 && a[i] === f)).includes(false)).length;
  const description =
    `${n} casos con ${positives} de la clase rara repartidos en ${k} pliegues ${stratify ? 'estratificados' : 'al azar'}. ` +
    `Positivos por pliegue: ${perFold.join(', ')}. En ${emptyDraws} de ${samples.length} divisiones algún pliegue quedó sin positivos.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK_DRAWS} onClick={() => stepMany(QUICK_DRAWS)} />}
      readouts={[
        { label: 'Positivos por pliegue', value: perFold.join(', '), color: DATA_COLORS.secondary },
        { label: 'Esperado por pliegue', value: formatNumber(positives / k, 2) },
        { label: 'Divisiones probadas', value: String(samples.length) },
        { label: 'Divisiones con un pliegue sin positivos', value: `${emptyDraws} (${formatNumber((100 * emptyDraws) / Math.max(1, samples.length), 1)} %)`, color: DATA_COLORS.primary },
      ]}
      legend={[
        { label: 'Validación', color: DATA_COLORS.secondary },
        { label: 'Entrenamiento', color: DATA_COLORS.primary },
        { label: 'Caso de la clase rara (franja inferior)', color: DATA_COLORS.text },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{positivos esperados por pliegue} = \\frac{${positives}}{${k}} = ${formatNumber(positives / k, 2)},\\quad \\text{obtenidos: } ${perFold.join(',\\ ')}`}
      />
      <FoldGrid
        label={description}
        assignment={assignment}
        folds={k}
        active={-1}
        errors={shares}
        errorsLabel="proporción de positivos"
        sampleColors={labels.map((l) => (l === 1 ? DATA_COLORS.text : DATA_COLORS.grid))}
      />
    </VizFrame>
  );
}
