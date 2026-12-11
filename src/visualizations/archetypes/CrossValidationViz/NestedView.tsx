import { useMemo, useState } from 'react';
import { kFoldAssignment } from '../../../lib/ml/validation.ts';
import type { RegressionData } from '../../../lib/ml/datasets.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { errorOn, fitModel, foldErrors, meanAndSd, sineData, sineTest } from './cvCore.ts';
import { FoldGrid } from './FoldGrid.tsx';
import type { CrossValidationConfig } from './schema.ts';

const OUTER = 5;
const INNER = 4;
const MAX_DEGREE = 12;
const FOLDS_PER_SECOND = 1;
const SPLIT_SALT = 0x77a1;
const f3 = (x: number) => formatNumber(x, 3);

/** Degree with the lowest inner cross validation error on a subset of the data. */
function selectDegree(data: RegressionData, indices: readonly number[], seed: number): { degree: number; error: number } {
  const sub: RegressionData = { x: indices.map((i) => data.x[i] ?? 0), y: indices.map((i) => data.y[i] ?? 0) };
  const folds = kFoldAssignment(sub.x.length, INNER, new Random(seed));
  let best = { degree: 0, error: Infinity };
  for (let d = 0; d <= MAX_DEGREE; d += 1) {
    const error = meanAndSd(foldErrors(sub, folds, INNER, { kind: 'polinomio', degree: d })).mean;
    if (error < best.error) best = { degree: d, error };
  }
  return best;
}

interface NestedViewProps {
  config: CrossValidationConfig;
  conceptId: string;
  title: string;
}

/**
 * Nested cross validation. Choosing the degree with the lowest cross
 * validation error and then reporting that same error is optimistic: the
 * minimum of several noisy estimates is biased downward. The nested
 * version repeats the whole selection inside each outer training part
 * and evaluates the chosen model on the outer fold it never saw.
 */
export function NestedView({ config, conceptId, title }: NestedViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('n', 'Tamaño de la muestra', 'n', 30, 150, 5, initial.n ?? 40, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.1, 1, 0.05, initial.ruido ?? 0.4, 2),
    ],
    [initial.n, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => sineData(seed.seed, n, sigma), [seed.seed, n, sigma]);
  const test = useMemo(() => sineTest(seed.seed, sigma), [seed.seed, sigma]);
  const result = useMemo(() => {
    const all = Array.from({ length: n }, (_, i) => i);
    const naive = selectDegree(data, all, (seed.seed ^ SPLIT_SALT) >>> 0);
    const outer = kFoldAssignment(n, OUTER, new Random((seed.seed ^ (SPLIT_SALT + 1)) >>> 0));
    const folds = Array.from({ length: OUTER }, (_, f) => {
      const train = all.filter((i) => outer[i] !== f);
      const valid = all.filter((i) => outer[i] === f);
      const chosen = selectDegree(data, train, (seed.seed + f) >>> 0);
      return { degree: chosen.degree, error: errorOn(data, valid, fitModel(data, train, { kind: 'polinomio', degree: chosen.degree })) };
    });
    const finalFit = fitModel(data, all, { kind: 'polinomio', degree: naive.degree });
    const trueError = errorOn(test, Array.from({ length: test.x.length }, (_, i) => i), finalFit);
    return { naive, outer, folds, trueError };
  }, [data, test, n, seed.seed]);
  const [active, setActive] = useState(0);
  const playback = usePlayback({
    step: () => setActive((a) => Math.min(OUTER - 1, a + 1)),
    reset: () => setActive(0),
    rate: FOLDS_PER_SECOND,
    done: active >= OUTER - 1,
    autoplay: false,
  });
  const nested = meanAndSd(result.folds.map((f) => f.error)).mean;
  const order = data.x.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x).map((p) => p.i);
  const description =
    `${n} datos. Elegir el grado con validación cruzada da d = ${result.naive.degree} con error ${f3(result.naive.error)}; ` +
    `la validación anidada estima ${f3(nested)} y el error real del modelo elegido es ${f3(result.trueError)}. ` +
    `Grados elegidos en los pliegues externos: ${result.folds.map((f) => f.degree).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Grado elegido con todos los datos', value: String(result.naive.degree) },
        { label: 'Error reportado sin anidar', value: f3(result.naive.error), color: DATA_COLORS.secondary },
        { label: 'Estimación anidada', value: f3(nested), color: DATA_COLORS.primary },
        { label: 'Error real del modelo elegido', value: f3(result.trueError) },
        { label: `Pliegue externo ${active + 1}: grado elegido`, value: String(result.folds[active]?.degree ?? 0) },
      ]}
      legend={[
        { label: 'Prueba externa', color: DATA_COLORS.secondary },
        { label: 'Entrenamiento externo (con su propia validación interna)', color: DATA_COLORS.primary },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{sin anidar: } \\min_d \\text{CV}(d) = ${f3(result.naive.error)},\\quad \\text{anidada: } \\frac{1}{${OUTER}}\\sum_{j} \\widehat{\\text{ECM}}_j(\\hat d_j) = ${f3(nested)},\\quad R = ${f3(result.trueError)}`}
      />
      <FoldGrid
        label={description}
        assignment={order.map((i) => result.outer[i] ?? 0)}
        folds={OUTER}
        active={active}
        errors={result.folds.map((f) => f.error)}
        errorsLabel="error externo"
        rowLabels={result.folds.map((f, j) => `ext. ${j + 1}, d = ${f.degree}`)}
      />
    </VizFrame>
  );
}
