import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { breuschPagan, whiteTest } from '../../../lib/regression/diagnostics.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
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
import { SPREAD_X_RANGE as X_RANGE, spreadAt, spreadData, type SpreadShape } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const START = 10;
const POINTS_PER_SECOND = 15;
const BASE_SD = 1;
const f2 = (x: number) => formatNumber(x, 2);
const fp = (p: number) => (p < 0.0001 ? '< 0.0001' : formatNumber(p, 4));

const SHAPE_LABELS: Record<SpreadShape, string> = {
  constante: 'constante',
  creciente: 'creciente con x',
  'en-u': 'mayor en los extremos',
};

type SpreadMode = 'heterocedasticidad' | 'breusch-pagan' | 'white';

interface SpreadViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
  mode: SpreadMode;
}

/**
 * Heteroscedasticity and its tests. The top chart shows the data and the
 * fitted line; the bottom one shows what each concept looks at: the
 * residuals against x with the true spread as a band, or the squared
 * residuals with the auxiliary regression of Breusch-Pagan (a line in x)
 * or of White (a parabola in x). Both statistics are n R^2 of their
 * auxiliary regression. The reproduction adds observations one at a time.
 */
export function SpreadView({ config, conceptId, title, mode }: SpreadViewProps) {
  const names = { x: config.nombres?.x ?? 'x', y: config.nombres?.y ?? 'y' };
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'forma',
        label: 'Forma de la dispersión del error',
        options: (Object.keys(SHAPE_LABELS) as SpreadShape[]).map((value) => ({ value, label: SHAPE_LABELS[value] })),
        default: config.forma ?? 'creciente',
      },
      num('intensidad', 'Intensidad del cambio de dispersión', 'γ', 0, 1, 0.05, initial.intensidad ?? 0.6, 2),
      num('n', 'Número de observaciones', 'n', 20, 300, 1, initial.n ?? 80, 0),
    ],
    [config.forma, initial.intensidad, initial.n],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const shape = v.forma as SpreadShape;
  const strength = Number(v.intensidad);
  const n = Number(v.n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const all = useMemo(() => spreadData(new Random(seed.seed), n, shape, strength, BASE_SD), [seed.seed, n, shape, strength]);
  const { index, playback } = useStepTimeline({
    count: n - START,
    rate: POINTS_PER_SECOND,
    resetKey: `${seed.seed}|${n}|${shape}|${strength}`,
    autoplay: false,
    startAtEnd: true,
  });
  const data = all.slice(0, START + index);
  const xs = data.map((p) => p.x);
  const fit = ols(designMatrix([xs]), data.map((p) => p.y));
  const b0 = fit?.coefficients[0] ?? 0;
  const b1 = fit?.coefficients[1] ?? 0;
  const residuals = fit?.residuals ?? [];
  const squared = residuals.map((e) => e * e);
  const bp = breuschPagan([xs], residuals);
  const white = whiteTest([xs], residuals);
  const auxLinear = ols(designMatrix([xs]), squared);
  const auxQuadratic = ols(designMatrix([xs, xs.map((x) => x * x)]), squared);
  const lineAux = (x: number) => (auxLinear?.coefficients[0] ?? 0) + (auxLinear?.coefficients[1] ?? 0) * x;
  const quadAux = (x: number) => (auxQuadratic?.coefficients[0] ?? 0) + (auxQuadratic?.coefficients[1] ?? 0) * x + (auxQuadratic?.coefficients[2] ?? 0) * x * x;
  // Ratio of residual spread between the right and left halves of the x range.
  const mid = (X_RANGE[0] + X_RANGE[1]) / 2;
  const rms = (list: number[]) => Math.sqrt(list.reduce((s, e) => s + e * e, 0) / Math.max(1, list.length));
  const ratio = rms(residuals.filter((_, i) => (xs[i] ?? 0) >= mid)) / Math.max(1e-12, rms(residuals.filter((_, i) => (xs[i] ?? 0) < mid)));
  const ys = all.map((p) => p.y);
  const yDomain: [number, number] = [Math.min(...ys) - 1, Math.max(...ys) + 1];
  const maxSpread = Math.max(spreadAt(X_RANGE[0], shape, strength, BASE_SD), spreadAt(X_RANGE[1], shape, strength, BASE_SD), spreadAt(mid, shape, strength, BASE_SD));
  const residualLimit = Math.max(3 * maxSpread, ...residuals.map((e) => Math.abs(e) * 1.1));
  const squaredTop = Math.max(1, ...squared) * 1.1;
  const showSquares = mode !== 'heterocedasticidad';
  const test = mode === 'white' ? white : bp;
  const testName = mode === 'white' ? 'White' : 'Breusch-Pagan';
  const description =
    `Dispersión ${SHAPE_LABELS[shape]} con intensidad ${f2(strength)} y ${data.length} observaciones. Recta ajustada ${f2(b0)} + ${f2(b1)} x. ` +
    `La dispersión de los residuos a la derecha es ${f2(ratio)} veces la de la izquierda. ` +
    `Breusch-Pagan: n R² = ${f2(bp.statistic)}, valor p ${fp(bp.pValue)}. White: n R² = ${f2(white.statistic)}, valor p ${fp(white.pValue)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Observaciones', value: `${data.length} de ${n}` },
        { label: 'Dispersión de residuos, derecha entre izquierda', value: f2(ratio), color: DATA_COLORS.tertiary },
        { label: `Breusch-Pagan n R² (gl ${bp.df})`, value: `${f2(bp.statistic)}, p ${fp(bp.pValue)}`, color: mode === 'white' ? undefined : DATA_COLORS.secondary },
        { label: `White n R² (gl ${white.df})`, value: `${f2(white.statistic)}, p ${fp(white.pValue)}`, color: mode === 'white' ? DATA_COLORS.secondary : undefined },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Recta ajustada', color: DATA_COLORS.secondary, shape: 'line' as const },
        ...(showSquares
          ? [{ label: mode === 'white' ? 'Regresión auxiliar de White' : 'Regresión auxiliar de Breusch-Pagan', color: DATA_COLORS.tertiary, shape: 'line' as const }]
          : [{ label: 'Dos desviaciones verdaderas del error', color: DATA_COLORS.tertiary, shape: 'dashed' as const }]),
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          showSquares
            ? `e_i^2 = \\gamma_0 + \\gamma_1 x_i${mode === 'white' ? ' + \\gamma_2 x_i^2' : ''} + u_i,\\qquad ${testName === 'White' ? '\\text{White}' : '\\text{BP}'} = n R^2_{\\text{aux}} = ${f2(test.statistic)},\\ p = ${fp(test.pValue)}`
            : `\\operatorname{Var}(\\varepsilon_i \\mid x_i) = \\sigma_i^2,\\qquad \\frac{s_{\\text{der}}}{s_{\\text{izq}}} = ${f2(ratio)}`
        }
      />
      <FunctionPlot
        xDomain={X_RANGE}
        yDomain={yDomain}
        aspect={0.5}
        xLabel={names.x}
        label={description}
        curves={fit ? [{ f: (x) => b0 + b1 * x, color: DATA_COLORS.secondary, width: 2.5 }] : []}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {data.map((p, i) => (
              <circle key={i} cx={x(p.x)} cy={y(p.y)} r={3} fill={DATA_COLORS.primary} fillOpacity={0.7} />
            ))}
          </g>
        )}
      </FunctionPlot>
      <FunctionPlot
        xDomain={X_RANGE}
        yDomain={showSquares ? [0, squaredTop] : [-residualLimit, residualLimit]}
        aspect={0.4}
        xLabel={names.x}
        label={showSquares ? 'Residuos al cuadrado contra x con la regresión auxiliar' : 'Residuos contra x con la banda de dos desviaciones verdaderas'}
        curves={
          showSquares
            ? [{ f: mode === 'white' ? quadAux : lineAux, color: DATA_COLORS.tertiary, width: 2.5 }]
            : [
                { f: (x) => 2 * spreadAt(x, shape, strength, BASE_SD), color: DATA_COLORS.tertiary, width: 1.5, dashed: true },
                { f: (x) => -2 * spreadAt(x, shape, strength, BASE_SD), color: DATA_COLORS.tertiary, width: 1.5, dashed: true },
                { f: () => 0, color: DATA_COLORS.muted, width: 1 },
              ]
        }
        overlay={(scales) => <YAxisTitle box={scales.box} text={showSquares ? 'residuo al cuadrado' : 'residuo'} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {data.map((p, i) => (
              <circle key={i} cx={x(p.x)} cy={y(showSquares ? squared[i] ?? 0 : residuals[i] ?? 0)} r={3} fill={DATA_COLORS.primary} fillOpacity={0.7} />
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
