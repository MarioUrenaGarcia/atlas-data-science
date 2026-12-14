import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { continuousWaveletTransform } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './SpectrumViz.module.css';
import { HeatGrid } from './HeatGrid.tsx';

const OMEGA0 = 6;
/** Fourier period of the Morlet wavelet at scale s: 4 pi s / (omega0 + sqrt(2 + omega0^2)). */
const PERIOD_FACTOR = (4 * Math.PI) / (OMEGA0 + Math.sqrt(2 + OMEGA0 * OMEGA0));
const SCALES = 28;
/** Rate of change of the chirp frequency: from 1/64 to 1/22 cycles per step over 512 steps. */
const CHIRP_SLOPE = (1 / 22 - 1 / 64) / 512;
const COLUMNS = 120;
const CHUNKS = 10;

export type CwtSignal = 'aceleracion' | 'ciclo-intermedio';

interface Scenario {
  x: number[];
  unit: string;
  minPeriod: number;
  maxPeriod: number;
}

function scenario(kind: CwtSignal, seed: number): Scenario {
  const random = new Random(seed);
  if (kind === 'ciclo-intermedio') {
    // Fifty years of monthly data; a four-year cycle is active only in the middle two decades.
    const x = Array.from(
      { length: 600 },
      (_, t) =>
        (t >= 240 && t < 480 ? Math.cos((2 * Math.PI * t) / 48) : 0) + 0.4 * random.normal(),
    );
    return { x, unit: 'meses', minPeriod: 6, maxPeriod: 120 };
  }
  const x = Array.from({ length: 512 }, (_, t) => {
    const phase = 2 * Math.PI * (t / 64 + (CHIRP_SLOPE * t * t) / 2);
    return (
      Math.cos(phase) +
      (t >= 300 && t < 330 ? 1.5 * Math.cos((2 * Math.PI * t) / 6) : 0) +
      0.2 * random.normal()
    );
  });
  return { x, unit: 'periodos', minPeriod: 4, maxPeriod: 100 };
}

/**
 * Continuous wavelet transform with the Morlet wavelet: the signal above and
 * its scalogram below, time against period on a logarithmic scale, built
 * column by column. Either a cycle that speeds up with a brief fast burst, or
 * fifty years of monthly data with a four-year cycle active only in the middle.
 */
