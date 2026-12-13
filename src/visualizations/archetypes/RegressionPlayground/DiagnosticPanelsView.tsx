import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/continuous.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { influence } from '../../../lib/regression/diagnostics.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { diagnosticData, type DiagnosticProblem } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const STANDARD = normal(0, 1);
const STEPS_PER_SECOND = 1.5;
/** Half width, in observations, of the running mean drawn as the trend of each panel. */
const SMOOTH_HALF = 5;
const COOK_LEVELS = [0.5, 1];
const f2 = (x: number) => formatNumber(x, 2);

const PROBLEM_LABELS: Record<DiagnosticProblem, string> = {
  ninguno: 'ninguno',
  curvatura: 'relación curva',
  heterocedasticidad: 'varianza creciente',
  'colas-pesadas': 'errores de colas pesadas',
  atipico: 'un punto atípico con apalancamiento',
};

/** Running mean of y over points sorted by x, the trend line drawn in the residual panels. */
function runningMean(points: readonly { x: number; y: number }[]): { x: number; y: number }[] {
  const sorted = [...points].sort((a, b) => a.x - b.x);
  return sorted.map((p, i) => {
    const window = sorted.slice(Math.max(0, i - SMOOTH_HALF), i + SMOOTH_HALF + 1);
    return { x: p.x, y: window.reduce((s, q) => s + q.y, 0) / window.length };
  });
}

interface DiagnosticPanelsViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * The four standard residual plots of a fitted line, linked: residuals
 * against fitted values, normal QQ plot, scale-location and standardized
 * residuals against leverage with Cook's distance contours. The selector
 * plants a problem in the data; the reproduction walks through the
 * observations from the most to the least influential and highlights the
 * current one in all four panels. Clicking a point also selects it.
 */
