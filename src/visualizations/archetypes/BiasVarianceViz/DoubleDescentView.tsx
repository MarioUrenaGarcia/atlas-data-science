import { useMemo } from 'react';
import { firstFeaturesTestError, weakFeatureProblem } from '../../../lib/ml/regression.ts';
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
import { interpolate } from './common.ts';
import type { BiasVarianceConfig } from './schema.ts';

const DIMENSION = 60;
const REPLICATES = 25;
const TEST_SIZE = 200;
const FEATURES_PER_SECOND = 4;

interface DoubleDescentViewProps {
  config: BiasVarianceConfig;
  conceptId: string;
  title: string;
}

/**
 * Linear regression on the first p of 60 features, every one of them a
 * little informative, fitted by minimum norm least squares with n points.
 * Below p = n the classical U appears; at p = n the fit must interpolate
 * the noise with a single solution and the test error spikes; beyond it
 * the minimum norm interpolant spreads the noise over many coordinates
 * and the test error descends a second time, often below the first minimum.
 */
export function DoubleDescentView({ config, conceptId, title }: DoubleDescentViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('p', 'Variables usadas por el modelo', 'p', 1, DIMENSION, 1, initial.p ?? 5, 0),
      num('n', 'Puntos de entrenamiento', 'n', 10, 40, 1, initial.n ?? 20, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.05, 1, 0.05, initial.ruido ?? 0.3, 2),
      num('caida', 'Caída de los coeficientes (βⱼ ∝ j^-a)', 'a', 0, 1.5, 0.1, initial.caida ?? 0.5, 1),
    ],
    [initial.p, initial.n, initial.ruido, initial.caida],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const p = Number(v.p);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const decay = Number(v.caida);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const curve = useMemo(() => {
    const random = new Random(seed.seed);
    const problems = Array.from({ length: REPLICATES }, () =>
      weakFeatureProblem(random, DIMENSION, n, TEST_SIZE, decay, sigma),
    );
    const counts = Array.from({ length: DIMENSION }, (_, i) => i + 1);
    const test: number[] = [];
    const norms: number[] = [];
    for (const count of counts) {
      let error = 0;
      let norm = 0;
      for (const problem of problems) {
        const result = firstFeaturesTestError(problem, count);
        error += result.test / REPLICATES;
        norm += result.norm / REPLICATES;
      }
      test.push(error);
      norms.push(norm);
    }
    return { counts, test, norms };
  }, [seed.seed, n, sigma, decay]);
  const testAt = curve.test[p - 1] ?? 0;
  const normAt = curve.norms[p - 1] ?? 0;
  const under = curve.test.slice(0, Math.max(1, n - 1));
  const over = curve.test.slice(n);
  const firstMinimum = Math.min(...under);
  const secondMinimum = over.length > 0 ? Math.min(...over) : Infinity;
  const yMax = 3 * Math.max(firstMinimum, curve.test[0] ?? 1);
  const playback = usePlayback({
    step: () => parameters.set('p', Math.min(DIMENSION, p + 1)),
    reset: () => parameters.set('p', 1),
    rate: FEATURES_PER_SECOND,
    done: p >= DIMENSION,
    autoplay: false,
  });
  const regime = p < n ? 'subparametrizado' : p === n ? 'umbral de interpolación' : 'sobreparametrizado';
  const description =
    `Mínimos cuadrados de norma mínima con ${p} de ${DIMENSION} variables y ${n} puntos, promedio de ${REPLICATES} conjuntos: régimen ${regime}, ` +
    `error de prueba ${formatNumber(testAt, 3)}. Mínimo antes del umbral ${formatNumber(firstMinimum, 3)}; ` +
    `en p = n vale ${formatNumber(curve.test[n - 1] ?? 0, 1)}; mínimo después del umbral ${Number.isFinite(secondMinimum) ? formatNumber(secondMinimum, 3) : 'no aplica'}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Variables p', value: String(p) },
        { label: 'Puntos n', value: String(n) },
        { label: 'Régimen', value: regime },
        { label: 'ECM de prueba promedio', value: formatNumber(testAt, 3), color: DATA_COLORS.secondary },
        { label: 'Norma media de los pesos', value: formatNumber(normAt, 2) },
        { label: 'Mínimo con p < n', value: formatNumber(firstMinimum, 3) },
        { label: 'Mínimo con p > n', value: Number.isFinite(secondMinimum) ? formatNumber(secondMinimum, 3) : 'no aplica' },
      ]}
      legend={[
        { label: 'Error de prueba promedio', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Umbral p = n', color: DATA_COLORS.text, shape: 'dashed' as const },
        { label: 'Ruido σ²', color: DATA_COLORS.muted, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\hat{\\mathbf{w}} = \\arg\\min \\{\\lVert \\mathbf{w} \\rVert : \\mathbf{w} \\text{ minimiza } \\lVert \\mathbf{y} - \\mathbf{X}_{${p}} \\mathbf{w} \\rVert\\},\\quad p = ${p}\\ ${p < n ? '<' : p === n ? '=' : '>'}\\ n = ${n},\\quad \\widehat{\\text{ECM}}_{\\text{prueba}} = ${formatNumber(testAt, 3)}`}
      />
      <FunctionPlot
        xDomain={[1, DIMENSION]}
        yDomain={[0, yMax]}
        xLabel="número de variables p (capacidad)"
        label={description}
        curves={[
          { f: () => sigma * sigma, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
          { f: interpolate(curve.counts, curve.test), color: DATA_COLORS.secondary, width: 2.5 },
        ]}
      >
        {({ x, y, box }) => (
          <g aria-hidden="true">
            <line
              x1={x(n)}
              x2={x(n)}
              y1={box.inner.top}
              y2={box.inner.top + box.inner.height}
              stroke={DATA_COLORS.text}
              strokeDasharray="5 4"
            />
            <text x={x(n) + 5} y={box.inner.top + 14} fontSize={12} fill="var(--color-text-muted)">
              p = n
            </text>
            <circle cx={x(p)} cy={y(Math.min(yMax, testAt))} r={6} fill={DATA_COLORS.secondary} stroke="var(--color-surface)" strokeWidth={2} />
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
