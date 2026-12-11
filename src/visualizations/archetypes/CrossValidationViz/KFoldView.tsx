import { useMemo, useState } from 'react';
import { kFoldAssignment } from '../../../lib/ml/validation.ts';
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
import { errorOn, fitModel, foldErrors, meanAndSd, sineData, sineTest, UNIT } from './cvCore.ts';
import { FoldGrid } from './FoldGrid.tsx';
import type { CrossValidationConfig } from './schema.ts';

const FOLDS_PER_SECOND = 1.5;
const SPLIT_SALT = 0x4b1d;
const f3 = (x: number) => formatNumber(x, 3);

interface KFoldViewProps {
  config: CrossValidationConfig;
  conceptId: string;
  title: string;
  leaveOneOut: boolean;
}

/**
 * k-fold cross validation: the data are split into k folds, each fold is
 * used once for validation while the others train the model, and the k
 * errors are averaged. Every point is used for validation exactly once.
 * With k equal to n it becomes leave-one-out. Playback moves through the
 * folds and the second tab shows the fit of the current fold.
 */
export function KFoldView({ config, conceptId, title, leaveOneOut }: KFoldViewProps) {
  const initial = config.valores ?? {};
  const [view, setView] = useState<string>('pliegues');
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      ...(leaveOneOut ? [] : [num('k', 'Número de pliegues', 'k', 2, 20, 1, initial.k ?? 5, 0)]),
      num('n', 'Tamaño de la muestra', 'n', 10, leaveOneOut ? 60 : 200, 5, initial.n ?? (leaveOneOut ? 20 : 40), 0),
      num('grado', 'Grado del polinomio', 'd', 1, 9, 1, initial.grado ?? 3, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.1, 1, 0.05, initial.ruido ?? 0.3, 2),
    ],
    [leaveOneOut, initial.k, initial.n, initial.grado, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const n = Number(v.n);
  const k = leaveOneOut ? n : Math.min(n, Number(v.k));
  const degree = Number(v.grado);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => sineData(seed.seed, n, sigma), [seed.seed, n, sigma]);
  const test = useMemo(() => sineTest(seed.seed, sigma), [seed.seed, sigma]);
  const model = useMemo(() => ({ kind: 'polinomio' as const, degree }), [degree]);
  const assignment = useMemo(() => {
    // Folds follow the order of x in leave-one-out so the grid reads as a diagonal.
    if (leaveOneOut) {
      const order = data.x.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x);
      const fold = new Array<number>(n).fill(0);
      order.forEach((p, rank) => {
        fold[p.i] = rank;
      });
      return fold;
    }
    return kFoldAssignment(n, k, new Random((seed.seed ^ SPLIT_SALT) >>> 0));
  }, [leaveOneOut, data, n, k, seed.seed]);
  const errors = useMemo(() => foldErrors(data, assignment, k, model), [data, assignment, k, model]);
  const [active, setActive] = useState(0);
  const current = Math.min(active, k - 1);
  const playback = usePlayback({
    step: () => setActive((a) => Math.min(k - 1, a + 1)),
    reset: () => setActive(0),
    rate: FOLDS_PER_SECOND,
    done: current >= k - 1,
    autoplay: false,
  });
  const stats = meanAndSd(errors);
  const all = useMemo(() => Array.from({ length: n }, (_, i) => i), [n]);
  const trueError = useMemo(
    () => errorOn(test, Array.from({ length: test.x.length }, (_, i) => i), fitModel(data, all, model)),
    [test, data, all, model],
  );
  const train = all.filter((i) => assignment[i] !== current);
  const valid = all.filter((i) => assignment[i] === current);
  const fit = fitModel(data, train, model);
  const order = data.x.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x).map((p) => p.i);
  const description =
    `${leaveOneOut ? 'Dejando uno fuera' : `Validación cruzada con ${k} pliegues`} sobre ${n} datos. Pliegue ${current + 1}: error ${f3(errors[current] ?? 0)}. ` +
    `Promedio de los ${k} pliegues ${f3(stats.mean)} con desviación ${f3(stats.sd)}; error real del modelo con todos los datos ${f3(trueError)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      views={{
        options: [
          { value: 'pliegues', label: 'Pliegues y errores' },
          { value: 'ajuste', label: 'Ajuste del pliegue actual' },
        ],
        value: view,
        onChange: setView,
      }}
      readouts={[
        { label: 'Pliegue actual', value: `${current + 1} de ${k}` },
        { label: 'Datos para entrenar en cada pliegue', value: String(n - valid.length) },
        { label: 'Error del pliegue actual', value: f3(errors[current] ?? 0), color: DATA_COLORS.secondary },
        { label: 'Estimación por validación cruzada', value: f3(stats.mean), color: DATA_COLORS.primary },
        { label: 'Desviación entre pliegues', value: f3(stats.sd) },
        { label: 'Error real (400 datos nuevos)', value: f3(trueError) },
      ]}
      legend={[
        { label: 'Entrenamiento', color: DATA_COLORS.primary },
        { label: 'Validación', color: DATA_COLORS.secondary },
        ...(view === 'ajuste' ? [{ label: 'Ajuste con los datos de entrenamiento', color: DATA_COLORS.text, shape: 'line' as const }] : []),
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{CV}_{(${k})} = \\frac{1}{${k}}\\sum_{j=1}^{${k}} \\widehat{\\text{ECM}}_j = ${f3(stats.mean)},\\quad \\widehat{\\text{ECM}}_{${current + 1}} = ${f3(errors[current] ?? 0)}`}
      />
      {view === 'pliegues' ? (
        <FoldGrid
          label={description}
          assignment={order.map((i) => assignment[i] ?? 0)}
          folds={k}
          active={current}
          errors={errors}
        />
      ) : (
        <FunctionPlot
          xDomain={UNIT}
          yDomain={[-2, 2]}
          label={description}
          curves={[{ f: fit, color: DATA_COLORS.text, width: 2.5 }]}
        >
          {({ x, y }) => (
            <g aria-hidden="true">
              {all.map((i) => (
                <circle
                  key={i}
                  cx={x(data.x[i] ?? 0)}
                  cy={y(data.y[i] ?? 0)}
                  r={assignment[i] === current ? 5.5 : 3.5}
                  fill={assignment[i] === current ? DATA_COLORS.secondary : DATA_COLORS.primary}
                  fillOpacity={assignment[i] === current ? 1 : 0.5}
                />
              ))}
            </g>
          )}
        </FunctionPlot>
      )}
    </VizFrame>
  );
}