export function DiagnosticPanelsView({ config, conceptId, title }: DiagnosticPanelsViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'problema',
        label: 'Problema en los datos',
        options: (Object.keys(PROBLEM_LABELS) as DiagnosticProblem[]).map((value) => ({ value, label: PROBLEM_LABELS[value] })),
        default: config.problema ?? 'curvatura',
      },
      num('n', 'Número de observaciones', 'n', 20, 200, 1, initial.n ?? 60, 0),
    ],
    [config.problema, initial.n],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const problem = v.problema as DiagnosticProblem;
  const n = Number(v.n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => diagnosticData(new Random(seed.seed), n, problem), [seed.seed, n, problem]);
  const x = designMatrix([data.map((p) => p.x)]);
  const fit = ols(x, data.map((p) => p.y));
  const measures = fit ? influence(x, fit) : null;
  const fitted = fit?.fitted ?? [];
  const standardized = measures?.standardized ?? [];
  const leverage = measures?.leverage ?? [];
  const cook = measures?.cooksDistance ?? [];
  const order = cook.map((d, i) => ({ d, i })).sort((a, b) => b.d - a.d).map((c) => c.i);
  const { index, playback } = useStepTimeline({
    count: Math.max(0, n - 1),
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${n}|${problem}`,
    autoplay: false,
  });
  const selected = order[index] ?? 0;
  const select = (i: number) => playback.timeline?.goTo(order.indexOf(i));
  const qqPairs = standardized.map((z, i) => ({ z, i })).sort((a, b) => a.z - b.z).map((p, rank) => ({ ...p, theoretical: STANDARD.quantile((rank + 0.625) / (n + 0.25)) }));
  const residualTrend = runningMean(fitted.map((f, i) => ({ x: f, y: fit?.residuals[i] ?? 0 })));
  const scaleTrend = runningMean(fitted.map((f, i) => ({ x: f, y: Math.sqrt(Math.abs(standardized[i] ?? 0)) })));
  const fitDomain: [number, number] = [Math.min(...fitted), Math.max(...fitted)];
  const pad = (fitDomain[1] - fitDomain[0]) * 0.06 || 1;
  const fDomain: [number, number] = [fitDomain[0] - pad, fitDomain[1] + pad];
  const residualLimit = Math.max(1, ...(fit?.residuals ?? []).map((e) => Math.abs(e))) * 1.15;
  const zLimit = Math.max(3, ...standardized.map((z) => Math.abs(z))) * 1.1;
  const hMax = Math.min(1, Math.max(0.1, ...leverage) * 1.15);
  const p = fit?.p ?? 2;
  const cookContour = (level: number, sign: number) => (h: number) => sign * Math.sqrt((level * p * (1 - h)) / Math.max(1e-9, h));
  const description =
    `Problema plantado: ${PROBLEM_LABELS[problem]}, ${n} observaciones. Observación resaltada ${selected + 1}: ` +
    `valor ajustado ${f2(fitted[selected] ?? 0)}, residuo estandarizado ${f2(standardized[selected] ?? 0)}, ` +
    `apalancamiento ${f2(leverage[selected] ?? 0)} y distancia de Cook ${f2(cook[selected] ?? 0)}. ` +
    `Mayor distancia de Cook ${f2(cook[order[0] ?? 0] ?? 0)}.`;

  const dot = (i: number, cx: number, cy: number) => (
    <circle
      key={i}
      cx={cx}
      cy={cy}
      r={i === selected ? 6 : 3}
      fill={i === selected ? DATA_COLORS.secondary : DATA_COLORS.primary}
      fillOpacity={i === selected ? 1 : 0.6}
      stroke={i === selected ? 'var(--color-surface)' : 'none'}
      strokeWidth={1.5}
      style={{ cursor: 'pointer' }}
      onClick={() => select(i)}
    />
  );
  const trend = (points: { x: number; y: number }[], sx: (value: number) => number, sy: (value: number) => number) => (
    <polyline points={points.map((q) => `${sx(q.x)},${sy(q.y)}`).join(' ')} fill="none" stroke={DATA_COLORS.tertiary} strokeWidth={2} />
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Observación resaltada', value: `${selected + 1} (lugar ${index + 1} por influencia)`, color: DATA_COLORS.secondary },
        { label: 'Residuo estandarizado', value: f2(standardized[selected] ?? 0) },
        { label: 'Apalancamiento', value: f2(leverage[selected] ?? 0) },
        { label: 'Distancia de Cook', value: f2(cook[selected] ?? 0) },
        { label: 'Mayor distancia de Cook', value: f2(cook[order[0] ?? 0] ?? 0) },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Observación resaltada', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Tendencia (media móvil)', color: DATA_COLORS.tertiary, shape: 'line' as const },
        { label: 'Distancia de Cook 0.5 y 1', color: DATA_COLORS.negative, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.5rem', width: '100%' }}>
        <FunctionPlot
          xDomain={fDomain}
          yDomain={[-residualLimit, residualLimit]}
          aspect={0.75}
          xLabel="valor ajustado"
          label="Residuos contra valores ajustados"
          curves={[{ f: () => 0, color: DATA_COLORS.muted, width: 1 }]}
          overlay={(scales) => <YAxisTitle box={scales.box} text="residuo" />}
        >
          {({ x: sx, y: sy }) => (
            <g>
              {trend(residualTrend, sx, sy)}
              {fitted.map((f, i) => dot(i, sx(f), sy(fit?.residuals[i] ?? 0)))}
            </g>
          )}
        </FunctionPlot>
        <FunctionPlot
          xDomain={[-zLimit, zLimit]}
          yDomain={[-zLimit, zLimit]}
          aspect={0.75}
          xLabel="cuantil normal teórico"
          label="Gráfico cuantil-cuantil normal de los residuos estandarizados"
          curves={[{ f: (z) => z, color: DATA_COLORS.muted, width: 1.2 }]}
          overlay={(scales) => <YAxisTitle box={scales.box} text="residuo estandarizado" />}
        >
          {({ x: sx, y: sy }) => <g>{qqPairs.map((q) => dot(q.i, sx(q.theoretical), sy(q.z)))}</g>}
        </FunctionPlot>
        <FunctionPlot
          xDomain={fDomain}
          yDomain={[0, Math.sqrt(zLimit)]}
          aspect={0.75}
          xLabel="valor ajustado"
          label="Escala-ubicación: raíz del valor absoluto del residuo estandarizado contra el valor ajustado"
          curves={[]}
          overlay={(scales) => <YAxisTitle box={scales.box} text="√|residuo estandarizado|" />}
        >
          {({ x: sx, y: sy }) => (
            <g>
              {trend(scaleTrend, sx, sy)}
              {fitted.map((f, i) => dot(i, sx(f), sy(Math.sqrt(Math.abs(standardized[i] ?? 0)))))}
            </g>
          )}
        </FunctionPlot>
        <FunctionPlot
          xDomain={[0, hMax]}
          yDomain={[-zLimit, zLimit]}
          aspect={0.75}
          xLabel="apalancamiento"
          label="Residuos estandarizados contra apalancamiento con contornos de la distancia de Cook"
          curves={COOK_LEVELS.flatMap((level) => [1, -1].map((sign) => ({ f: cookContour(level, sign), color: DATA_COLORS.negative, width: 1.2, dashed: true })))}
          overlay={(scales) => <YAxisTitle box={scales.box} text="residuo estandarizado" />}
        >
          {({ x: sx, y: sy }) => <g>{leverage.map((h, i) => dot(i, sx(h), sy(standardized[i] ?? 0)))}</g>}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
