import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { vif } from '../../../lib/regression/diagnostics.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';

const N = 80;
const STEPS = 20;
const STEPS_PER_SECOND = 4;
/** Smallest top of the bar scale, so the usual thresholds 5 and 10 always show. */
const MIN_TOP = 15;
const TICK_STEP = 5;
const NAMES = ['superficie', 'recámaras', 'baños'];
const f2 = (x: number) => formatNumber(x, 2);

interface VifViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * Variance inflation factors of three predictors, where the third is a
 * mix of the first two plus independent noise. The weight of that noise
 * falls as the dependence grows; the R squared of the third on the other
 * two rises and every VIF = 1 / (1 - R_j^2) grows with it. The
 * reproduction raises the dependence from 0 to the chosen value.
 */
export function VifView({ config, conceptId, title }: VifViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('dependencia', 'Dependencia de baños respecto a superficie y recámaras', 'λ', 0, 0.99, 0.01, initial.dependencia ?? 0.9, 2),
      num('rho', 'Correlación entre superficie y recámaras', 'ρ', 0, 0.9, 0.05, initial.rho ?? 0.3, 2),
    ],
    [initial.dependencia, initial.rho],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const target = Number(v.dependencia);
  const rho = Number(v.rho);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const base = useMemo(() => {
    const random = new Random(seed.seed);
    const z1 = Array.from({ length: N }, () => random.normal(0, 1));
    const z2 = Array.from({ length: N }, () => random.normal(0, 1));
    const z3 = Array.from({ length: N }, () => random.normal(0, 1));
    return { z1, z2, z3 };
  }, [seed.seed]);
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${target}|${rho}`,
    autoplay: false,
    startAtEnd: true,
  });
  const lambda = (target * index) / STEPS;
  const x1 = base.z1;
  const x2 = base.z1.map((value, i) => rho * value + Math.sqrt(1 - rho * rho) * (base.z2[i] ?? 0));
  const x3 = x1.map((value, i) => lambda * (value + (x2[i] ?? 0)) / Math.SQRT2 + Math.sqrt(1 - lambda * lambda) * (base.z3[i] ?? 0));
  const factors = vif([x1, x2, x3]);
  const r2 = factors.map((f) => 1 - 1 / f);
  const aux = ols(designMatrix([x1, x2]), x3);
  const description =
    `Con dependencia ${f2(lambda)}, baños se explica por superficie y recámaras con R cuadrada ${f2(aux?.r2 ?? 0)}. ` +
    `Factores de inflación: ${NAMES.map((name, j) => `${name} ${f2(factors[j] ?? 0)}`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Dependencia actual', value: f2(lambda) },
        ...NAMES.map((name, j) => ({ label: `VIF de ${name} (R² con las demás ${f2(r2[j] ?? 0)})`, value: f2(factors[j] ?? 0), color: seriesColor(j) })),
      ]}
      legend={[
        ...NAMES.map((name, j) => ({ label: name, color: seriesColor(j) })),
        { label: 'Umbrales usuales 5 y 10', color: DATA_COLORS.negative, shape: 'dashed' as const },
      ]}
      description={description}
      dataTable={{
        caption: 'Factor de inflación de la varianza por predictor',
        columns: ['predictor', 'R² con las demás', 'VIF'],
        rows: NAMES.map((name, j) => [name, f2(r2[j] ?? 0), f2(factors[j] ?? 0)]),
      }}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\text{VIF}_j = \\frac{1}{1 - R_j^2}:\\quad ${NAMES.map((name, j) => `\\text{${name}}\\ ${f2(factors[j] ?? 0)}`).join(',\\ ')}`}
      />
      <ChartSvg label={description} aspect={0.5} minHeight={220} maxHeight={340} margins={{ left: 52, right: 16, top: 16, bottom: 36 }}>
        {(box) => {
          // The scale grows with the largest factor so every bar and its label stay inside the chart.
          const top = Math.max(MIN_TOP, Math.ceil((Math.max(...factors) * 1.12) / TICK_STEP) * TICK_STEP);
          const step = top > 50 ? 4 * TICK_STEP : top > 25 ? 2 * TICK_STEP : TICK_STEP;
          const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step);
          const y = (value: number) => box.inner.top + box.inner.height * (1 - value / top);
          const barWidth = box.inner.width / (NAMES.length * 2);
          return (
            <g aria-hidden="true">
              {[...new Set([...ticks, 5, 10])].sort((a, b) => a - b).map((tick) => (
                <g key={tick}>
                  <line x1={box.inner.left} x2={box.inner.left + box.inner.width} y1={y(tick)} y2={y(tick)} stroke={tick === 5 || tick === 10 ? DATA_COLORS.negative : DATA_COLORS.grid} strokeDasharray={tick === 5 || tick === 10 ? '5 4' : undefined} />
                  <text x={box.inner.left - 6} y={y(tick) + 4} fontSize={11} textAnchor="end" fill="var(--color-text-muted)">
                    {tick}
                  </text>
                </g>
              ))}
              {NAMES.map((name, j) => {
                const x = box.inner.left + barWidth * (0.5 + 2 * j);
                const value = factors[j] ?? 0;
                return (
                  <g key={name}>
                    <rect x={x} y={y(value)} width={barWidth} height={box.inner.top + box.inner.height - y(value)} fill={seriesColor(j)} fillOpacity={0.85} />
                    <text x={x + barWidth / 2} y={y(value) - 6} fontSize={12} textAnchor="middle" fill="var(--color-text)">
                      {f2(value)}
                    </text>
                    <text x={x + barWidth / 2} y={box.inner.top + box.inner.height + 16} fontSize={12} textAnchor="middle" fill="var(--color-text)">
                      {name}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
