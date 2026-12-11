import { useMemo } from 'react';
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
import { DEFAULT_NAMES, leastSquares, sumOfSquares, type Pair } from './common.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const STEPS = 30;
const STEPS_PER_SECOND = 6;
const X_RANGE: [number, number] = [0, 10];
const f3 = (x: number) => formatNumber(x, 3);
const f2 = (x: number) => formatNumber(x, 2);

interface R2ViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * The coefficient of determination as the share of the variation of y
 * that the line accounts for. The data come from a fixed true line plus
 * errors; the errors are drawn once from the seed and scaled by the noise
 * level, so the reproduction, which raises the noise from 0 to the chosen
 * value, shows the same points drifting away from the line while R squared
 * falls from 1.
 */
export function R2View({ config, conceptId, title }: R2ViewProps) {
  const names = config.nombres ?? DEFAULT_NAMES;
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('ordenada', 'Ordenada verdadera', 'β₀', -50, 200, 1, initial.ordenada ?? 10, 0),
      num('pendiente', 'Pendiente verdadera', 'β₁', -3, 3, 0.1, initial.pendiente ?? 1.5, 1),
      num('ruido', 'Desviación del ruido', 'σ', 0, 8, 0.1, initial.ruido ?? 2, 1),
      num('n', 'Número de observaciones', 'n', 5, 60, 1, initial.n ?? 25, 0),
    ],
    [initial.ordenada, initial.pendiente, initial.ruido, initial.n],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const intercept = Number(v.ordenada);
  const slope = Number(v.pendiente);
  const sigma = Number(v.ruido);
  const n = Number(v.n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const base = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: n }, (_, i) => ({
      x: X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * (i + 0.5)) / n,
      z: random.normal(0, 1),
    }));
  }, [seed.seed, n]);
  const [step, setStep] = useResettableState(`${seed.seed}|${n}|${sigma}|${slope}|${intercept}`, () => STEPS);
  const playback = usePlayback({
    step: () => setStep((s) => Math.min(STEPS, s + 1)),
    reset: () => setStep(() => 0),
    rate: STEPS_PER_SECOND,
    done: step >= STEPS,
    autoplay: false,
  });
  const noise = (sigma * step) / STEPS;
  const pairs: Pair[] = base.map((b) => ({ x: b.x, y: intercept + slope * b.x + noise * b.z }));
  const line = leastSquares(pairs) ?? { intercept: 0, slope: 0 };
  const mean = pairs.reduce((s, p) => s + p.y, 0) / pairs.length;
  const sst = pairs.reduce((s, p) => s + (p.y - mean) ** 2, 0);
  const sse = sumOfSquares(pairs, line);
  const r2 = sst > 0 ? 1 - sse / sst : 1;
  const yValues = base.map((b) => intercept + slope * b.x);
  const spread = Math.abs(slope) * 10 + 3 * Math.max(sigma, 0.5);
  const yDomain: [number, number] = [Math.min(...yValues) - spread * 0.35, Math.max(...yValues) + spread * 0.35];
  const description =
    `Recta verdadera ${f2(intercept)} + ${f2(slope)} x con ruido de desviación ${f2(noise)} y ${n} observaciones. ` +
    `La recta ajustada explica ${f2(100 * r2)} % de la variación: R cuadrada ${f3(r2)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Ruido actual σ', value: f2(noise) },
        { label: 'R cuadrada', value: f3(r2), color: DATA_COLORS.secondary },
        { label: 'Suma total (SST)', value: f2(sst) },
        { label: 'Suma residual (SSE)', value: f2(sse) },
        { label: 'Pendiente ajustada', value: f2(line.slope) },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Recta ajustada', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Recta verdadera', color: DATA_COLORS.tertiary, shape: 'dashed' as const },
        { label: 'Media de y', color: DATA_COLORS.muted, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={`R^2 = 1 - \\frac{\\text{SSE}}{\\text{SST}} = 1 - \\frac{${f2(sse)}}{${f2(sst)}} = ${f3(r2)}`} />
      <FunctionPlot
        xDomain={X_RANGE}
        yDomain={yDomain}
        aspect={0.6}
        xLabel={names.x}
        label={description}
        curves={[
          { f: () => mean, color: DATA_COLORS.muted, width: 1.2, dashed: true },
          { f: (x) => intercept + slope * x, color: DATA_COLORS.tertiary, width: 1.5, dashed: true },
          { f: (x) => line.intercept + line.slope * x, color: DATA_COLORS.secondary, width: 2.5 },
        ]}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {pairs.map((p, i) => (
              <circle key={i} cx={x(p.x)} cy={y(p.y)} r={4.5} fill={DATA_COLORS.primary} fillOpacity={0.85} />
            ))}
            {/* The share of the variation explained, as a vertical gauge at the right edge. */}
            <rect x={x(X_RANGE[1]) - 14} y={y(yDomain[1])} width={10} height={y(yDomain[0]) - y(yDomain[1])} fill={DATA_COLORS.grid} />
            <rect
              x={x(X_RANGE[1]) - 14}
              y={y(yDomain[0]) - (y(yDomain[0]) - y(yDomain[1])) * Math.max(0, r2)}
              width={10}
              height={(y(yDomain[0]) - y(yDomain[1])) * Math.max(0, r2)}
              fill={DATA_COLORS.secondary}
            />
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
