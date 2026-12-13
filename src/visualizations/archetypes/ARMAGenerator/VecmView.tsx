import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';

const MONTHS = 36;
const MARGIN = 200;
const SHOCK_MONTH = 6;
const SHOCK = 200;
const NOISE = 20;

/**
 * Two cointegrated prices in error-correction form,
 * Delta p_t = alpha (p1 - p2 - 200)_{t-1} + e_t. Without a starting point the
 * prices begin in equilibrium and a shock separates them in month 6; with a
 * starting point they begin out of equilibrium. The step bar moves month by month.
 */
export function VecmView({
  title,
  alpha1: alpha10,
  alpha2: alpha20,
  start,
  noise: noise0,
  seed: seed0,
}: {
  title: string;
  alpha1: number;
  alpha2: number;
  start?: readonly number[];
  noise: boolean;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'a1',
      label: 'Ajuste del precio de Guadalajara',
      min: -0.8,
      max: 0,
      step: 0.05,
      default: alpha10,
      symbol: 'α₁',
      digits: 2,
    },
    {
      type: 'number',
      key: 'a2',
      label: 'Ajuste del precio de Monterrey',
      min: 0,
      max: 0.8,
      step: 0.05,
      default: alpha20,
      symbol: 'α₂',
      digits: 2,
    },
    { type: 'toggle', key: 'ruido', label: 'Agregar choques aleatorios cada mes', default: noise0 },
  ];
  const parameters = useParameters(definitions);
  const a1 = Number(parameters.values.a1);
  const a2 = Number(parameters.values.a2);
  const noise = Boolean(parameters.values.ruido);
  const seed = useSeed(seed0);
  const startKey = start ? start.join(',') : '';
  const path = useMemo(() => {
    const random = new Random(seed.seed);
    const initial = startKey ? startKey.split(',').map(Number) : [5200, 5000];
    let p1 = initial[0] ?? 5200;
    let p2 = initial[1] ?? 5000;
    const out = [[p1, p2]];
    for (let t = 1; t <= MONTHS; t += 1) {
      const dev = p1 - p2 - MARGIN;
      const e1 = noise ? random.normal(0, NOISE) : 0;
      const e2 = noise ? random.normal(0, NOISE) : 0;
      p1 += a1 * dev + e1 + (!startKey && t === SHOCK_MONTH ? SHOCK : 0);
      p2 += a2 * dev + e2;
      out.push([p1, p2]);
    }
    return out;
  }, [seed.seed, a1, a2, noise, startKey]);
  const { index, playback } = useStepTimeline({
    count: MONTHS,
    labels: Array.from({ length: MONTHS + 1 }, (_, t) => `Mes ${t}`),
    rate: 3,
    resetKey: `${seed.seed}|${a1}|${a2}|${noise}|${startKey}`,
  });
  const shown = path.slice(0, index + 1);
  const dev = path.map((v) => (v[0] ?? 0) - (v[1] ?? 0) - MARGIN);
  const g = (v: number, d = 0) => formatNumber(v, d);
  const prev = path[Math.max(0, index - 1)] ?? [0, 0];
  const prevDev = dev[Math.max(0, index - 1)] ?? 0;
  const tex =
    index === 0
      ? `\\Delta\\mathbf{p}_t = \\begin{pmatrix} ${formatNumber(a1, 2)} \\\\ ${formatNumber(a2, 2)} \\end{pmatrix}(p_{1,t-1} - p_{2,t-1} - ${MARGIN}) + \\boldsymbol\\varepsilon_t`
      : `\\text{mes } ${index}:\\ ${formatNumber(a1, 2)} \\times ${g(prevDev)} = ${g(a1 * prevDev, 1)},\\quad ${formatNumber(a2, 2)} \\times ${g(prevDev)} = ${g(a2 * prevDev, 1)}`;
  const speed = 1 + a1 - a2;
  const description =
    `Ajustes α = (${formatNumber(a1, 2)}, ${formatNumber(a2, 2)}): cada mes el desequilibrio se multiplica por ${formatNumber(speed, 2)} sin choques. ` +
    `Mes ${index}: Guadalajara ${g(path[index]?.[0] ?? 0)}, Monterrey ${g(path[index]?.[1] ?? 0)}, desviación ${g(dev[index] ?? 0)}; ` +
    `un mes antes la desviación era ${g(prevDev)} (precios ${g(prev[0] ?? 0)} y ${g(prev[1] ?? 0)}).`;
  const all = path.flat();

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={noise ? seed : undefined}
      parameters={parameters}
      readouts={[
        { label: 'Guadalajara', value: g(path[index]?.[0] ?? 0), color: DATA_COLORS.primary },
        { label: 'Monterrey', value: g(path[index]?.[1] ?? 0), color: DATA_COLORS.secondary },
        {
          label: 'Desviación del equilibrio',
          value: g(dev[index] ?? 0),
          color: DATA_COLORS.highlight,
        },
        { label: 'Factor de corrección por mes', value: formatNumber(speed, 2) },
      ]}
      legend={[
        { label: 'Precio en Guadalajara', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Precio en Monterrey', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Desviación del equilibrio', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Precios y desviación por mes',
        columns: ['mes', 'Guadalajara', 'Monterrey', 'desviación'],
        rows: path.map((v, t) => [t, g(v[0] ?? 0), g(v[1] ?? 0), g(dev[t] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Precios en las dos ciudades"
        series={[
          {
            points: shown.map((v, t) => ({ x: t, y: v[0] ?? 0 })),
            color: DATA_COLORS.primary,
            width: 2,
          },
          {
            points: shown.map((v, t) => ({ x: t, y: v[1] ?? 0 })),
            color: DATA_COLORS.secondary,
            width: 2,
          },
        ]}
        xDomain={[0, MONTHS]}
        yDomain={[Math.min(...all) - 20, Math.max(...all) + 20]}
        xLabel="mes t"
        yLabel="pesos por tonelada"
        aspect={0.35}
      />
      <p className={styles.panelTitle}>Desviación del equilibrio p₁ - p₂ - 200</p>
      <SeriesChart
        label="Desviación del equilibrio"
        series={[
          {
            points: dev.slice(0, index + 1).map((v, t) => ({ x: t, y: v })),
            color: DATA_COLORS.highlight,
            width: 2,
          },
        ]}
        xDomain={[0, MONTHS]}
        yDomain={[Math.min(-20, ...dev) - 10, Math.max(20, ...dev) + 10]}
        xLabel="mes t"
        yLabel="pesos"
        aspect={0.22}
        minHeight={140}
      />
    </VizFrame>
  );
}
