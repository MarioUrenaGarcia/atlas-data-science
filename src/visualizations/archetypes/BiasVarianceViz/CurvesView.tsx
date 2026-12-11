import { useMemo } from 'react';
import type { TargetFunctionId } from '../../../lib/ml/datasets.ts';
import { fitPolynomial, meanSquaredError, predict } from '../../../lib/ml/regression.ts';
import { formatNumber } from '../../../lib/format/number.ts';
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
import { interpolate, splitData, TARGET_LABELS, UNIT } from './common.ts';
import type { BiasVarianceConfig } from './schema.ts';

const MAX_DEGREE = 15;
const REPLICATES = 30;
const DEGREES_PER_SECOND = 1.2;

interface CurvesViewProps {
  config: BiasVarianceConfig;
  conceptId: string;
  title: string;
}

/**
 * Training and test error as functions of the model capacity (the degree
 * of the polynomial). The training curve only falls; the test curve falls,
 * reaches a minimum and rises: the U shape that separates underfitting
 * from overfitting. Averaging over many data sets removes the luck of one
 * sample and shows the expected curves.
 */
export function CurvesView({ config, conceptId, title }: CurvesViewProps) {
  const initial = config.valores ?? {};
  const target: TargetFunctionId = config.objetivo ?? 'seno';
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('grado', 'Grado marcado', 'd', 0, MAX_DEGREE, 1, initial.grado ?? 3, 0),
      num('n', 'Puntos de entrenamiento', 'n', 10, 100, 1, initial.n ?? 20, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.05, 1, 0.05, initial.ruido ?? 0.3, 2),
      {
        type: 'toggle' as const,
        key: 'promedio',
        label: `Promediar sobre ${REPLICATES} conjuntos de datos`,
        default: (initial.promedio ?? 0) === 1,
      },
    ],
    [initial.grado, initial.n, initial.ruido, initial.promedio],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | boolean>;
  const degree = Number(v.grado);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const average = Boolean(v.promedio);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const curves = useMemo(() => {
    const degrees = Array.from({ length: MAX_DEGREE + 1 }, (_, d) => d);
    const train = new Array<number>(degrees.length).fill(0);
    const test = new Array<number>(degrees.length).fill(0);
    const sets = average ? REPLICATES : 1;
    for (let r = 0; r < sets; r += 1) {
      const data = splitData((seed.seed + r * 7919) >>> 0, target, n, sigma);
      for (const d of degrees) {
        const fit = fitPolynomial(data.train.x, data.train.y, d, UNIT);
        const f = (x: number) => predict(fit, x);
        train[d] = (train[d] ?? 0) + meanSquaredError(f, data.train.x, data.train.y) / sets;
        test[d] = (test[d] ?? 0) + meanSquaredError(f, data.test.x, data.test.y) / sets;
      }
    }
    return { degrees, train, test };
  }, [seed.seed, target, n, sigma, average]);
  const best = curves.test.indexOf(Math.min(...curves.test));
  const yMax = Math.max(1.2 * (curves.train[0] ?? 1), 3 * Math.min(...curves.test));
  const playback = usePlayback({
    step: () => parameters.set('grado', Math.min(MAX_DEGREE, degree + 1)),
    reset: () => parameters.set('grado', 0),
    rate: DEGREES_PER_SECOND,
    done: degree >= MAX_DEGREE,
    autoplay: false,
  });
  const trainAt = curves.train[degree] ?? 0;
  const testAt = curves.test[degree] ?? 0;
  const description =
    `${average ? `Promedio sobre ${REPLICATES} conjuntos` : 'Un conjunto'} de ${n} puntos de ${TARGET_LABELS[target].label} con σ = ${formatNumber(sigma, 2)}. ` +
    `Con grado ${degree}: error de entrenamiento ${formatNumber(trainAt, 3)} y de prueba ${formatNumber(testAt, 3)}. El menor error de prueba se alcanza con grado ${best}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'ECM de entrenamiento en d', value: formatNumber(trainAt, 3), color: DATA_COLORS.primary },
        { label: 'ECM de prueba en d', value: formatNumber(testAt, 3), color: DATA_COLORS.secondary },
        { label: 'Grado con menor error de prueba', value: String(best) },
        { label: 'Zona', value: degree < best ? 'subajuste' : degree > best ? 'sobreajuste' : 'óptimo' },
        { label: 'Ruido σ²', value: formatNumber(sigma * sigma, 3) },
      ]}
      legend={[
        { label: 'Error de entrenamiento', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Error de prueba', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Ruido σ²', color: DATA_COLORS.muted, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`d = ${degree}:\\quad \\widehat{\\text{ECM}}_{\\text{ent}} = ${formatNumber(trainAt, 3)},\\quad \\widehat{\\text{ECM}}_{\\text{prueba}} = ${formatNumber(testAt, 3)},\\quad d^{*} = ${best}`}
      />
      <FunctionPlot
        xDomain={[0, MAX_DEGREE]}
        yDomain={[0, yMax]}
        xLabel="grado del polinomio (capacidad)"
        label={description}
        curves={[
          { f: () => sigma * sigma, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
          { f: interpolate(curves.degrees, curves.train), color: DATA_COLORS.primary, width: 2.5 },
          { f: interpolate(curves.degrees, curves.test), color: DATA_COLORS.secondary, width: 2.5 },
        ]}
        background={({ x, box }) => (
          <g aria-hidden="true">
            <rect
              x={box.inner.left}
              y={box.inner.top}
              width={Math.max(0, x(best) - box.inner.left)}
              height={box.inner.height}
              fill={DATA_COLORS.primary}
              fillOpacity={0.06}
            />
            <rect
              x={x(best)}
              y={box.inner.top}
              width={Math.max(0, box.inner.left + box.inner.width - x(best))}
              height={box.inner.height}
              fill={DATA_COLORS.secondary}
              fillOpacity={0.06}
            />
            <text x={box.inner.left + 6} y={box.inner.top + 14} fontSize={12} fill="var(--color-text-muted)">
              subajuste
            </text>
            <text
              x={box.inner.left + box.inner.width - 6}
              y={box.inner.top + 14}
              fontSize={12}
              textAnchor="end"
              fill="var(--color-text-muted)"
            >
              sobreajuste
            </text>
          </g>
        )}
      >
        {({ x, y, box }) => (
          <g aria-hidden="true">
            <line
              x1={x(degree)}
              x2={x(degree)}
              y1={box.inner.top}
              y2={box.inner.top + box.inner.height}
              stroke={DATA_COLORS.text}
              strokeDasharray="4 3"
            />
            {curves.degrees.map((d) => (
              <g key={d}>
                <circle cx={x(d)} cy={y(Math.min(yMax, curves.train[d] ?? 0))} r={3} fill={DATA_COLORS.primary} />
                <circle cx={x(d)} cy={y(Math.min(yMax, curves.test[d] ?? 0))} r={3} fill={DATA_COLORS.secondary} />
              </g>
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
