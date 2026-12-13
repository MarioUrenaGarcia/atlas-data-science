import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { groupData, GROUP_X_RANGE as X_RANGE } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const POINTS_PER_SECOND = 6;
const f2 = (x: number) => formatNumber(x, 2);

interface GroupsViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
  /** With interaction the model adds the product x times the indicator. */
  withInteraction: boolean;
}

/**
 * A categorical predictor through an indicator column d (0 for group A, 1
 * for group B). Without interaction the model y = b0 + b1 x + b2 d draws
 * two parallel lines whose gap is b2; with the product x d the slopes can
 * differ by b3 and the lines may cross. The reproduction adds the
 * observations one at a time and refits.
 */
export function GroupsView({ config, conceptId, title, withInteraction }: GroupsViewProps) {
  const names = { x: config.nombres?.x ?? 'x', y: config.nombres?.y ?? 'y' };
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('pendiente', 'Pendiente en el grupo A', 'β₁', -3, 3, 0.1, initial.pendiente ?? 1.5, 1),
      num('desplazamiento', 'Diferencia de ordenada del grupo B', 'β₂', -10, 10, 0.5, initial.desplazamiento ?? 5, 1),
      num('interaccion', 'Diferencia de pendiente del grupo B', 'β₃', -2, 2, 0.1, initial.interaccion ?? (withInteraction ? -1 : 0), 1),
      num('ruido', 'Desviación del ruido', 'σ', 0.2, 5, 0.1, initial.ruido ?? 1.5, 1),
    ],
    [initial.pendiente, initial.desplazamiento, initial.interaccion, initial.ruido, withInteraction],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const slope = Number(v.pendiente);
  const shift = Number(v.desplazamiento);
  const interaction = Number(v.interaccion);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const all = useMemo(() => groupData(seed.seed, slope, shift, interaction, sigma), [seed.seed, slope, shift, interaction, sigma]);
  const start = 4;
  const { index, playback } = useStepTimeline({
    count: all.length - start,
    rate: POINTS_PER_SECOND,
    resetKey: `${seed.seed}|${slope}|${shift}|${interaction}|${sigma}`,
    autoplay: false,
    startAtEnd: true,
  });
  const data = all.slice(0, start + index);
  const d = data.map((p) => p.group);
  const xs = data.map((p) => p.x);
  const columns = withInteraction ? [xs, d, xs.map((x, i) => x * (d[i] ?? 0))] : [xs, d];
  const fit = ols(designMatrix(columns), data.map((p) => p.y));
  const c = fit?.coefficients ?? [];
  const b0 = c[0] ?? 0;
  const b1 = c[1] ?? 0;
  const b2 = c[2] ?? 0;
  const b3 = withInteraction ? c[3] ?? 0 : 0;
  const lineA = (x: number) => b0 + b1 * x;
  const lineB = (x: number) => b0 + b2 + (b1 + b3) * x;
  const ys = all.map((p) => p.y);
  const yDomain: [number, number] = [Math.min(...ys) - 2, Math.max(...ys) + 2];
  const crossing = withInteraction && Math.abs(b3) > 1e-9 ? -b2 / b3 : null;
  const description = fit
    ? `Grupo A: ${f2(b0)} + ${f2(b1)} x. Grupo B: ${f2(b0 + b2)} + ${f2(b1 + b3)} x. ` +
      (withInteraction
        ? `La diferencia de pendientes es ${f2(b3)}${crossing !== null && crossing >= X_RANGE[0] && crossing <= X_RANGE[1] ? ` y las rectas se cruzan en x = ${f2(crossing)}` : ''}.`
        : `Las rectas son paralelas y el grupo B está ${f2(b2)} por ${b2 >= 0 ? 'encima' : 'debajo'} en cualquier x.`)
    : 'Faltan observaciones de los dos grupos para ajustar el modelo.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v, disabled: withInteraction ? [] : ['interaccion'] }}
      readouts={[
        { label: 'Observaciones', value: `${data.length} de ${all.length}` },
        { label: 'Ordenada del grupo A, b₀', value: f2(b0), color: seriesColor(0) },
        { label: 'Pendiente del grupo A, b₁', value: f2(b1), color: seriesColor(0) },
        { label: 'Diferencia de ordenada, b₂', value: f2(b2), color: seriesColor(1) },
        ...(withInteraction ? [{ label: 'Diferencia de pendiente, b₃', value: f2(b3), color: seriesColor(1) }] : []),
      ]}
      legend={[
        { label: 'Grupo A (d = 0)', color: seriesColor(0), shape: 'circle' as const },
        { label: 'Grupo B (d = 1)', color: seriesColor(1), shape: 'circle' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          withInteraction
            ? `\\hat{y} = ${f2(b0)} + ${f2(b1)}\\,x + ${f2(b2)}\\,d + ${f2(b3)}\\,x d`
            : `\\hat{y} = ${f2(b0)} + ${f2(b1)}\\,x + ${f2(b2)}\\,d`
        }
      />
      <FunctionPlot
        xDomain={X_RANGE}
        yDomain={yDomain}
        aspect={0.6}
        xLabel={names.x}
        label={description}
        curves={fit ? [{ f: lineA, color: seriesColor(0), width: 2.5 }, { f: lineB, color: seriesColor(1), width: 2.5 }] : []}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {data.map((p, i) => (
              <circle key={i} cx={x(p.x)} cy={y(p.y)} r={4.5} fill={seriesColor(p.group)} fillOpacity={0.85} stroke="var(--color-surface)" />
            ))}
            {fit && !withInteraction && (
              <g>
                <line x1={x(8)} x2={x(8)} y1={y(lineA(8))} y2={y(lineB(8))} stroke={DATA_COLORS.text} strokeWidth={1.5} strokeDasharray="4 3" />
                <text x={x(8) + 6} y={(y(lineA(8)) + y(lineB(8))) / 2} fontSize={12} fill="var(--color-text)">{`b₂ = ${f2(b2)}`}</text>
              </g>
            )}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
