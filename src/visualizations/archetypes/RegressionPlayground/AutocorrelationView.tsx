import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { durbinWatson, residualAutocorrelation } from '../../../lib/regression/diagnostics.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { ar1Errors } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const START = 10;
const POINTS_PER_SECOND = 12;
const SIGMA = 2;
const INTERCEPT = 20;
const TREND = 0.5;
const DW_MAX = 4;
const f2 = (x: number) => formatNumber(x, 2);

interface AutocorrelationViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
  mode: 'autocorrelacion' | 'durbin-watson';
}

/**
 * Autocorrelated errors in a regression on time. The top chart shows the
 * residuals in time order, joined by a line: with positive autocorrelation
 * they wander in long runs, with negative they zigzag. The bottom chart is
 * the lag plot of each residual against the previous one, or the
 * Durbin-Watson statistic on its 0 to 4 scale next to 2 (1 - r1). The
 * reproduction adds the periods one at a time.
 */
export function AutocorrelationView({ config, conceptId, title, mode }: AutocorrelationViewProps) {
  const names = { x: config.nombres?.x ?? 't', y: config.nombres?.y ?? 'residuo' };
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('rho', 'Autocorrelación de los errores', 'ρ', -0.9, 0.95, 0.05, initial.rho ?? 0.7, 2),
      num('n', 'Número de periodos', 'n', 20, 200, 1, initial.n ?? 60, 0),
    ],
    [initial.rho, initial.n],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const rho = Number(v.rho);
  const n = Number(v.n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const errors = useMemo(() => ar1Errors(new Random(seed.seed), n, rho, SIGMA), [seed.seed, n, rho]);
  const { index, playback } = useStepTimeline({
    count: n - START,
    rate: POINTS_PER_SECOND,
    resetKey: `${seed.seed}|${n}|${rho}`,
    autoplay: false,
    startAtEnd: true,
  });
  const m = START + index;
  const times = Array.from({ length: m }, (_, t) => t + 1);
  const fit = ols(designMatrix([times]), times.map((t, i) => INTERCEPT + TREND * t + (errors[i] ?? 0)));
  const residuals = fit?.residuals ?? [];
  const r1 = residualAutocorrelation(residuals);
  const dw = durbinWatson(residuals);
  const limit = Math.max(3 * SIGMA, ...residuals.map((e) => Math.abs(e) * 1.1));
  const runs = residuals.reduce((count, e, t) => (t > 0 && Math.sign(e) !== Math.sign(residuals[t - 1] ?? 0) ? count + 1 : count), 1);
  const description =
    `${m} periodos con errores de autocorrelación ${f2(rho)}. Autocorrelación de los residuos r₁ = ${f2(r1)}, ` +
    `Durbin-Watson ${f2(dw)} frente a 2(1 - r₁) = ${f2(2 * (1 - r1))}. Los residuos forman ${runs} rachas de un mismo signo.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Periodos', value: `${m} de ${n}` },
        { label: 'Autocorrelación de los residuos r₁', value: f2(r1), color: DATA_COLORS.secondary },
        { label: 'Durbin-Watson d', value: f2(dw), color: DATA_COLORS.tertiary },
        { label: 'Aproximación 2(1 - r₁)', value: f2(2 * (1 - r1)) },
        { label: 'Rachas de un mismo signo', value: String(runs) },
      ]}
      legend={[
        { label: 'Residuo de cada periodo', color: DATA_COLORS.primary, shape: 'circle' as const },
        mode === 'autocorrelacion'
          ? { label: 'Recta de r₁ en el gráfico de rezago', color: DATA_COLORS.secondary, shape: 'line' as const }
          : { label: 'Valor de d en la escala de 0 a 4', color: DATA_COLORS.tertiary, shape: 'circle' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          mode === 'durbin-watson'
            ? `d = \\frac{\\sum_{t=2}^{n}(e_t - e_{t-1})^2}{\\sum_{t=1}^{n} e_t^2} = ${f2(dw)} \\approx 2(1 - r_1) = ${f2(2 * (1 - r1))}`
            : `e_t = \\rho\\, e_{t-1} + u_t,\\qquad r_1 = ${f2(r1)}`
        }
      />
      <FunctionPlot
        xDomain={[0, n + 1]}
        yDomain={[-limit, limit]}
        aspect={0.42}
        xLabel={names.x}
        label={description}
        curves={[{ f: () => 0, color: DATA_COLORS.muted, width: 1 }]}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            <polyline points={residuals.map((e, t) => `${x(t + 1)},${y(e)}`).join(' ')} fill="none" stroke={DATA_COLORS.primary} strokeOpacity={0.5} strokeWidth={1.2} />
            {residuals.map((e, t) => (
              <circle key={t} cx={x(t + 1)} cy={y(e)} r={2.8} fill={DATA_COLORS.primary} />
            ))}
          </g>
        )}
      </FunctionPlot>
      {mode === 'autocorrelacion' ? (
        <FunctionPlot
          xDomain={[-limit, limit]}
          yDomain={[-limit, limit]}
          aspect={0.8}
          maxHeight={380}
          xLabel="residuo anterior, eₜ₋₁"
          label="Gráfico de rezago: cada residuo contra el anterior"
          curves={[{ f: (e) => r1 * e, color: DATA_COLORS.secondary, width: 2 }]}
          overlay={(scales) => <YAxisTitle box={scales.box} text="residuo, eₜ" />}
        >
          {({ x, y }) => (
            <g aria-hidden="true">
              {residuals.slice(1).map((e, t) => (
                <circle key={t} cx={x(residuals[t] ?? 0)} cy={y(e)} r={3} fill={DATA_COLORS.primary} fillOpacity={0.7} />
              ))}
            </g>
          )}
        </FunctionPlot>
      ) : (
        <ChartSvg label={`Escala de Durbin-Watson con d = ${f2(dw)}`} aspect={0.22} minHeight={96} maxHeight={130} margins={{ left: 16, right: 16, top: 22, bottom: 34 }}>
          {(box) => {
            const sx = (value: number) => box.inner.left + (box.inner.width * Math.min(DW_MAX, Math.max(0, value))) / DW_MAX;
            const mid = box.inner.top + box.inner.height / 2;
            return (
              <g aria-hidden="true">
                <line x1={sx(0)} x2={sx(DW_MAX)} y1={mid} y2={mid} stroke={DATA_COLORS.grid} strokeWidth={6} strokeLinecap="round" />
                {[0, 1, 2, 3, 4].map((tick) => (
                  <g key={tick}>
                    <line x1={sx(tick)} x2={sx(tick)} y1={mid - 8} y2={mid + 8} stroke={DATA_COLORS.muted} />
                    <text x={sx(tick)} y={mid + 22} fontSize={11} textAnchor="middle" fill="var(--color-text-muted)">
                      {tick}
                    </text>
                  </g>
                ))}
                <text x={sx(0)} y={box.inner.top - 6} fontSize={11} textAnchor="start" fill="var(--color-text)">
                  positiva
                </text>
                <text x={sx(2)} y={box.inner.top - 6} fontSize={11} textAnchor="middle" fill="var(--color-text)">
                  sin autocorrelación
                </text>
                <text x={sx(DW_MAX)} y={box.inner.top - 6} fontSize={11} textAnchor="end" fill="var(--color-text)">
                  negativa
                </text>
                <circle cx={sx(dw)} cy={mid} r={8} fill={DATA_COLORS.tertiary} stroke="var(--color-surface)" strokeWidth={2} />
              </g>
            );
          }}
        </ChartSvg>
      )}
    </VizFrame>
  );
}
