import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { leastSquares, paddedDomain, toPairs, DEFAULT_NAMES } from './common.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const STEPS_PER_SECOND = 1.2;
const f2 = (x: number) => formatNumber(x, 2);

interface InterpretViewProps {
  config: RegressionConfig;
  title: string;
}

/**
 * What the two coefficients mean. A step triangle of one unit of x shows
 * that the line rises the slope at every place along it; the reproduction
 * walks the triangle along the data. The intercept is the height at x = 0,
 * which may lie far outside the data; centering x moves that reading to
 * the mean of x, where it becomes the average response.
 */
export function InterpretView({ config, title }: InterpretViewProps) {
  const names = config.nombres ?? DEFAULT_NAMES;
  const pairs = useMemo(() => toPairs(config.puntos), [config.puntos]);
  const line = useMemo(() => leastSquares(pairs) ?? { intercept: 0, slope: 0 }, [pairs]);
  const xMin = Math.min(...pairs.map((p) => p.x));
  const xMax = Math.max(...pairs.map((p) => p.x));
  const xMean = pairs.reduce((s, p) => s + p.x, 0) / pairs.length;
  const definitions = useMemo<ParameterDefinition[]>(
    () => [{ type: 'toggle' as const, key: 'centrar', label: `Centrar ${names.x} en su media`, default: (config.valores?.centrar ?? 0) === 1 }],
    [names.x, config.valores?.centrar],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, boolean>;
  const centered = Boolean(v.centrar);
  const origin = centered ? xMean : 0;
  // The axis always shows x = 0 or the mean, so the intercept reading is visible.
  const xDomain = useMemo(() => paddedDomain(pairs.map((p) => p.x), 0.12, origin), [pairs, origin]);
  const yValues = [...pairs.map((p) => p.y), line.intercept + line.slope * origin];
  const yDomain = paddedDomain(yValues, 0.15);
  const positions = Math.max(1, Math.floor(xMax - xMin));
  const [k, setK] = useResettableState(`${positions}`, () => 0);
  const playback = usePlayback({
    step: () => setK((s) => Math.min(positions - 1, s + 1)),
    reset: () => setK(() => 0),
    rate: STEPS_PER_SECOND,
    done: k >= positions - 1,
    autoplay: false,
  });
  const a = xMin + k;
  const ya = line.intercept + line.slope * a;
  const yb = ya + line.slope;
  const height = line.intercept + line.slope * origin;
  const description =
    `De ${names.x} = ${f2(a)} a ${f2(a + 1)} la recta sube ${f2(line.slope)}, la pendiente, en cualquier lugar. ` +
    (centered
      ? `Con ${names.x} centrada, la ordenada es ${f2(height)}: la respuesta promedio en la media ${f2(xMean)}.`
      : `La ordenada al origen es ${f2(line.intercept)}: la altura de la recta en ${names.x} = 0.`);

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Pendiente: cambio por unidad', value: f2(line.slope), color: DATA_COLORS.secondary },
        { label: centered ? 'Ordenada con x centrada (en x̄)' : 'Ordenada al origen (en x = 0)', value: f2(height), color: DATA_COLORS.tertiary },
        { label: 'Media de x', value: f2(xMean) },
        { label: 'Rango observado de x', value: `${f2(xMin)} a ${f2(xMax)}` },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Recta ajustada', color: DATA_COLORS.text, shape: 'line' as const },
        { label: 'Escalón de una unidad: sube la pendiente', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Lectura de la ordenada', color: DATA_COLORS.tertiary, shape: 'circle' as const },
      ]}
      description={description}
    >
      <FormulaLine
        tex={
          centered
            ? `\\hat{y} = ${f2(height)} + ${f2(line.slope)}\\,(x - ${f2(xMean)})`
            : `\\hat{y} = ${f2(line.intercept)} + ${f2(line.slope)}\\,x,\\qquad \\hat{y}(${f2(a + 1)}) - \\hat{y}(${f2(a)}) = ${f2(line.slope)}`
        }
      />
      <FunctionPlot
        xDomain={xDomain}
        yDomain={yDomain}
        aspect={0.65}
        xLabel={names.x}
        label={description}
        curves={[{ f: (x) => line.intercept + line.slope * x, color: DATA_COLORS.text, width: 2 }]}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {pairs.map((p, i) => (
              <circle key={i} cx={x(p.x)} cy={y(p.y)} r={5} fill={DATA_COLORS.primary} fillOpacity={0.85} />
            ))}
            <line x1={x(a)} x2={x(a + 1)} y1={y(ya)} y2={y(ya)} stroke={DATA_COLORS.secondary} strokeWidth={2.5} />
            <line x1={x(a + 1)} x2={x(a + 1)} y1={y(ya)} y2={y(yb)} stroke={DATA_COLORS.secondary} strokeWidth={2.5} />
            <text x={x(a + 1) + 6} y={(y(ya) + y(yb)) / 2 + 4} fontSize={12} fill={DATA_COLORS.secondary}>
              {line.slope >= 0 ? `+${f2(line.slope)}` : f2(line.slope)}
            </text>
            <text x={(x(a) + x(a + 1)) / 2} y={y(ya) + (line.slope >= 0 ? 16 : -8)} fontSize={12} textAnchor="middle" fill={DATA_COLORS.secondary}>
              +1
            </text>
            <line x1={x(origin)} x2={x(origin)} y1={y(yDomain[0])} y2={y(height)} stroke={DATA_COLORS.tertiary} strokeDasharray="4 3" />
            <circle cx={x(origin)} cy={y(height)} r={6} fill={DATA_COLORS.tertiary} />
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
