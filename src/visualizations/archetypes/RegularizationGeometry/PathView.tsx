import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { meanSquaredErrorOf, ridgeDegreesOfFreedom } from '../../../lib/regression/regularization.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { num } from '../MultivariateExplorer/shared.ts';
import { PATH_BETAS, pathData } from './paths.ts';
import { PENALTIES, type Penalty, type RegularizationConfig } from './schema.ts';

const STEPS_PER_SECOND = 10;
const PENALTY_LABELS: Record<Penalty, string> = { ridge: 'ridge', lasso: 'lasso', 'elastic-net': 'elastic net' };
const f2 = (x: number) => formatNumber(x, 2);
const f3 = (x: number) => formatNumber(x, 3);

interface PathViewProps {
  config: RegularizationConfig;
  conceptId: string;
  title: string;
}

/**
 * The regularization path: every coefficient of an eight predictor model
 * as a function of lambda, on a logarithmic axis. Playing lowers lambda
 * from the value where the penalty dominates down to the chosen one, and
 * the curves are drawn as lambda passes. With the lasso the coefficients
 * leave zero one at a time; with ridge all of them grow together and none
 * is ever exactly zero. The right panel shows the coefficients at the
 * current lambda next to the true ones and the least squares estimates.
 */
export function PathView({ config, conceptId, title }: PathViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'penalizacion',
        label: 'Penalización',
        options: PENALTIES.map((value) => ({ value, label: PENALTY_LABELS[value] })),
        default: config.penalizacion ?? 'lasso',
      },
      { ...num('alpha', 'Mezcla entre lasso (1) y ridge (0)', 'α', 0.05, 0.95, 0.05, initial.alpha ?? 0.5, 2), shownWhen: { key: 'penalizacion', values: ['elastic-net'] } },
      num('final', 'Logaritmo de λ al final de la animación', 'log₁₀ λ', -3, 3, 0.1, initial.final ?? -1, 1),
      num('n', 'Observaciones', 'n', 20, 200, 1, initial.n ?? 60, 0),
      num('rho', 'Correlación común de los predictores', 'ρ', 0, 0.95, 0.05, initial.rho ?? 0.3, 2),
      num('sigma', 'Desviación del error', 'σ', 0.5, 6, 0.1, initial.sigma ?? 3, 1),
    ],
    [config.penalizacion, initial.alpha, initial.final, initial.n, initial.rho, initial.sigma],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const penalty = (PENALTIES as readonly string[]).includes(String(v.penalizacion)) ? (v.penalizacion as Penalty) : 'lasso';
  const alpha = Number(v.alpha);
  const n = Number(v.n);
  const rho = Number(v.rho);
  const sigma = Number(v.sigma);
  const finalLog = Number(v.final);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => pathData(seed.seed, n, rho, sigma, penalty, alpha), [seed.seed, n, rho, sigma, penalty, alpha]);
  const logs = data.lambdas.map((l) => Math.log10(l));
  const lastIndex = Math.max(0, logs.findIndex((l) => l <= finalLog + 1e-9) === -1 ? logs.length - 1 : logs.findIndex((l) => l <= finalLog + 1e-9));
  const { index, playback } = useStepTimeline({
    count: lastIndex,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${n}|${rho}|${sigma}|${penalty}|${alpha}|${finalLog}`,
    autoplay: false,
    startAtEnd: true,
  });
  const lambda = data.lambdas[index] ?? NaN;
  const logLambda = logs[index] ?? NaN;
  const beta = data.betas[index] ?? [];
  const nonzero = beta.filter((b) => Math.abs(b) > 1e-9).length;
  const df = penalty === 'ridge' ? ridgeDegreesOfFreedom(data.x, lambda) : nonzero;
  const trainMse = meanSquaredErrorOf(data.x, data.y, beta);
  const estimationError = beta.reduce((s, b, j) => s + (b - (data.truth[j] ?? 0)) ** 2, 0);
  const olsError = data.leastSquares.reduce((s, b, j) => s + (b - (data.truth[j] ?? 0)) ** 2, 0);
  const all = data.betas.flat().concat(data.truth, data.leastSquares);
  const top = Math.max(...all.map(Math.abs)) * 1.1 || 1;
  const xDomain: [number, number] = [Math.min(...logs), Math.max(...logs)];
  const description =
    `${PENALTY_LABELS[penalty]}${penalty === 'elastic-net' ? ` con α = ${f2(alpha)}` : ''} en log₁₀ λ = ${f2(logLambda)}: ${nonzero} de ${PATH_BETAS.length} coeficientes distintos de cero ` +
    `y ${f2(df)} grados de libertad efectivos. Error cuadrático de los coeficientes respecto a los verdaderos ${f3(estimationError)}, contra ${f3(olsError)} de mínimos cuadrados.`;
  const penaltyTex =
    penalty === 'ridge'
      ? '\\tfrac{\\lambda}{2}\\lVert\\boldsymbol\\beta\\rVert_2^2'
      : penalty === 'lasso'
        ? '\\lambda\\lVert\\boldsymbol\\beta\\rVert_1'
        : `\\lambda\\big(${f2(alpha)}\\lVert\\boldsymbol\\beta\\rVert_1 + \\tfrac{${f2(1 - alpha)}}{2}\\lVert\\boldsymbol\\beta\\rVert_2^2\\big)`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'λ actual', value: `${f3(lambda)} (log₁₀ λ = ${f2(logLambda)})` },
        { label: 'Coeficientes distintos de cero', value: `${nonzero} de ${PATH_BETAS.length}` },
        { label: 'Grados de libertad efectivos', value: f2(df) },
        { label: 'ECM de entrenamiento', value: f3(trainMse) },
        { label: 'Error de los coeficientes', value: `${f3(estimationError)} (mínimos cuadrados ${f3(olsError)})`, color: DATA_COLORS.secondary },
      ]}
      legend={[
        ...PATH_BETAS.map((b, j) => ({ label: `β${j + 1} (verdadero ${f2(b)})`, color: seriesColor(j), shape: 'line' as const })),
        { label: 'Coeficiente verdadero', color: DATA_COLORS.muted, shape: 'dashed' as const },
        { label: 'Mínimos cuadrados', color: DATA_COLORS.text, shape: 'ring' as const },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\hat{\\boldsymbol\\beta}_\\lambda = \\arg\\min_{\\boldsymbol\\beta}\\ \\tfrac{1}{2n}\\lVert\\mathbf{y}-\\mathbf{X}\\boldsymbol\\beta\\rVert_2^2 + ${penaltyTex},\\quad \\lambda = ${f3(lambda)}:\\ ${nonzero}\\text{ coeficientes activos}`}
      />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.5rem', width: '100%' }}>
        <FunctionPlot
          xDomain={xDomain}
          yDomain={[-top, top]}
          aspect={0.82}
          xLabel="log₁₀ λ"
          label={`Trayectoria de los coeficientes contra log₁₀ λ. ${description}`}
          curves={[{ f: () => 0, color: DATA_COLORS.muted, width: 1 }]}
        >
          {(scales) => (
            <g aria-hidden="true">
              {PATH_BETAS.map((_, j) => {
                const points = data.betas.map((b, k) => `${scales.x(logs[k] ?? 0).toFixed(1)},${scales.y(b[j] ?? 0).toFixed(1)}`);
                return (
                  <g key={j}>
                    <polyline points={points.join(' ')} fill="none" stroke={seriesColor(j)} strokeOpacity={0.18} strokeWidth={1.5} />
                    <polyline points={points.slice(0, index + 1).join(' ')} fill="none" stroke={seriesColor(j)} strokeWidth={2.2} />
                  </g>
                );
              })}
              <line x1={scales.x(logLambda)} x2={scales.x(logLambda)} y1={scales.y(-top)} y2={scales.y(top)} stroke={DATA_COLORS.muted} strokeDasharray="4 3" />
            </g>
          )}
        </FunctionPlot>
        <FunctionPlot
          xDomain={[0.4, PATH_BETAS.length + 0.6]}
          yDomain={[-top, top]}
          aspect={0.82}
          xLabel="coeficiente j"
          label={`Coeficientes en λ = ${f3(lambda)} junto a los verdaderos y a los de mínimos cuadrados`}
          curves={[{ f: () => 0, color: DATA_COLORS.muted, width: 1 }]}
        >
          {(scales) => (
            <g aria-hidden="true">
              {PATH_BETAS.map((_, j) => {
                const b = beta[j] ?? 0;
                const x0 = scales.x(j + 1 - 0.32);
                const x1 = scales.x(j + 1 + 0.32);
                return (
                  <g key={j}>
                    <rect x={x0} width={x1 - x0} y={Math.min(scales.y(b), scales.y(0))} height={Math.abs(scales.y(b) - scales.y(0))} fill={seriesColor(j)} fillOpacity={0.85} />
                    <line x1={x0 - 3} x2={x1 + 3} y1={scales.y(data.truth[j] ?? 0)} y2={scales.y(data.truth[j] ?? 0)} stroke={DATA_COLORS.muted} strokeWidth={2} strokeDasharray="4 2" />
                    <circle cx={scales.x(j + 1)} cy={scales.y(data.leastSquares[j] ?? 0)} r={4} fill="none" stroke={DATA_COLORS.text} strokeWidth={1.5} />
                  </g>
                );
              })}
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
