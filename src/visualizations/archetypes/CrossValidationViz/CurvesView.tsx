import { useMemo } from 'react';
import { kFoldAssignment, shuffledIndices } from '../../../lib/ml/validation.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { interpolate } from '../BiasVarianceViz/common.ts';
import { errorOn, fitModel, foldErrors, meanAndSd, sineData, sineTest } from './cvCore.ts';
import type { CrossValidationConfig } from './schema.ts';

const SIZES = [10, 15, 20, 30, 40, 60, 80, 120, 160, 200];
const REPEATS = 15;
const MAX_NEIGHBORS = 40;
const STEPS_PER_SECOND = 2;
const SPLIT_SALT = 0x3e55;
const f3 = (x: number) => formatNumber(x, 3);

interface CurvesViewProps {
  config: CrossValidationConfig;
  conceptId: string;
  title: string;
  kind: 'aprendizaje' | 'validacion';
}

/**
 * Two diagnostic curves. The learning curve plots training and
 * validation error against the number of training examples for a fixed
 * model: a wide gap that closes slowly means variance, two curves that
 * meet high above the noise mean bias. The validation curve plots both
 * errors against a hyperparameter, here the number of neighbors of k-NN,
 * on a fixed data set; the best value is where the validation error is lowest.
 */
export function CurvesView({ config, conceptId, title, kind }: CurvesViewProps) {
  const initial = config.valores ?? {};
  const learning = kind === 'aprendizaje';
  const definitions = useMemo<ParameterDefinition[]>(
    () =>
      learning
        ? [
            num('n', 'Ejemplos de entrenamiento marcados', 'n', SIZES[0] ?? 10, SIZES[SIZES.length - 1] ?? 200, 5, initial.n ?? 40, 0),
            num('grado', 'Grado del polinomio', 'd', 1, 9, 1, initial.grado ?? 3, 0),
            num('ruido', 'Desviación del ruido', 'σ', 0.1, 1, 0.05, initial.ruido ?? 0.3, 2),
          ]
        : [
            num('vecinos', 'Vecinos marcados', 'k', 1, MAX_NEIGHBORS, 1, initial.vecinos ?? 10, 0),
            num('n', 'Tamaño de la muestra', 'n', 40, 200, 10, initial.n ?? 80, 0),
            num('ruido', 'Desviación del ruido', 'σ', 0.1, 1, 0.05, initial.ruido ?? 0.3, 2),
          ],
    [learning, initial.n, initial.grado, initial.ruido, initial.vecinos],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const curves = useMemo(() => {
    if (learning) {
      const pool = sineData(seed.seed, SIZES[SIZES.length - 1] ?? 200, sigma);
      const test = sineTest(seed.seed, sigma);
      const testIdx = Array.from({ length: test.x.length }, (_, i) => i);
      const model = { kind: 'polinomio' as const, degree: Number(v.grado) };
      const random = new Random((seed.seed ^ SPLIT_SALT) >>> 0);
      const train: number[] = [];
      const valid: number[] = [];
      for (const size of SIZES) {
        let tr = 0;
        let va = 0;
        for (let r = 0; r < REPEATS; r += 1) {
          const idx = shuffledIndices(pool.x.length, random).slice(0, size);
          const f = fitModel(pool, idx, model);
          tr += errorOn(pool, idx, f) / REPEATS;
          va += errorOn(test, testIdx, f) / REPEATS;
        }
        train.push(tr);
        valid.push(va);
      }
      return { xs: SIZES, train, valid };
    }
    const n = Number(v.n);
    const data = sineData(seed.seed, n, sigma);
    const all = Array.from({ length: n }, (_, i) => i);
    const folds = kFoldAssignment(n, 5, new Random((seed.seed ^ SPLIT_SALT) >>> 0));
    const xs = Array.from({ length: MAX_NEIGHBORS }, (_, i) => i + 1);
    const train = xs.map((k) => errorOn(data, all, fitModel(data, all, { kind: 'vecinos', k })));
    const valid = xs.map((k) => meanAndSd(foldErrors(data, folds, 5, { kind: 'vecinos', k })).mean);
    return { xs, train, valid };
  }, [learning, seed.seed, sigma, v.grado, v.n]);
  const marker = learning ? Number(v.n) : Number(v.vecinos);
  const trainAt = interpolate(curves.xs, curves.train)(marker);
  const validAt = interpolate(curves.xs, curves.valid)(marker);
  const bestIndex = curves.valid.indexOf(Math.min(...curves.valid));
  const best = curves.xs[bestIndex] ?? 0;
  const yMax = Math.max(4 * sigma * sigma, Math.min(Math.max(...curves.valid), 3 * (curves.valid[curves.valid.length - 1] ?? 1)), 0.2) * 1.1;
  const key = learning ? 'n' : 'vecinos';
  const lastX = curves.xs[curves.xs.length - 1] ?? 0;
  const playback = usePlayback({
    step: () => {
      const next = learning ? SIZES.find((s) => s > marker) : marker + 1;
      if (next !== undefined) parameters.set(key, Math.min(lastX, next));
    },
    reset: () => parameters.set(key, curves.xs[0] ?? 1),
    rate: STEPS_PER_SECOND,
    done: marker >= lastX,
    autoplay: false,
  });
  const description = learning
    ? `Curva de aprendizaje de un polinomio de grado ${v.grado}: con ${marker} ejemplos, error de entrenamiento ${f3(trainAt)} y de validación ${f3(validAt)}; con ${lastX} ejemplos, ${f3(curves.train[curves.train.length - 1] ?? 0)} y ${f3(curves.valid[curves.valid.length - 1] ?? 0)}. El ruido aporta ${f3(sigma * sigma)}.`
    : `Curva de validación de k vecinos con ${v.n} datos: con k = ${marker}, error de entrenamiento ${f3(trainAt)} y de validación cruzada ${f3(validAt)}. El menor error de validación está en k = ${best}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Error de entrenamiento', value: f3(trainAt), color: DATA_COLORS.primary },
        { label: learning ? 'Error en datos nuevos' : 'Error de validación cruzada', value: f3(validAt), color: DATA_COLORS.secondary },
        { label: 'Brecha', value: f3(validAt - trainAt) },
        ...(learning
          ? [{ label: 'Piso del ruido σ²', value: f3(sigma * sigma) }]
          : [{ label: 'Mejor k en validación', value: String(best) }]),
      ]}
      legend={[
        { label: 'Entrenamiento', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Validación', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Ruido σ²', color: DATA_COLORS.muted, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          learning
            ? `n = ${marker}:\\quad \\widehat{\\text{ECM}}_{\\text{ent}} = ${f3(trainAt)},\\quad \\widehat{\\text{ECM}}_{\\text{val}} = ${f3(validAt)},\\quad \\sigma^2 = ${f3(sigma * sigma)}`
            : `k = ${marker}:\\quad \\widehat{\\text{ECM}}_{\\text{ent}} = ${f3(trainAt)},\\quad \\text{CV}_{(5)} = ${f3(validAt)},\\quad k^{*} = ${best}`
        }
      />
      <FunctionPlot
        xDomain={[curves.xs[0] ?? 0, lastX]}
        yDomain={[0, yMax]}
        xLabel={learning ? 'número de ejemplos de entrenamiento' : 'número de vecinos k (menos flexible hacia la derecha)'}
        label={description}
        curves={[
          { f: () => sigma * sigma, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
          { f: interpolate(curves.xs, curves.train), color: DATA_COLORS.primary, width: 2.5 },
          { f: interpolate(curves.xs, curves.valid), color: DATA_COLORS.secondary, width: 2.5 },
        ]}
      >
        {({ x, box }) => (
          <line aria-hidden="true" x1={x(marker)} x2={x(marker)} y1={box.inner.top} y2={box.inner.top + box.inner.height} stroke={DATA_COLORS.text} strokeDasharray="4 3" />
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
