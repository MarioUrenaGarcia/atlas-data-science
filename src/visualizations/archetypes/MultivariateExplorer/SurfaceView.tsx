import { useCallback, useMemo, useState } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { conditionalNormal, covariance2, mvnPdf } from '../../../lib/distributions/multivariate.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Vector } from '../../../lib/linalg/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { SurfacePlot3D, type AxisDef } from '../../core/three/index.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './MultivariateExplorer.module.css';
import type { MultivariateConfig } from './schema.ts';
import { CasePanel } from './CasePanel.tsx';
import { bivariateDefinitions, loadPreset, num } from './shared.ts';

/** Probabilities whose density levels are drawn as contour lines on the surface and the floor. */
const LEVEL_PROBABILITIES = [0.25, 0.5, 0.75, 0.9];
/** Movement of the cut per step while sweeping, in standard deviations of X₁. */
const SWEEP_STEP = 0.05;
const SWEEP_RATE = 12;
const SWEEP_REACH = 2.5;
const TABLE_POINTS = 9;
/** The density axis tops out a little above the peak so the surface fills the box. */
const HEADROOM = 1.15;

interface SurfaceViewProps {
  config: MultivariateConfig;
  title: string;
}

/**
 * Density of a bivariate normal as a real 3D surface. A vertical plane at
 * X₁ = a cuts it; the curve on the plane is the conditional density of X₂
 * up to a constant, its peak sits on the regression line, and the chart
 * below shows the same curve normalized next to the marginal of X₂.
 * Playing sweeps the cut across X₁ so the peak travels along the line.
 */
