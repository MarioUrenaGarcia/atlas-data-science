import { useCallback, useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import type { BiasVarianceConfig } from './schema.ts';

const MAX_DARTS = 400;
const DARTS_PER_SECOND = 4;
const QUICK_DARTS = 50;
const INITIAL_DARTS = 12;
const RINGS = [1, 0.75, 0.5, 0.25];

interface Dart {
  x: number;
  y: number;
}

interface DartsViewProps {
  config: BiasVarianceConfig;
  conceptId: string;
  title: string;
}

/**
 * The classic dartboard picture of bias and variance. Each dart is the
 * prediction of a model trained on a different sample; the bull's eye is
 * the true value. Bias is how far the average dart lands from the center,
 * variance how scattered the darts are around their own average, and the
 * mean squared distance to the center is exactly bias squared plus variance.
 */
export function DartsView({ config, conceptId, title }: DartsViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('sesgo', 'Sesgo (distancia del promedio al centro)', 'b', 0, 0.8, 0.05, initial.sesgo ?? 0.4, 2),
      num('dispersion', 'Dispersión de los dardos', 's', 0.02, 0.4, 0.01, initial.dispersion ?? 0.08, 2),
    ],
    [initial.sesgo, initial.dispersion],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const bias = Number(v.sesgo);
  const spread = Number(v.dispersion);
  // The aim point sits up and to the right so bias reads as a displacement.
  const aim = useMemo(() => ({ x: bias / Math.SQRT2, y: bias / Math.SQRT2 }), [bias]);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random): Dart => ({ x: random.normal(aim.x, spread), y: random.normal(aim.y, spread) }),
    [aim, spread],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${bias}|${spread}`, draw, {
    max: MAX_DARTS,
    rate: DARTS_PER_SECOND,
    initial: INITIAL_DARTS,
  });
  const count = Math.max(1, samples.length);
  const meanX = samples.reduce((s, d) => s + d.x, 0) / count;
  const meanY = samples.reduce((s, d) => s + d.y, 0) / count;
  const biasSquared = meanX * meanX + meanY * meanY;
  const variance = samples.reduce((s, d) => s + (d.x - meanX) ** 2 + (d.y - meanY) ** 2, 0) / count;
  const mse = samples.reduce((s, d) => s + d.x * d.x + d.y * d.y, 0) / count;
  const kind =
    bias < 0.15
      ? spread < 0.15
        ? 'sesgo bajo y varianza baja'
        : 'sesgo bajo y varianza alta'
      : spread < 0.15
        ? 'sesgo alto y varianza baja'
        : 'sesgo alto y varianza alta';
  const description =
    `${samples.length} dardos con ${kind}. Sesgo al cuadrado ${formatNumber(biasSquared, 4)}, varianza ${formatNumber(variance, 4)} ` +
    `y distancia cuadrática media al centro ${formatNumber(mse, 4)}, que es su suma.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK_DARTS} onClick={() => stepMany(QUICK_DARTS)} />}
      readouts={[
        { label: 'Dardos', value: String(samples.length) },
        { label: 'Sesgo² (promedio al centro)', value: formatNumber(biasSquared, 4), color: DATA_COLORS.secondary },
        { label: 'Varianza (alrededor del promedio)', value: formatNumber(variance, 4), color: DATA_COLORS.primary },
        { label: 'Error cuadrático medio', value: formatNumber(mse, 4) },
        { label: 'Sesgo² + varianza', value: formatNumber(biasSquared + variance, 4) },
        { label: 'Caso', value: kind },
      ]}
      legend={[
        { label: 'Dardos (predicciones)', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Promedio de los dardos', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Valor verdadero', color: DATA_COLORS.text, shape: 'circle' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\underbrace{${formatNumber(mse, 4)}}_{\\text{ECM}} = \\underbrace{${formatNumber(biasSquared, 4)}}_{\\text{sesgo}^2} + \\underbrace{${formatNumber(variance, 4)}}_{\\text{varianza}}`}
      />
      <ChartSvg label={description} aspect={1} minHeight={260} maxHeight={420}>
        {(box) => {
          const size = Math.min(box.inner.width, box.inner.height);
          const cx = box.inner.left + box.inner.width / 2;
          const cy = box.inner.top + box.inner.height / 2;
          const scale = size / 2;
          const px = (x: number) => cx + x * scale;
          const py = (y: number) => cy - y * scale;
          return (
            <g aria-hidden="true">
              {RINGS.map((r, i) => (
                <circle
                  key={r}
                  cx={cx}
                  cy={cy}
                  r={r * scale}
                  fill={i % 2 === 0 ? 'var(--color-accent-soft)' : 'var(--color-surface)'}
                  stroke={DATA_COLORS.grid}
                  strokeWidth={1.5}
                />
              ))}
              <circle cx={cx} cy={cy} r={6} fill={DATA_COLORS.text} />
              {samples.map((d, i) => (
                <circle key={i} cx={px(d.x)} cy={py(d.y)} r={3.5} fill={DATA_COLORS.primary} fillOpacity={0.7} />
              ))}
              {samples.length > 0 && (
                <>
                  <line x1={cx} y1={cy} x2={px(meanX)} y2={py(meanY)} stroke={DATA_COLORS.secondary} strokeWidth={2} strokeDasharray="5 3" />
                  <circle cx={px(meanX)} cy={py(meanY)} r={7} fill={DATA_COLORS.secondary} stroke="var(--color-surface)" strokeWidth={2} />
                </>
              )}
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
