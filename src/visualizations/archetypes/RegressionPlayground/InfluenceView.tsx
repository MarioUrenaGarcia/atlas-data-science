import { useMemo } from 'react';
import { studentT } from '../../../lib/distributions/continuous.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { influence } from '../../../lib/regression/diagnostics.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { DraggablePoint } from '../../core/svg/DraggablePoint.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { INFLUENCE_STAGES, influenceBase } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

export type InfluenceMode = 'apalancamiento' | 'cook' | 'dffits-dfbetas' | 'estudentizados';

/** Frames of the slide of the movable observation from the typical position to the chosen one. */
const SLIDE_STEPS = 12;
const STEPS_PER_SECOND = 6;
const X_DOMAIN: [number, number] = [-1, 22];
const Y_DOMAIN: [number, number] = [-5, 55];
const BAR_WIDTH = 0.7;
/** Below this size a measure is rounding noise of an exact zero, as when the point lies on the line. */
const ZERO_TOLERANCE = 1e-9;
const clean = (x: number) => (Math.abs(x) < ZERO_TOLERANCE ? 0 : x);
const f2 = (x: number) => formatNumber(clean(x), 2);
const f3 = (x: number) => formatNumber(clean(x), 3);

const STATISTICS = ['dffits', 'dfbetas-pendiente', 'dfbetas-intercepto'] as const;
type Statistic = (typeof STATISTICS)[number];
const STATISTIC_LABELS: Record<Statistic, string> = {
  dffits: 'DFFITS',
  'dfbetas-pendiente': 'DFBETAS de la pendiente',
  'dfbetas-intercepto': 'DFBETAS del intercepto',
};

interface InfluenceViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
  mode: InfluenceMode;
}

/**
 * Case influence with one movable observation (the last one) among n
 * ordinary ones that follow y = 5 + 2 x. The reproduction slides it from a
 * typical position to the chosen one, and it can also be dragged. The left
 * panel shows the line with every observation and the line without the
 * movable one; the right panel shows, observation by observation, the
 * measure of the mode: leverage, Cook's distance, DFFITS or DFBETAS, or the
 * internally and externally studentized residuals.
 */