export function SurfaceView({ config, title }: SurfaceViewProps) {
  const initial = config.valores ?? {};
  const names = useMemo<readonly [string, string]>(
    () => config.variables ?? ['X₁', 'X₂'],
    [config.variables],
  );
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      ...bivariateDefinitions(initial),
      num('corte', `Corte: valor observado de ${names[0]}`, 'a', -6, 6, 0.05, initial.corte ?? 1),
    ],
    // The definitions depend only on the frontmatter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const mu1 = Number(v.mu1);
  const mu2 = Number(v.mu2);
  const s1 = Number(v.sigma1);
  const s2 = Number(v.sigma2);
  const rho = Number(v.rho);
  const a = Number(v.corte);
  const mu: Vector = useMemo(() => [mu1, mu2], [mu1, mu2]);
  const sigma = useMemo(() => covariance2(s1, s2, rho), [s1, s2, rho]);
  const f = useMemo(() => (x: number, y: number) => mvnPdf([x, y], mu, sigma), [mu, sigma]);
  const peak = 1 / (2 * Math.PI * s1 * s2 * Math.sqrt(1 - rho * rho));

  // The box covers 3.5 standard deviations on each side; rounding keeps the axes still while ρ moves.
  const xAxis = useMemo<AxisDef>(
    () => ({ name: names[0], min: mu1 - 3.5 * s1, max: mu1 + 3.5 * s1 }),
    [names, mu1, s1],
  );
  const yAxis = useMemo<AxisDef>(
    () => ({ name: names[1], min: mu2 - 3.5 * s2, max: mu2 + 3.5 * s2 }),
    [names, mu2, s2],
  );
  const zAxis = useMemo<AxisDef>(
    () => ({ name: 'densidad f(x₁, x₂)', min: 0, max: Number((peak * HEADROOM).toPrecision(2)) }),
    [peak],
  );
  // The ellipse holding probability q has density level peak * (1 - q).
  const levels = useMemo(() => LEVEL_PROBABILITIES.map((q) => peak * (1 - q)), [peak]);

  const conditional = conditionalNormal(mu, sigma, a);
  const conditionalMean = conditional.mean;
  const sd = Math.sqrt(conditional.variance);
  const slope = (rho * s2) / s1;
  const height = f(a, conditional.mean);
  const marginal1 = normal(mu1, s1);
  const marginal2 = normal(mu2, s2);
  const condDist = normal(conditional.mean, sd);
  const regression = useMemo<[number, number][]>(
    () =>
      Array.from({ length: 41 }, (_, index) => {
        const x = mu1 - 3.5 * s1 + (7 * s1 * index) / 40;
        return [x, mu2 + slope * (x - mu1)];
      }),
    [mu1, mu2, s1, slope],
  );

  const [direction, setDirection] = useState(1);
  const sweep = useCallback(
    (count: number) => {
      let next = a;
      let dir = direction;
      for (let k = 0; k < count; k += 1) {
        next += dir * SWEEP_STEP * s1;
        if (next > mu1 + SWEEP_REACH * s1 || next < mu1 - SWEEP_REACH * s1) {
          dir = -dir;
          next += 2 * dir * SWEEP_STEP * s1;
        }
      }
      setDirection(dir);
      parameters.set('corte', Number(next.toFixed(3)));
    },
    [a, direction, s1, mu1, parameters],
  );
  const playback = usePlayback({
    step: () => sweep(1),
    stepMany: sweep,
    reset: () => parameters.set('corte', initial.corte ?? 1),
    rate: SWEEP_RATE,
    autoplay: false,
  });

  // Plain objects: the React compiler memoizes them, and the surface only rebuilds its overlay.
  const point = {
    x: a,
    y: conditionalMean,
    label: `E[${names[1]} | ${names[0]} = ${formatNumber(a, 2)}] = ${formatNumber(conditionalMean, 2)}`,
  };
  const slice = { axis: 'x' as const, value: a };

  const tex =
    `f(${formatNumber(a, 2)},\\,x_2) = f_{X_1}(${formatNumber(a, 2)})\\, f_{X_2\\mid X_1}(x_2) ` +
    `= ${formatNumber(marginal1.pdf(a), 3)} \\cdot \\mathcal{N}\\!\\left(x_2;\\ ${formatNumber(conditional.mean, 2)},\\ ${formatNumber(conditional.variance, 3)}\\right)`;

  const description =
    `Superficie de la densidad normal bivariada de ${names[0]} y ${names[1]} con correlación ${formatNumber(rho, 2)}; ` +
    `su pico mide ${formatNumber(peak, 3)}. El plano vertical en ${names[0]} = ${formatNumber(a, 2)} corta una curva ` +
    `cuyo máximo está en ${names[1]} = ${formatNumber(conditional.mean, 2)}, a la altura ${formatNumber(height, 3)}. ` +
    `Normalizada, es la densidad condicional: normal con media ${formatNumber(conditional.mean, 2)} y desviación ${formatNumber(sd, 3)}, ` +
    `más angosta que la marginal (desviación ${formatNumber(s2, 3)}).`;

  const table = Array.from({ length: TABLE_POINTS }, (_, index) => {
    const x2 = conditional.mean + ((index - (TABLE_POINTS - 1) / 2) * sd) / 2;
    return [
      formatNumber(x2, 2),
      Number(f(a, x2).toFixed(4)),
      Number(condDist.pdf(x2).toFixed(4)),
      Number(marginal2.pdf(x2).toFixed(4)),
    ];
  });

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: `Corte a (${names[0]})`, value: formatNumber(a, 2), color: DATA_COLORS.highlight },
        {
          label: `Media condicional E[${names[1]} | ${names[0]} = a]`,
          value: formatNumber(conditional.mean, 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'Desviación condicional σ₂√(1 - ρ²)', value: formatNumber(sd, 3) },
        { label: `Desviación marginal de ${names[1]}`, value: formatNumber(s2, 3) },
        { label: 'Altura de la curva en su pico', value: formatNumber(height, 4) },
        { label: 'Pico de la superficie', value: formatNumber(peak, 4) },
        { label: 'Pendiente de la regresión ρσ₂/σ₁', value: formatNumber(slope, 3) },
      ]}
      legend={[
        { label: 'Superficie f(x₁, x₂), más oscura donde es más alta', color: DATA_COLORS.primary },
        { label: 'Curvas de nivel (25, 50, 75 y 90 %)', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Plano del corte y curva que corta', color: DATA_COLORS.highlight, shape: 'line' },
        {
          label: 'Recta de regresión sobre la superficie',
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
        { label: `Marginal de ${names[1]}`, color: DATA_COLORS.muted, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: `Densidad a lo largo del corte ${names[0]} = ${formatNumber(a, 2)}`,
        columns: [
          names[1],
          'altura de la superficie f(a, x₂)',
          'densidad condicional',
          'densidad marginal',
        ],
        rows: table,
      }}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={tex} />
      <SurfacePlot3D
        label={description}
        f={f}
        x={xAxis}
        y={yAxis}
        z={zAxis}
        levels={levels}
        slice={slice}
        path={regression}
        point={point}
        onSelect={({ x }) =>
          parameters.set('corte', Number(Math.max(-6, Math.min(6, x)).toFixed(2)))
        }
      />
      <p className={styles.note}>
        Altura: densidad conjunta, probabilidad por unidad de área. Un clic sobre la superficie
        mueve el corte; reproducir lo hace recorrer {names[0]}.
      </p>
      <p className={styles.panelTitle}>
        La curva del corte, dividida entre f({names[0]} = {formatNumber(a, 2)}) ={' '}
        {formatNumber(marginal1.pdf(a), 3)}, es la densidad condicional de {names[1]}
      </p>
      <FunctionPlot
        xDomain={[mu2 - 4 * s2, mu2 + 4 * s2]}
        label={`Densidad condicional de ${names[1]} dado ${names[0]} = ${formatNumber(a, 2)} frente a la marginal`}
        xLabel={names[1]}
        curves={[
          { f: (x) => marginal2.pdf(x), color: DATA_COLORS.muted, dashed: true },
          { f: (x) => condDist.pdf(x), color: DATA_COLORS.highlight, width: 2.5 },
        ]}
      />
    </VizFrame>
  );
}
