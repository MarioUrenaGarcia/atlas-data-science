import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { overfitExpectations } from '../../../lib/regression/regularization.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { num } from '../MultivariateExplorer/shared.ts';
import { OVERFIT_BETAS, overfitData, TEST_SIZE } from './overfit.ts';
import type { RegularizationConfig } from './schema.ts';

const STEPS_PER_SECOND = 3;
/** Test points drawn in the right panel; the error uses all of them. */
const TEST_SHOWN = 60;
/** The error axis stops at this multiple of the error of the model with no predictors; larger values are clipped. */
const ERROR_CEILING = 1.6;
const f3 = (x: number) => formatNumber(x, 3);

interface OverfitViewProps {
  config: RegularizationConfig;
  conceptId: string;
  title: string;
}

/**
 * Least squares with more and more predictors on a fixed training sample.
 * Only the first three predictors matter. Each step adds one more column of
 * noise: the training error keeps falling toward zero, while the error on
 * new observations bottoms out once the three real predictors are in and
 * then climbs without bound as p approaches n. The dashed curves are the
 * exact expectations; the dots belong to the sample on screen. The right
 * panel compares predictions with observed values in both samples.
 */
export function OverfitView({ config, conceptId, title }: OverfitViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('n', 'Observaciones de entrenamiento', 'n', 12, 60, 1, initial.n ?? 30, 0),
      num('sigma', 'Desviación del error', 'σ', 0.3, 3, 0.1, initial.sigma ?? 1, 1),
      num('p', 'Predictores al final de la animación', 'p', 1, 57, 1, initial.p ?? 27, 0),
    ],
    [initial.n, initial.sigma, initial.p],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const n = Number(v.n);
  const sigma = Number(v.sigma);
  const pMax = n - 3;
  const pEnd = Math.min(pMax, Math.max(1, Number(v.p)));
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => overfitData(seed.seed, n, sigma), [seed.seed, n, sigma]);
  const { index, playback } = useStepTimeline({
    count: pEnd - 1,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${n}|${sigma}|${pEnd}`,
    autoplay: false,
    startAtEnd: true,
  });
  const p = index + 1;
  const step = data.steps[p - 1];
  const sigma2 = sigma * sigma;
  const expected = (k: number) => overfitExpectations(n, Math.round(k), sigma2, OVERFIT_BETAS.slice(Math.min(OVERFIT_BETAS.length, Math.round(k))));
  const ceiling = ERROR_CEILING * (sigma2 + OVERFIT_BETAS.reduce((s, b) => s + b * b, 0));
  const expectedNow = expected(p);
  const best = data.steps.reduce((a, b) => (b.testMse < a.testMse ? b : a), data.steps[0] ?? { p: 1, testMse: NaN });
  const allY = [...data.trainY, ...data.testY.slice(0, TEST_SHOWN)];
  const fittedNow = [...(step?.trainFitted ?? []), ...(step?.testFitted.slice(0, TEST_SHOWN) ?? [])];
  const low = Math.min(...allY, ...fittedNow.filter((value) => Math.abs(value) < 50));
  const high = Math.max(...allY, ...fittedNow.filter((value) => Math.abs(value) < 50));
  const pad = (high - low) * 0.08;
  const domain: [number, number] = [low - pad, high + pad];
  const description =
    `Modelo con ${p} predictores de los cuales ${Math.min(p, 3)} importan, ajustado con ${n} observaciones. ` +
    `Error cuadrático medio de entrenamiento ${f3(step?.trainMse ?? NaN)} (esperado ${f3(expectedNow.train)}) y en ${TEST_SIZE} observaciones nuevas ${f3(step?.testMse ?? NaN)} (esperado ${Number.isFinite(expectedNow.test) ? f3(expectedNow.test) : 'infinito'}). ` +
    `R² de entrenamiento ${f3(step?.r2 ?? NaN)}. El menor error de prueba de esta muestra ocurre con ${best.p} predictores.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Predictores en el modelo', value: `${p} de ${pMax} posibles` },
        { label: 'ECM de entrenamiento', value: f3(step?.trainMse ?? NaN), color: DATA_COLORS.primary },
        { label: 'ECM en datos nuevos', value: f3(step?.testMse ?? NaN), color: DATA_COLORS.secondary },
        { label: 'R² de entrenamiento', value: f3(step?.r2 ?? NaN) },
        { label: 'R² ajustada', value: f3(step?.adjustedR2 ?? NaN) },
        { label: 'Menor error en datos nuevos', value: `con ${best.p} predictores` },
      ]}
      legend={[
        { label: 'Error de entrenamiento', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Error en datos nuevos', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Valores esperados', color: DATA_COLORS.muted, shape: 'dashed' as const },
        { label: 'Observaciones de prueba', color: DATA_COLORS.secondary, shape: 'ring' as const },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`p = ${p}:\\quad \\mathbb{E}[\\text{ECM}_{\\text{ent}}] = ${f3(expectedNow.train)},\\quad \\mathbb{E}[\\text{ECM}_{\\text{nuevo}}] = ${Number.isFinite(expectedNow.test) ? f3(expectedNow.test) : '\\infty'}`}
      />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.5rem', width: '100%' }}>
        <FunctionPlot
          xDomain={[0.5, pMax + 0.5]}
          yDomain={[0, ceiling]}
          aspect={0.82}
          xLabel="número de predictores p"
          label={`Error cuadrático medio contra el número de predictores. ${description}`}
          overlay={(scales) => (
            <text x={scales.x(0.5) + 6} y={scales.y(ceiling) + 14} fontSize={12} fill={DATA_COLORS.muted}>
              error cuadrático medio
            </text>
          )}
          curves={[
            { f: (k) => expected(Math.max(1, k)).train, color: DATA_COLORS.primary, width: 1.5, dashed: true },
            { f: (k) => Math.min(ceiling * 2, expected(Math.max(1, k)).test), color: DATA_COLORS.secondary, width: 1.5, dashed: true },
          ]}
        >
          {(scales) => (
            <g aria-hidden="true">
              <line x1={scales.x(p)} x2={scales.x(p)} y1={scales.y(0)} y2={scales.y(ceiling)} stroke={DATA_COLORS.muted} strokeDasharray="4 3" />
              {data.steps.slice(0, p).map((s) => (
                <g key={s.p}>
                  <circle cx={scales.x(s.p)} cy={scales.y(Math.min(ceiling, s.trainMse))} r={3.5} fill={DATA_COLORS.primary} />
                  <circle cx={scales.x(s.p)} cy={scales.y(Math.min(ceiling, s.testMse))} r={3.5} fill={DATA_COLORS.secondary} />
                </g>
              ))}
            </g>
          )}
        </FunctionPlot>
        <FunctionPlot
          xDomain={domain}
          yDomain={domain}
          aspect={0.82}
          xLabel="valor observado"
          label={`Predicción contra valor observado con ${p} predictores: entrenamiento en puntos llenos, observaciones nuevas en anillos`}
          curves={[{ f: (x) => x, color: DATA_COLORS.muted, width: 1.5, dashed: true }]}
        >
          {(scales) => (
            <g aria-hidden="true">
              {data.testY.slice(0, TEST_SHOWN).map((y, i) => (
                <circle key={`t${i}`} cx={scales.x(y)} cy={scales.y(step?.testFitted[i] ?? 0)} r={3.5} fill="none" stroke={DATA_COLORS.secondary} strokeWidth={1.4} />
              ))}
              {data.trainY.map((y, i) => (
                <circle key={`e${i}`} cx={scales.x(y)} cy={scales.y(step?.trainFitted[i] ?? 0)} r={3.5} fill={DATA_COLORS.primary} />
              ))}
              <text x={scales.x(domain[0]) + 6} y={scales.y(domain[1]) + 14} fontSize={12} fill={DATA_COLORS.muted}>
                predicción
              </text>
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
