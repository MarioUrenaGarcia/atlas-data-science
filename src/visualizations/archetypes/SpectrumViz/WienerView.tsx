import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './SpectrumViz.module.css';

const LAGS = 20;
const POINTS = 201;

export type WienerProcess = 'ruido' | 'ar1' | 'ma1' | 'propia';

/**
 * Autocovariance and spectrum side by side, linked by f(w) = sum_h gamma(h)
 * e^{-2 pi i w h}. The spectrum is built term by term, one lag per step; for
 * a hand-made autocovariance (gamma(0) = 1 and gamma(+/-1) chosen) it can go
 * negative, which shows that the sequence is not a valid autocovariance.
 */
export function WienerView({
  title,
  process: process0,
  coefficient: coefficient0,
}: {
  title: string;
  process: WienerProcess;
  coefficient: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'proceso',
      label: 'Proceso',
      options: [
        { value: 'ruido', label: 'ruido blanco' },
        { value: 'ar1', label: 'AR(1) con coeficiente c' },
        { value: 'ma1', label: 'MA(1) con coeficiente c' },
        { value: 'propia', label: 'γ(0) = 1 y γ(±1) = c' },
      ],
      default: process0,
    },
    {
      type: 'number',
      key: 'c',
      label: 'Coeficiente',
      min: -0.95,
      max: 0.95,
      step: 0.05,
      default: coefficient0,
      symbol: 'c',
      digits: 2,
    },
  ];
  const parameters = useParameters(definitions);
  const proc = parameters.values.proceso as WienerProcess;
  const c = Number(parameters.values.c);
  const gamma = Array.from({ length: LAGS + 1 }, (_, h) => {
    if (proc === 'ruido') return h === 0 ? 1 : 0;
    if (proc === 'ar1') return c ** h / (1 - c * c);
    if (proc === 'ma1') return h === 0 ? 1 + c * c : h === 1 ? c : 0;
    return h === 0 ? 1 : h === 1 ? c : 0;
  });
  const { index, playback } = useStepTimeline({
    count: LAGS,
    labels: Array.from({ length: LAGS + 1 }, (_, h) =>
      h === 0 ? 'Término γ(0)' : `Términos hasta el rezago ${h}`,
    ),
    rate: 3,
    resetKey: `${proc}|${c}`,
  });
  const freqs = Array.from({ length: POINTS }, (_, i) => (0.5 * i) / (POINTS - 1));
  const partial = (w: number) =>
    gamma
      .slice(0, index + 1)
      .reduce((a, gh, h) => a + (h === 0 ? gh : 2 * gh * Math.cos(2 * Math.PI * w * h)), 0);
  // The AR(1) autocovariance never vanishes, so its full spectrum uses the closed form instead of the truncated sum.
  const full = (w: number) =>
    proc === 'ar1'
      ? 1 / (1 - 2 * c * Math.cos(2 * Math.PI * w) + c * c)
      : gamma.reduce((a, gh, h) => a + (h === 0 ? gh : 2 * gh * Math.cos(2 * Math.PI * w * h)), 0);
  const spectrum = freqs.map(partial);
  const finalMin = Math.min(...freqs.map(full));
  const g = (v: number, d = 3) => formatNumber(v, d);
  const f0 = full(0);
  const fHalf = full(0.5);
  const tex = `f(\\omega) = \\gamma(0) + 2\\sum_{h=1}^{${index}}\\gamma(h)\\cos 2\\pi\\omega h,\\quad f(0) = ${g(partial(0))},\\quad f(0.5) = ${g(partial(0.5))}`;
  const valid = finalMin >= -1e-9;
  const description =
    `Autocovarianza con γ(0) = ${g(gamma[0] ?? 0)} y γ(1) = ${g(gamma[1] ?? 0)}. Su espectro vale ${g(f0)} en la frecuencia 0 y ${g(fHalf)} en 0.5; ` +
    (valid
      ? 'nunca es negativo, así que es una autocovarianza válida.'
      : `llega a ${g(finalMin)}, un valor negativo: no existe un proceso estacionario con esa autocovarianza.`);
  const lo = Math.min(0, ...spectrum, finalMin);
  const hi = Math.max(1, ...spectrum, f0, fHalf);

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'f(0)', value: g(f0), color: DATA_COLORS.primary },
        {
          label: 'f(0.5)',
          value: g(fHalf),
          color: fHalf < 0 ? DATA_COLORS.negative : DATA_COLORS.primary,
        },
        { label: 'Mínimo del espectro', value: g(finalMin) },
        {
          label: 'Autocovarianza válida',
          value: valid ? 'sí' : 'no',
          color: valid ? DATA_COLORS.primary : DATA_COLORS.negative,
        },
      ]}
      legend={[
        { label: 'Autocovarianza γ(h)', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Espectro con los términos sumados', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Nivel cero', color: DATA_COLORS.negative, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Autocovarianza',
        columns: ['rezago', 'γ(h)'],
        rows: gamma.map((v, h) => [h, g(v)]),
      }}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Autocovarianza</p>
          <Correlogram
            values={gamma.slice(1).map((v, h) => (h < index ? v : Number.NaN))}
            label="Autocovarianza"
            yLabel="γ(h)"
            color={DATA_COLORS.secondary}
            highlight={index}
            domain={[
              Math.min(-0.5, ...gamma) * 1.1,
              Math.max(1, ...gamma.slice(1).map(Math.abs)) * 1.1,
            ]}
            aspect={0.7}
          />
          <p className={styles.caption}>
            γ(0) = {g(gamma[0] ?? 0)}; las barras muestran los rezagos 1 en adelante.
          </p>
        </div>
        <div>
          <p className={styles.panelTitle}>Espectro</p>
          <SeriesChart
            label="Espectro"
            series={[
              {
                points: freqs.map((f, i) => ({ x: f, y: spectrum[i] ?? 0 })),
                color: DATA_COLORS.primary,
                width: 2.4,
              },
              {
                points: [
                  { x: 0, y: 0 },
                  { x: 0.5, y: 0 },
                ],
                color: DATA_COLORS.negative,
                width: 1.2,
                dashed: true,
              },
            ]}
            xDomain={[0, 0.5]}
            yDomain={[lo - 0.1 * (hi - lo), hi * 1.1]}
            xLabel="frecuencia ω"
            yLabel="f(ω)"
            aspect={0.7}
          />
        </div>
      </div>
    </VizFrame>
  );
}
