import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  DEFAULT_KERNEL_PARAMETERS,
  kernelValue,
  KERNEL_IDS,
  sampleGaussianProcess,
  timeGrid,
  type KernelId,
} from '../../../lib/stochastic/gaussianProcess.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import styles from './ProcessFoundations.module.css';
import { useReveal } from '../../shared/useReveal.ts';

const GRID_POINTS = 121;
const HEATMAP_CELLS = 30;
const SAMPLES_PER_SECOND = 2;

const KERNEL_LABELS: Record<KernelId, string> = {
  'cuadratico-exponencial': 'Cuadrático exponencial (trayectorias suaves)',
  exponencial: 'Exponencial (Ornstein-Uhlenbeck, trayectorias ásperas)',
  browniano: 'Browniano, mínimo de s y t',
  periodico: 'Periódico con periodo 1',
};

const KERNEL_TEX: Record<KernelId, (l: string) => string> = {
  'cuadratico-exponencial': (l) =>
    `K(s,t) = \\exp\\!\\left(-\\frac{(s-t)^2}{2 \\cdot ${l}^2}\\right)`,
  exponencial: (l) => `K(s,t) = \\exp\\!\\left(-\\frac{|s-t|}{${l}}\\right)`,
  browniano: () => 'K(s,t) = \\min(s,t)',
  periodico: (l) => `K(s,t) = \\exp\\!\\left(-\\frac{2\\sin^2(\\pi |s-t|)}{${l}^2}\\right)`,
};

interface GaussianViewProps {
  title: string;
  kernel: KernelId;
  scale: number;
  samples: number;
  s: number;
  t: number;
  seed: number;
}

/**
 * A centered Gaussian process is fixed by its covariance function. The heat
 * map shows K(s, t) on the grid and the paths are exact draws of the
 * multivariate normal with that covariance, revealed one by one. The two
 * marked times link one cell of the matrix to the vertical cuts.
 */