export function CwtView({
  title,
  signal: signal0,
  seed: seed0,
}: {
  title: string;
  signal: CwtSignal;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'senal',
      label: 'Señal',
      options: [
        { value: 'aceleracion', label: 'ciclo que se acelera con un pulso' },
        { value: 'ciclo-intermedio', label: 'ciclo de 4 años activo a la mitad' },
      ],
      default: signal0,
    },
  ];
  const parameters = useParameters(definitions);
  const kind = parameters.values.senal as CwtSignal;
  const seed = useSeed(seed0);
  const sc = useMemo(() => scenario(kind, seed.seed), [kind, seed.seed]);
  const { periods, scales, power } = useMemo(() => {
    const ps = Array.from(
      { length: SCALES },
      (_, i) => sc.minPeriod * (sc.maxPeriod / sc.minPeriod) ** (i / (SCALES - 1)),
    );
    const ss = ps.map((p) => p / PERIOD_FACTOR);
    return { periods: ps, scales: ss, power: continuousWaveletTransform(sc.x, ss, OMEGA0) };
  }, [sc]);
  const n = sc.x.length;
  const stride = Math.ceil(n / COLUMNS);
  const cols = Array.from({ length: Math.ceil(n / stride) }, (_, c) => c * stride);
  const max = Math.max(1e-9, ...power.flat());
  const grid = cols.map((t) => power.map((row) => ((row[t] ?? 0) / max) ** 2));
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    labels: Array.from(
      { length: CHUNKS + 1 },
      (_, k) => `Columnas hasta t = ${Math.round((k * n) / CHUNKS)}`,
    ),
    rate: 2,
    resetKey: `${kind}|${seed.seed}`,
  });
  const shownCols = Math.round((index * cols.length) / CHUNKS);
  const g = (v: number, d = 1) => formatNumber(v, d);
  const target = kind === 'ciclo-intermedio' ? 48 : 64;
  const targetScale = target / PERIOD_FACTOR;
  const nearest = periods.reduce(
    (b, p, i) =>
      Math.abs(Math.log(p / target)) < Math.abs(Math.log((periods[b] ?? 1) / target)) ? i : b,
    0,
  );
  const active = cols.filter((t) => ((power[nearest]?.[t] ?? 0) / max) ** 2 > 0.25);
  const tex = `\\lambda = \\frac{4\\pi a}{\\omega_0 + \\sqrt{2 + \\omega_0^2}} = ${g(PERIOD_FACTOR, 3)}\\,a:\\quad \\text{periodo } ${target} \\Rightarrow a = ${g(targetScale)}`;
  const description =
    kind === 'ciclo-intermedio'
      ? `Cincuenta años de datos mensuales con un ciclo de 48 meses activo entre los meses 240 y 480. El ciclo aparece en la escala ${g(targetScale)}; la potencia en ese periodo supera la cuarta parte del máximo entre los meses ${active[0] ?? 0} y ${active[active.length - 1] ?? 0}.`
      : `Un ciclo cuyo periodo baja de 64 a unos 22 datos y un pulso breve de periodo 6 entre t = 300 y 330: el escalograma traza una curva descendente y una mancha corta en periodos pequeños.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Periodo por unidad de escala', value: g(PERIOD_FACTOR, 3) },
        {
          label: `Escala del periodo ${target}`,
          value: g(targetScale),
          color: DATA_COLORS.primary,
        },
        ...(kind === 'ciclo-intermedio'
          ? [
              {
                label: 'Meses con potencia alta en 48 meses',
                value: active.length ? `${active[0]} a ${active[active.length - 1]}` : 'ninguno',
                color: DATA_COLORS.highlight,
              },
            ]
          : []),
      ]}
      legend={[
        { label: 'Señal', color: DATA_COLORS.text, shape: 'line' },
        {
          label: 'Potencia de la transformada (más oscuro, mayor)',
          color: DATA_COLORS.primary,
          shape: 'square',
        },
        { label: 'Borde del cono de influencia', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Potencia media por periodo',
        columns: ['periodo', 'escala', 'potencia media'],
        rows: periods.map((p, i) => [
          g(p),
          g(scales[i] ?? 0),
          g((power[i] ?? []).reduce((a, b) => a + b, 0) / n, 3),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Señal"
        series={[
          { points: sc.x.map((v, t) => ({ x: t, y: v })), color: DATA_COLORS.text, width: 0.9 },
        ]}
        xDomain={[0, n - 1]}
        yDomain={[Math.min(...sc.x) - 0.2, Math.max(...sc.x) + 0.2]}
        xLabel={`tiempo (${sc.unit})`}
        yLabel="señal"
        aspect={0.22}
        minHeight={130}
      />
      <p className={styles.panelTitle}>Escalograma: periodo en escala logarítmica</p>
      <HeatGrid
        label={description}
        values={grid}
        columns={shownCols}
        xDomain={[0, n - 1]}
        yDomain={[0, SCALES - 1]}
        xLabel={`tiempo (${sc.unit})`}
        yLabel={`índice de periodo (${g(sc.minPeriod, 0)} a ${g(sc.maxPeriod, 0)})`}
        overlay={({ x, y }) => (
          <g>
            {periods.map((_, i) =>
              i % 3 === 0 ? (
                <g key={i}>
                  <line
                    x1={x(Math.min(n - 1, Math.SQRT2 * (scales[i] ?? 0)))}
                    x2={x(Math.min(n - 1, Math.SQRT2 * (scales[i] ?? 0)))}
                    y1={y(i - 0.5)}
                    y2={y(i + 0.5)}
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2}
                  />
                  <line
                    x1={x(Math.max(0, n - 1 - Math.SQRT2 * (scales[i] ?? 0)))}
                    x2={x(Math.max(0, n - 1 - Math.SQRT2 * (scales[i] ?? 0)))}
                    y1={y(i - 0.5)}
                    y2={y(i + 0.5)}
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={2}
                  />
                </g>
              ) : null,
            )}
          </g>
        )}
      />
      <p className={styles.caption}>
        Las marcas verticales señalan el borde del cono de influencia: fuera de ellas la wavelet se
        sale de los datos.
      </p>
    </VizFrame>
  );
}