export function InfluenceView({ config, conceptId, title, mode }: InfluenceViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(() => {
    const list: ParameterDefinition[] = [
      {
        type: 'select' as const,
        key: 'posicion',
        label: 'Posición de la observación móvil',
        options: INFLUENCE_STAGES.map((stage, i) => ({ value: String(i), label: stage.label })),
        default: String(initial.posicion ?? 3),
      },
      num('n', 'Observaciones ordinarias', 'n', 5, 60, 1, initial.n ?? 20, 0),
    ];
    if (mode === 'dffits-dfbetas') {
      list.push({
        type: 'select' as const,
        key: 'estadistico',
        label: 'Medida en el panel derecho',
        options: STATISTICS.map((value) => ({ value, label: STATISTIC_LABELS[value] })),
        default: STATISTICS[initial.estadistico ?? 0] ?? 'dffits',
      });
    }
    return list;
  }, [initial.posicion, initial.n, initial.estadistico, mode]);
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const start = INFLUENCE_STAGES[0] ?? { x: 0, offset: 0, label: '' };
  const stage = INFLUENCE_STAGES[Number(v.posicion)] ?? start;
  const n = Number(v.n);
  const statistic = (v.estadistico as Statistic | undefined) ?? 'dffits';
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const base = useMemo(() => influenceBase(new Random(seed.seed), n), [seed.seed, n]);
  const resetKey = `${seed.seed}|${n}|${v.posicion}`;
  const { index, playback } = useStepTimeline({ count: SLIDE_STEPS, rate: STEPS_PER_SECOND, resetKey, autoplay: false, startAtEnd: true });
  const [dragged, setDragged] = useResettableState<{ x: number; y: number } | null>(`${resetKey}|${index}`, () => null);
  const t = index / SLIDE_STEPS;
  const without = ols(designMatrix([base.map((d) => d.x)]), base.map((d) => d.y));
  const b0 = without?.coefficients ?? [0, 0];
  const slideX = start.x + (stage.x - start.x) * t;
  const slideOffset = start.offset + (stage.offset - start.offset) * t;
  const mover = dragged ?? { x: slideX, y: (b0[0] ?? 0) + (b0[1] ?? 0) * slideX + slideOffset };
  const data = [...base, mover];
  const total = data.length;
  const k = total - 1;
  const xs = data.map((d) => d.x);
  const x = designMatrix([xs]);
  const fit = ols(x, data.map((d) => d.y));
  const m = fit ? influence(x, fit) : null;
  const p = fit?.p ?? 2;
  const h = m?.leverage ?? [];
  const cook = m?.cooksDistance ?? [];
  const internal = m?.standardized ?? [];
  const external = m?.studentized ?? [];
  const dffits = m?.dffits ?? [];
  const dfbetas = m?.dfbetas ?? [];
  const b = fit?.coefficients ?? [0, 0];
  const meanX = xs.reduce((s, value) => s + value, 0) / total;
  const sxx = xs.reduce((s, value) => s + (value - meanX) ** 2, 0);
  const leverageThreshold = (2 * p) / total;
  const cookThreshold = 4 / total;
  const dffitsThreshold = 2 * Math.sqrt(p / total);
  const dfbetasThreshold = 2 / Math.sqrt(total);
  const bonferroni = studentT(Math.max(1, total - p - 1)).quantile(1 - 0.05 / (2 * total));
  const measure: number[] =
    mode === 'apalancamiento'
      ? h
      : mode === 'cook'
        ? cook
        : mode === 'estudentizados'
          ? external
          : statistic === 'dffits'
            ? dffits
            : dfbetas.map((row) => row[statistic === 'dfbetas-pendiente' ? 1 : 0] ?? 0);
  const threshold =
    mode === 'apalancamiento'
      ? leverageThreshold
      : mode === 'cook'
        ? cookThreshold
        : mode === 'estudentizados'
          ? bonferroni
          : statistic === 'dffits'
            ? dffitsThreshold
            : dfbetasThreshold;
  const twoSided = mode === 'dffits-dfbetas' || mode === 'estudentizados';
  const extra = mode === 'estudentizados' ? internal : [];
  const limit = Math.max(threshold * 1.4, ...measure.map((value) => Math.abs(value)), ...extra.map((value) => Math.abs(value))) * 1.12;
  const rightY: [number, number] = twoSided ? [-limit, limit] : [0, limit];
  const rightLabel =
    mode === 'apalancamiento'
      ? 'apalancamiento h'
      : mode === 'cook'
        ? 'distancia de Cook D'
        : mode === 'estudentizados'
          ? 'residuo estudentizado'
          : STATISTIC_LABELS[statistic];
  const leverageCurve = (value: number) => 1 / total + (value - meanX) ** 2 / sxx;

  const headline: Record<InfluenceMode, string> = {
    apalancamiento: `h_{${k + 1}} = \\frac{1}{n} + \\frac{(x_{${k + 1}} - \\bar x)^2}{S_{xx}} = \\frac{1}{${total}} + \\frac{(${f2(mover.x)} - ${f2(meanX)})^2}{${f2(sxx)}} = ${f3(h[k] ?? 0)}`,
    cook: `D_{${k + 1}} = \\frac{r_{${k + 1}}^2}{p}\\cdot\\frac{h_{${k + 1}}}{1 - h_{${k + 1}}} = \\frac{${f2(internal[k] ?? 0)}^2}{${p}}\\cdot\\frac{${f3(h[k] ?? 0)}}{${f3(1 - (h[k] ?? 0))}} = ${f3(cook[k] ?? 0)}`,
    'dffits-dfbetas':
      statistic === 'dffits'
        ? `\\text{DFFITS}_{${k + 1}} = t_{${k + 1}}\\sqrt{\\frac{h_{${k + 1}}}{1 - h_{${k + 1}}}} = ${f2(external[k] ?? 0)}\\sqrt{\\frac{${f3(h[k] ?? 0)}}{${f3(1 - (h[k] ?? 0))}}} = ${f2(dffits[k] ?? 0)}`
        : `\\text{DFBETAS}_{${k + 1},${statistic === 'dfbetas-pendiente' ? 1 : 0}} = \\frac{\\hat\\beta_${statistic === 'dfbetas-pendiente' ? 1 : 0} - \\hat\\beta_{${statistic === 'dfbetas-pendiente' ? 1 : 0}(${k + 1})}}{\\operatorname{ee}_{(${k + 1})}} = \\frac{${f2(b[statistic === 'dfbetas-pendiente' ? 1 : 0] ?? 0)} - ${f2(b0[statistic === 'dfbetas-pendiente' ? 1 : 0] ?? 0)}}{\\operatorname{ee}_{(${k + 1})}} = ${f2(measure[k] ?? 0)}`,
    estudentizados: `r_{${k + 1}} = \\frac{e_{${k + 1}}}{s\\sqrt{1 - h_{${k + 1}}}} = ${f2(internal[k] ?? 0)},\\qquad t_{${k + 1}} = \\frac{e_{${k + 1}}}{s_{(${k + 1})}\\sqrt{1 - h_{${k + 1}}}} = ${f2(external[k] ?? 0)}`,
  };

  const readouts = [
    { label: 'Pendiente con todas', value: f2(b[1] ?? 0), color: DATA_COLORS.primary },
    { label: 'Pendiente sin la móvil', value: f2(b0[1] ?? 0), color: DATA_COLORS.muted },
    { label: 'Apalancamiento h', value: `${f3(h[k] ?? 0)} (umbral ${f3(leverageThreshold)})` },
    { label: 'Residuo estudentizado externo', value: f2(external[k] ?? 0) },
    { label: 'Distancia de Cook', value: `${f3(cook[k] ?? 0)} (umbral ${f3(cookThreshold)})` },
  ];
  if (mode === 'dffits-dfbetas') {
    readouts.push({ label: 'DFFITS', value: `${f2(dffits[k] ?? 0)} (umbral ±${f2(dffitsThreshold)})` });
    readouts.push({ label: 'DFBETAS de la pendiente', value: `${f2(dfbetas[k]?.[1] ?? 0)} (umbral ±${f2(dfbetasThreshold)})` });
    readouts.push({ label: 'DFBETAS del intercepto', value: f2(dfbetas[k]?.[0] ?? 0) });
  }
  if (mode === 'estudentizados') {
    readouts.push({ label: 'Residuo estudentizado interno', value: f2(internal[k] ?? 0) });
    readouts.push({ label: 'Corte de Bonferroni', value: `±${f2(bonferroni)}` });
    readouts.push({ label: 'Mayor |t| entre todas', value: f2(Math.max(...external.map((value) => Math.abs(value)))) });
  }
  const description =
    `Observación móvil ${k + 1} en x = ${f2(mover.x)}, y = ${f2(mover.y)} (${dragged ? 'arrastrada' : stage.label}). ` +
    `Pendiente con todas las observaciones ${f2(b[1] ?? 0)} y sin la móvil ${f2(b0[1] ?? 0)}. ` +
    `Apalancamiento ${f3(h[k] ?? 0)}, residuo estudentizado interno ${f2(internal[k] ?? 0)} y externo ${f2(external[k] ?? 0)}, ` +
    `distancia de Cook ${f3(cook[k] ?? 0)}, DFFITS ${f2(dffits[k] ?? 0)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={readouts}
      legend={[
        { label: 'Observaciones ordinarias', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Observación móvil (arrastrable)', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Recta con todas', color: DATA_COLORS.primary, shape: 'line' as const },
        { label: 'Recta sin la móvil', color: DATA_COLORS.muted, shape: 'dashed' as const },
        { label: 'Umbral de referencia', color: DATA_COLORS.negative, shape: 'dashed' as const },
        ...(mode === 'estudentizados' ? [{ label: 'Residuo interno', color: DATA_COLORS.tertiary, shape: 'ring' as const }] : []),
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={headline[mode]} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.5rem', width: '100%' }}>
        <FunctionPlot
          xDomain={X_DOMAIN}
          yDomain={Y_DOMAIN}
          aspect={0.8}
          xLabel="x"
          label={`Datos con la recta ajustada con todas las observaciones y sin la observación móvil. ${description}`}
          curves={[
            { f: (value) => (b0[0] ?? 0) + (b0[1] ?? 0) * value, color: DATA_COLORS.muted, width: 2, dashed: true },
            { f: (value) => (b[0] ?? 0) + (b[1] ?? 0) * value, color: DATA_COLORS.primary, width: 2.5 },
          ]}
          overlay={(scales) => <YAxisTitle box={scales.box} text="y" />}
        >
          {(scales) => (
            <g>
              {base.map((d, i) => (
                <circle key={i} cx={scales.x(d.x)} cy={scales.y(d.y)} r={3.5} fill={DATA_COLORS.primary} fillOpacity={0.7} />
              ))}
              <line
                x1={scales.x(mover.x)}
                x2={scales.x(mover.x)}
                y1={scales.y(mover.y)}
                y2={scales.y((b[0] ?? 0) + (b[1] ?? 0) * mover.x)}
                stroke={DATA_COLORS.secondary}
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
              <DraggablePoint
                x={scales.x(mover.x)}
                y={scales.y(mover.y)}
                radius={8}
                color={DATA_COLORS.secondary}
                label="Observación móvil"
                valueText={`x ${f2(mover.x)}, y ${f2(mover.y)}`}
                onDrag={(px, py) =>
                  setDragged(() => ({
                    x: Math.min(X_DOMAIN[1], Math.max(X_DOMAIN[0], scales.x.invert(px))),
                    y: Math.min(Y_DOMAIN[1], Math.max(Y_DOMAIN[0], scales.y.invert(py))),
                  }))
                }
              />
            </g>
          )}
        </FunctionPlot>
        <FunctionPlot
          xDomain={mode === 'apalancamiento' ? X_DOMAIN : [0, total + 1]}
          yDomain={rightY}
          aspect={0.8}
          xLabel={mode === 'apalancamiento' ? 'x' : 'número de observación'}
          label={`${rightLabel} de cada observación con su umbral de referencia`}
          curves={[
            { f: () => 0, color: DATA_COLORS.muted, width: 1 },
            ...(mode === 'apalancamiento' ? [{ f: leverageCurve, color: DATA_COLORS.muted, width: 1.2 }] : []),
            { f: () => threshold, color: DATA_COLORS.negative, width: 1.2, dashed: true },
            ...(twoSided ? [{ f: () => -threshold, color: DATA_COLORS.negative, width: 1.2, dashed: true }] : []),
          ]}
          overlay={(scales) => <YAxisTitle box={scales.box} text={rightLabel} />}
        >
          {(scales) => (
            <g aria-hidden="true">
              {measure.map((value, i) => {
                const position = mode === 'apalancamiento' ? (xs[i] ?? 0) : i + 1;
                if (mode === 'apalancamiento') {
                  return (
                    <circle
                      key={i}
                      cx={scales.x(position)}
                      cy={scales.y(value)}
                      r={i === k ? 7 : 3.5}
                      fill={i === k ? DATA_COLORS.secondary : DATA_COLORS.primary}
                      stroke={i === k ? 'var(--color-surface)' : 'none'}
                      strokeWidth={1.5}
                    />
                  );
                }
                const left = scales.x(position - BAR_WIDTH / 2);
                const width = scales.x(position + BAR_WIDTH / 2) - left;
                const top = scales.y(Math.max(0, value));
                const height = Math.abs(scales.y(0) - scales.y(value));
                return <rect key={i} x={left} y={top} width={width} height={height} fill={i === k ? DATA_COLORS.secondary : DATA_COLORS.primary} fillOpacity={i === k ? 1 : 0.7} />;
              })}
              {extra.map((value, i) => (
                <circle key={`r${i}`} cx={scales.x(i + 1)} cy={scales.y(value)} r={4} fill="none" stroke={DATA_COLORS.tertiary} strokeWidth={2} />
              ))}
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}

