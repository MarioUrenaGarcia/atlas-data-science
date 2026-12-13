import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { transferWeights } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ForecastViz.module.css';

const WEEKS = 52;
const WEIGHTS = 16;
const CAMPAIGNS = [6, 20, 34];

/**
 * Advertising campaigns (input) and weekly sales (output) linked by a
 * transfer function omega B^b / (1 - delta B). The step bar follows the
 * effect of the first campaign week by week through the impulse response.
 */
export function TransferView({
  title,
  omega: omega0,
  delta: delta0,
  delay: delay0,
  seed: seed0,
}: {
  title: string;
  omega: number;
  delta: number;
  delay: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'omega',
      label: 'Efecto inmediato por millón',
      min: 0,
      max: 8,
      step: 0.5,
      default: omega0,
      symbol: 'ω₀',
      digits: 1,
    },
    {
      type: 'number',
      key: 'delta',
      label: 'Persistencia del efecto',
      min: 0,
      max: 0.9,
      step: 0.05,
      default: delta0,
      symbol: 'δ₁',
      digits: 2,
    },
    {
      type: 'number',
      key: 'b',
      label: 'Retardo',
      min: 0,
      max: 4,
      step: 1,
      default: delay0,
      symbol: 'b',
      unit: 'semanas',
    },
  ];
  const parameters = useParameters(definitions);
  const omega = Number(parameters.values.omega);
  const delta = Number(parameters.values.delta);
  const b = Number(parameters.values.b);
  const seed = useSeed(seed0);
  const weights = transferWeights(omega, delta, b, WEIGHTS);
  const gain = delta < 1 ? omega / (1 - delta) : Number.NaN;
  const { input, effect, output } = useMemo(() => {
    const random = new Random(seed.seed);
    const v = transferWeights(omega, delta, b, WEEKS);
    const x = Array.from({ length: WEEKS }, (_, t) => (CAMPAIGNS.includes(t) ? 1 : 0));
    const fx = x.map((_, t) => v.reduce((a, w, j) => a + w * (x[t - j] ?? 0), 0));
    let noise = 0;
    const y = fx.map((e) => {
      noise = 0.5 * noise + random.normal(0, 1);
      return 40 + e + noise;
    });
    return { input: x, effect: fx, output: y };
  }, [omega, delta, b, seed.seed]);
  const { index, playback } = useStepTimeline({
    count: WEIGHTS - 1,
    labels: Array.from({ length: WEIGHTS }, (_, j) => `Semana ${j} después de la primera campaña`),
    rate: 2,
    resetKey: `${seed.seed}|${omega}|${delta}|${b}`,
  });
  const g = (v: number) => formatNumber(v, 2);
  const start = CAMPAIGNS[0] ?? 0;
  const tex = `v_{${index}} = ${index < b ? '0' : `${g(omega)} \\times ${g(delta)}^{${index - b}} = ${g(weights[index] ?? 0)}`},\\quad g = \\frac{\\omega_0}{1 - \\delta_1} = ${g(gain)}`;
  const description =
    `Función de transferencia con ω₀ = ${g(omega)}, δ₁ = ${g(delta)} y retardo ${b}: ` +
    `pesos ${weights.slice(0, 5).map(g).join(', ')}, ganancia total ${g(gain)} unidades por millón invertido.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Peso de la semana actual',
          value: g(weights[index] ?? 0),
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Efecto acumulado hasta esta semana',
          value: g(weights.slice(0, index + 1).reduce((a, w) => a + w, 0)),
        },
        { label: 'Ganancia de largo plazo', value: g(gain), color: DATA_COLORS.secondary },
      ]}
      legend={[
        {
          label: 'Inversión en publicidad (millones)',
          color: DATA_COLORS.tertiary,
          shape: 'square',
        },
        { label: 'Ventas', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Efecto de la publicidad', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Semana actual', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Pesos de respuesta al impulso',
        columns: ['semana j', 'vⱼ'],
        rows: weights.map((w, j) => [j, g(w)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: output.map((y, t) => ({ x: t + 1, y })),
            color: DATA_COLORS.primary,
            width: 1.3,
          },
          {
            points: effect.map((e, t) => ({ x: t + 1, y: 40 + e })),
            color: DATA_COLORS.secondary,
            width: 2.2,
          },
        ]}
        xDomain={[1, WEEKS]}
        yDomain={[Math.min(...output) - 2, Math.max(...output) + 2]}
        xLabel="semana t"
        yLabel="ventas (miles de unidades)"
      >
        {({ x, y, box }) => (
          <g>
            {input.map((v, t) =>
              v > 0 ? (
                <rect
                  key={t}
                  x={x(t + 1) - 4}
                  width={8}
                  y={box.inner.top + box.inner.height - 24}
                  height={24}
                  fill={DATA_COLORS.tertiary}
                  opacity={0.7}
                />
              ) : null,
            )}
            <circle
              cx={x(start + index + 1)}
              cy={y(output[start + index] ?? 0)}
              r={6}
              fill={DATA_COLORS.highlight}
            />
          </g>
        )}
      </SeriesChart>
      <p className={styles.panelTitle}>Pesos de respuesta al impulso vⱼ</p>
      <Correlogram
        values={weights.slice(1).map((w, j) => (j < index ? w : Number.NaN))}
        label="Pesos de la función de transferencia"
        yLabel="vⱼ"
        xLabel="semanas después del impulso j"
        highlight={index}
        domain={[0, Math.max(1, omega) * 1.1]}
        aspect={0.28}
        minHeight={140}
      />
      <p className={styles.caption}>
        El peso de la semana 0 es {g(weights[0] ?? 0)}; las barras muestran las semanas 1 en
        adelante.
      </p>
    </VizFrame>
  );
}
