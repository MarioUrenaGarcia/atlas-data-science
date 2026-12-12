import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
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
import type { RegressionConfig } from './schema.ts';
import { junkPath, MAX_JUNK } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const PREDICTORS_PER_SECOND = 1.5;
const f3 = (x: number) => formatNumber(x, 3);

interface AdjustedR2ViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * R squared against adjusted R squared as useless predictors are added.
 * The reproduction adds one noise predictor per step; the plain R squared
 * creeps up every time while the adjusted one falls, because it divides
 * the sums of squares by their degrees of freedom.
 */
export function AdjustedR2View({ config, conceptId, title }: AdjustedR2ViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('n', 'Número de observaciones', 'n', 18, 200, 1, initial.n ?? 30, 0),
      num('efecto', 'Fuerza del predictor real', 'β', 0, 2, 0.1, initial.efecto ?? 0.8, 1),
      num('extra', 'Predictores de ruido que se agregan', 'q', 1, MAX_JUNK, 1, initial.extra ?? 10, 0),
    ],
    [initial.n, initial.efecto, initial.extra],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const n = Number(v.n);
  const effect = Number(v.efecto);
  const junk = Number(v.extra);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const path = useMemo(() => junkPath(seed.seed, n, effect, junk), [seed.seed, n, effect, junk]);
  const [shown, setShown] = useResettableState(`${seed.seed}|${n}|${effect}|${junk}`, () => path.k.length - 1);
  const playback = usePlayback({
    step: () => setShown((s) => Math.min(path.k.length - 1, s + 1)),
    reset: () => setShown(() => 0),
    rate: PREDICTORS_PER_SECOND,
    done: shown >= path.k.length - 1,
    autoplay: false,
  });
  const k = path.k[shown] ?? 1;
  const r2 = path.r2[shown] ?? 0;
  const adjusted = path.adjusted[shown] ?? 0;
  const first = { r2: path.r2[0] ?? 0, adjusted: path.adjusted[0] ?? 0 };
  const best = path.adjusted.indexOf(Math.max(...path.adjusted));
  const xs = path.k.slice(0, shown + 1);
  const yLow = Math.min(0, ...path.adjusted) - 0.05;
  const description =
    `Con ${k} predictores, ${k - 1} de ellos ruido puro: R cuadrada ${f3(r2)} y R cuadrada ajustada ${f3(adjusted)}. ` +
    `Con solo el predictor real eran ${f3(first.r2)} y ${f3(first.adjusted)}; la ajustada es máxima con ${path.k[best] ?? 1} predictores.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Predictores en el modelo', value: `${k} (1 real y ${k - 1} de ruido)` },
        { label: 'R cuadrada', value: f3(r2), color: DATA_COLORS.secondary },
        { label: 'R cuadrada ajustada', value: f3(adjusted), color: DATA_COLORS.primary },
        { label: 'Solo el predictor real', value: `${f3(first.r2)} y ${f3(first.adjusted)}` },
      ]}
      legend={[
        { label: 'R cuadrada', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'R cuadrada ajustada', color: DATA_COLORS.primary, shape: 'line' as const },
      ]}
      description={description}
      dataTable={{
        caption: 'R cuadrada y R cuadrada ajustada por número de predictores',
        columns: ['predictores', 'R cuadrada', 'R cuadrada ajustada'],
        rows: path.k.map((value, i) => [String(value), f3(path.r2[i] ?? 0), f3(path.adjusted[i] ?? 0)]),
      }}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`R^2_{\\text{aj}} = 1 - (1 - R^2)\\,\\frac{n - 1}{n - p} = 1 - (1 - ${f3(r2)})\\,\\frac{${n - 1}}{${n - k - 1}} = ${f3(adjusted)}`}
      />
      <FunctionPlot
        xDomain={[0.5, junk + 1.5]}
        yDomain={[yLow, 1]}
        aspect={0.55}
        xLabel="número de predictores en el modelo"
        label={description}
        curves={[]}
        overlay={(scales) => <YAxisTitle box={scales.box} text="proporción de la variación" />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            <polyline points={xs.map((value, i) => `${x(value)},${y(path.r2[i] ?? 0)}`).join(' ')} fill="none" stroke={DATA_COLORS.secondary} strokeWidth={2.5} />
            <polyline points={xs.map((value, i) => `${x(value)},${y(path.adjusted[i] ?? 0)}`).join(' ')} fill="none" stroke={DATA_COLORS.primary} strokeWidth={2.5} />
            {xs.map((value, i) => (
              <g key={value}>
                <circle cx={x(value)} cy={y(path.r2[i] ?? 0)} r={i === shown ? 6 : 3.5} fill={DATA_COLORS.secondary} />
                <circle cx={x(value)} cy={y(path.adjusted[i] ?? 0)} r={i === shown ? 6 : 3.5} fill={DATA_COLORS.primary} />
              </g>
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
