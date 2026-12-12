import { useCallback, useMemo } from 'react';
import { holdout } from '../../../lib/ml/validation.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Bars } from '../../core/svg/Bars.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import { errorOn, fitModel, meanAndSd, sineData, sineTest } from './cvCore.ts';
import { FoldGrid } from './FoldGrid.tsx';
import type { CrossValidationConfig } from './schema.ts';

const MAX_SPLITS = 400;
const SPLITS_PER_SECOND = 2;
const QUICK_SPLITS = 50;
const BINS = 24;
const f3 = (x: number) => formatNumber(x, 3);

interface HoldoutViewProps {
  config: CrossValidationConfig;
  conceptId: string;
  title: string;
}

/**
 * Hold-out validation: the data are split once into training and test
 * parts, the model is fitted on the first and evaluated on the second.
 * Each step of playback draws another split of the same data; the spread
 * of the estimates shows how much a single hold-out depends on luck,
 * especially with few test points.
 */
export function HoldoutView({ config, conceptId, title }: HoldoutViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('prueba', 'Fracción reservada para prueba', 'f', 0.1, 0.5, 0.05, initial.prueba ?? 0.2, 2),
      num('n', 'Tamaño de la muestra', 'n', 20, 200, 10, initial.n ?? 40, 0),
      num('grado', 'Grado del polinomio', 'd', 1, 9, 1, initial.grado ?? 3, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.1, 1, 0.05, initial.ruido ?? 0.3, 2),
    ],
    [initial.prueba, initial.n, initial.grado, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const fraction = Number(v.prueba);
  const n = Number(v.n);
  const degree = Number(v.grado);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => sineData(seed.seed, n, sigma), [seed.seed, n, sigma]);
  const test = useMemo(() => sineTest(seed.seed, sigma), [seed.seed, sigma]);
  const model = useMemo(() => ({ kind: 'polinomio' as const, degree }), [degree]);
  const draw = useCallback(
    (random: Random) => {
      const split = holdout(n, fraction, random);
      return { split, estimate: errorOn(data, split.test, fitModel(data, split.train, model)) };
    },
    [n, fraction, data, model],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${n}|${fraction}|${degree}|${sigma}`, draw, {
    max: MAX_SPLITS,
    rate: SPLITS_PER_SECOND,
    initial: 1,
  });
  const last = samples[samples.length - 1];
  const assignment = Array.from({ length: n }, () => 1);
  last?.split.test.forEach((i) => {
    assignment[i] = 0;
  });
  // Samples are drawn in order of x, so the grid reads left to right like the data.
  const order = data.x.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x).map((p) => p.i);
  const shownAssignment = order.map((i) => assignment[i] ?? 1);
  const estimates = samples.map((s) => s.estimate);
  const stats = meanAndSd(estimates);
  const trueError = useMemo(() => {
    const all = Array.from({ length: n }, (_, i) => i);
    return errorOn(test, Array.from({ length: test.x.length }, (_, i) => i), fitModel(data, all, model));
  }, [data, test, n, model]);
  const top = Math.max(stats.mean + 3 * stats.sd, ...estimates, trueError) * 1.1 || 1;
  const width = top / BINS;
  const counts = new Array<number>(BINS).fill(0);
  for (const e of estimates) counts[Math.min(BINS - 1, Math.floor(e / width))] = (counts[Math.min(BINS - 1, Math.floor(e / width))] ?? 0) + 1;
  const bars = counts.map((c, i) => ({ x0: i * width, x1: (i + 1) * width, value: c }));
  const description =
    `${samples.length} divisiones distintas de ${n} datos, con ${Math.round(n * fraction)} para prueba. Última estimación del error ${f3(last?.estimate ?? 0)}; ` +
    `las estimaciones tienen media ${f3(stats.mean)} y desviación ${f3(stats.sd)}. El error real del modelo entrenado con todos los datos es ${f3(trueError)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK_SPLITS} onClick={() => stepMany(QUICK_SPLITS)} />}
      readouts={[
        { label: 'Datos de entrenamiento / prueba', value: `${n - Math.round(n * fraction)} / ${Math.round(n * fraction)}` },
        { label: 'Estimación de la última división', value: f3(last?.estimate ?? 0), color: DATA_COLORS.secondary },
        { label: 'Divisiones probadas', value: String(samples.length) },
        { label: 'Media de las estimaciones', value: f3(stats.mean) },
        { label: 'Desviación entre divisiones', value: f3(stats.sd) },
        { label: 'Error real (400 datos nuevos)', value: f3(trueError), color: DATA_COLORS.primary },
      ]}
      legend={[
        { label: 'Entrenamiento', color: DATA_COLORS.primary },
        { label: 'Prueba', color: DATA_COLORS.secondary },
        { label: 'Error real', color: DATA_COLORS.text, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\widehat{\\text{ECM}}_{\\text{prueba}} = \\frac{1}{${Math.round(n * fraction)}}\\sum_{i \\in \\text{prueba}} (y_i - \\hat f(x_i))^2 = ${f3(last?.estimate ?? 0)},\\quad \\text{desviación entre divisiones} = ${f3(stats.sd)}`}
      />
      <FoldGrid label={description} assignment={shownAssignment} folds={1} active={0} rowLabels={['división']} />
      <FunctionPlot
        xDomain={[0, top]}
        yDomain={[0, Math.max(1, ...counts) * 1.15]}
        aspect={0.42}
        xLabel="error estimado en cada división"
        label={description}
        curves={[]}
        background={({ x, y }) => <Bars bars={bars} xScale={x} yScale={y} color={DATA_COLORS.secondary} opacity={0.7} />}
      >
        {({ x, box }) => (
          <line aria-hidden="true" x1={x(trueError)} x2={x(trueError)} y1={box.inner.top} y2={box.inner.top + box.inner.height} stroke={DATA_COLORS.text} strokeWidth={2} strokeDasharray="6 4" />
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