export function GaussianView({
  title,
  kernel: initialKernel,
  scale: initialScale,
  samples: initialSamples,
  s: initialS,
  t: initialT,
  seed: initialSeed,
}: GaussianViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'nucleo',
          label: 'Función de covarianza',
          options: KERNEL_IDS.map((value) => ({ value, label: KERNEL_LABELS[value] })),
          default: initialKernel,
        },
        {
          type: 'number',
          key: 'escala',
          label: 'Escala de longitud',
          symbol: 'ℓ',
          min: 0.05,
          max: 2,
          step: 0.05,
          digits: 2,
          default: initialScale,
        },
        {
          type: 'number',
          key: 's',
          label: 'Primer instante',
          symbol: 's',
          min: 0,
          max: 1,
          step: 0.05,
          digits: 2,
          default: initialS,
        },
        {
          type: 'number',
          key: 't',
          label: 'Segundo instante',
          symbol: 't',
          min: 0,
          max: 1,
          step: 0.05,
          digits: 2,
          default: initialT,
        },
        {
          type: 'number',
          key: 'muestras',
          label: 'Trayectorias',
          symbol: 'K',
          min: 1,
          max: 30,
          step: 1,
          default: initialSamples,
        },
      ]),
    [initialKernel, initialScale, initialS, initialT, initialSamples],
  );
  const parameters = useParameters(definitions);
  const { nucleo, escala, s, t, muestras: count } = parameters.values;
  const kernel = nucleo as KernelId;
  const kernelParameters = useMemo(
    () => ({ ...DEFAULT_KERNEL_PARAMETERS, length: escala }),
    [escala],
  );
  const grid = useMemo(() => timeGrid(0, 1, GRID_POINTS), []);
  const times = useMemo(() => Float64Array.from(grid), [grid]);
  const seed = useSeed(initialSeed);
  const paths = useMemo(
    () => sampleGaussianProcess(grid, kernel, kernelParameters, count, new Random(seed.seed)),
    [grid, kernel, kernelParameters, count, seed.seed],
  );
  const { shown, playback } = useReveal(
    count,
    SAMPLES_PER_SECOND,
    `${kernel}|${escala}|${count}|${seed.seed}`,
    1,
  );
  const visible = paths.slice(0, shown);
  const ordered =
    visible.length > 0
      ? [visible[visible.length - 1] as Float64Array, ...visible.slice(0, -1)]
      : [];

  const kst = kernelValue(kernel, s, t, kernelParameters);
  const kss = kernelValue(kernel, s, s, kernelParameters);
  const ktt = kernelValue(kernel, t, t, kernelParameters);
  const rho = kss > 0 && ktt > 0 ? kst / Math.sqrt(kss * ktt) : 0;
  const cells = useMemo(() => {
    const centers = Array.from({ length: HEATMAP_CELLS }, (_, i) => (i + 0.5) / HEATMAP_CELLS);
    return centers.flatMap((u, i) =>
      centers.map((v, j) => ({ i, j, value: kernelValue(kernel, u, v, kernelParameters) })),
    );
  }, [kernel, kernelParameters]);
  const maxValue = Math.max(1e-9, ...cells.map((cell) => Math.abs(cell.value)));

  const description =
    `Proceso gaussiano centrado con covarianza ${KERNEL_LABELS[kernel].toLowerCase()}, escala ${formatNumber(escala, 2)}. ` +
    `${shown} trayectorias muestreadas. K(s, t) = ${formatNumber(kst, 3)} y la correlación entre los valores en s = ${formatNumber(s, 2)} y t = ${formatNumber(t, 2)} es ${formatNumber(rho, 3)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, disabled: kernel === 'browniano' ? ['escala'] : [] }}
      readouts={[
        { label: 'Trayectorias', value: `${shown} de ${count}` },
        { label: 'Covarianza K(s, t)', value: formatNumber(kst, 3), color: DATA_COLORS.highlight },
        {
          label: 'Varianzas K(s, s) y K(t, t)',
          value: `${formatNumber(kss, 3)} y ${formatNumber(ktt, 3)}`,
        },
        {
          label: 'Correlación de X_s y X_t',
          value: formatNumber(rho, 3),
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Trayectoria más reciente', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Instantes s y t', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Intensidad: covarianza K(s, t)', color: DATA_COLORS.secondary },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`${KERNEL_TEX[kernel](formatNumber(escala, 2))}, \\qquad K(${formatNumber(s, 2)}, ${formatNumber(t, 2)}) = ${formatNumber(kst, 3)}`}
      />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Trayectorias muestreadas</p>
          <ProcessCanvas
            times={times}
            paths={ordered}
            revealed={GRID_POINTS}
            yDomain={kernel === 'browniano' ? [-3, 3] : [-3.2, 3.2]}
            label={description}
            highlightColors={[DATA_COLORS.primary, DATA_COLORS.tertiary, DATA_COLORS.quaternary]}
            cuts={[
              { t: s, color: DATA_COLORS.highlight, label: 's' },
              { t, color: DATA_COLORS.highlight, label: 't' },
            ]}
            aspect={0.75}
            minHeight={220}
            maxHeight={340}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Matriz de covarianza K(s, t)</p>
          <ChartSvg
            label={`Mapa de calor de la covarianza; la celda marcada es K(s, t) = ${formatNumber(kst, 3)}`}
            aspect={1}
            minHeight={220}
            maxHeight={340}
            margins={{ left: 44, bottom: 40, right: 12 }}
          >
            {(box) => {
              const side = Math.min(box.inner.width, box.inner.height);
              const left = box.inner.left + (box.inner.width - side) / 2;
              const x = scaleLinear()
                .domain([0, 1])
                .range([left, left + side]);
              const y = scaleLinear()
                .domain([0, 1])
                .range([box.inner.top, box.inner.top + side]);
              const cell = side / HEATMAP_CELLS;
              return (
                <>
                  <g aria-hidden="true">
                    {cells.map(({ i, j, value }) => (
                      <rect
                        key={`${i}-${j}`}
                        x={x(j / HEATMAP_CELLS)}
                        y={y(i / HEATMAP_CELLS)}
                        width={cell + 0.5}
                        height={cell + 0.5}
                        fill={DATA_COLORS.secondary}
                        opacity={0.08 + 0.92 * (Math.abs(value) / maxValue)}
                      />
                    ))}
                    <circle
                      cx={x(t)}
                      cy={y(s)}
                      r={6}
                      fill="none"
                      stroke={DATA_COLORS.highlight}
                      strokeWidth={2.5}
                    />
                  </g>
                  <Axis scale={y} orientation="left" position={left} ticks={5} label="s" />
                  <Axis
                    scale={x}
                    orientation="bottom"
                    position={box.inner.top + side}
                    ticks={5}
                    label="t"
                  />
                </>
              );
            }}
          </ChartSvg>
        </div>
      </div>
    </VizFrame>
  );
}
