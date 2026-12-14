import { useMemo } from 'react';
import {
  fitLogistic,
  logisticLoss,
  logisticStep,
  type LogisticModel,
} from '../../../lib/ml/classifiers.ts';
import { logisticGradient, logisticMinibatchStep } from '../../../lib/ml/linear.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import svgStyles from '../../core/svg/svg.module.css';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { twoClassData } from './data.ts';
import styles from './LinearClassifierLab.module.css';
import type { ModeConfig } from './schema.ts';

const TARGET_SECONDS = 12;
const OPTIMUM_STEPS = 4000;
const OPTIMUM_RATE = 0.5;
const GRID = 40;
const LEVELS = 9;

interface GradientViewProps {
  config: ModeConfig<'gradiente'>;
  title: string;
  seed: number;
}

/**
 * Gradient descent on the logistic cross entropy, seen in weight space. The
 * background shows the loss over (w1, w2) with w0 fixed at its optimal value;
 * the full-batch path moves smoothly downhill while the mini-batch path,
 * which uses a random subset of points per step, zigzags around it. The loss
 * is convex, so both approach the same minimum.
 */
export function GradientView({ config, title, seed: initialSeed }: GradientViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'tasa',
        label: 'Tasa de aprendizaje',
        symbol: 'η',
        min: 0.01,
        max: 5,
        step: 0.01,
        digits: 2,
        default: config.tasa ?? 0.5,
      },
      {
        type: 'number',
        key: 'lote',
        label: 'Tamaño del minilote',
        symbol: 'b',
        min: 1,
        max: 300,
        step: 1,
        default: config.lote ?? 8,
      },
      {
        type: 'number',
        key: 'separacion',
        label: 'Separación entre las clases',
        symbol: 'd',
        min: 0,
        max: 8,
        step: 0.25,
        digits: 2,
        default: config.separacion ?? 2,
      },
    ],
    [config.tasa, config.lote, config.separacion],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const rate = Number(values.tasa);
  const separation = Number(values.separacion);
  const count = config.puntos ?? 100;
  const batch = Math.min(count, Number(values.lote));
  const iterations = config.iteraciones ?? 120;
  const seed = useSeed(initialSeed);

  const data = useMemo(
    () => twoClassData(new Random(seed.seed), count, separation),
    [seed.seed, count, separation],
  );
  const optimum = useMemo(() => fitLogistic(data, OPTIMUM_STEPS, OPTIMUM_RATE), [data]);
  const paths = useMemo(() => {
    const random = new Random(seed.seed + 1);
    const start: LogisticModel = { w: [optimum.w[0], 0, 0] };
    const full: LogisticModel[] = [start];
    const mini: LogisticModel[] = [start];
    for (let k = 0; k < iterations; k += 1) {
      const fullPrevious = full[k] ?? start;
      full.push(logisticStep(fullPrevious, data, rate));
      const order = random.shuffle(data.map((_, i) => i)).slice(0, batch);
      mini.push(logisticMinibatchStep(mini[k] ?? start, data, order, rate));
    }
    return { full, mini };
  }, [seed.seed, data, rate, batch, iterations, optimum]);

  const { index, playback } = useStepTimeline({
    count: iterations,
    rate: Math.max(2, iterations / TARGET_SECONDS),
    resetKey: `${seed.seed}|${count}|${separation}|${rate}|${batch}|${iterations}`,
  });
  const full = paths.full[index] ?? paths.full[0];
  const mini = paths.mini[index] ?? paths.mini[0];
  const fullLoss = full ? logisticLoss(full, data) : 0;
  const miniLoss = mini ? logisticLoss(mini, data) : 0;
  const bestLoss = logisticLoss(optimum, data);
  const grad = full ? logisticGradient(full, data) : { grad: [0, 0, 0], norm: 0 };
  const f = (v: number, d = 3) => formatNumber(v, d);

  const allW = [...paths.full, ...paths.mini, optimum].flatMap((m) => [m.w[1], m.w[2]]);
  const span = Math.max(1, ...allW.map(Math.abs)) * 1.15;
  const w1Domain: [number, number] = [-span, span];
  const w2Domain: [number, number] = [-span, span];
  const landscape = useMemo(() => {
    const domain: [number, number] = [-span, span];
    const cells: number[] = [];
    for (let j = 0; j < GRID; j += 1) {
      for (let i = 0; i < GRID; i += 1) {
        const w1 = domain[0] + ((i + 0.5) / GRID) * (domain[1] - domain[0]);
        const w2 = domain[0] + ((j + 0.5) / GRID) * (domain[1] - domain[0]);
        cells.push(logisticLoss({ w: [optimum.w[0], w1, w2] }, data));
      }
    }
    return cells;
  }, [data, optimum, span]);
  const lo = Math.min(...landscape);
  const hi = Math.max(...landscape);
  const lossCurve = (list: LogisticModel[]) =>
    list.slice(0, index + 1).map((m, x) => ({ x, y: logisticLoss(m, data) }));

  const header = `\\mathbf{w} \\leftarrow \\mathbf{w} - \\eta\\, \\frac{1}{b}\\sum_{i \\in B} \\big(\\sigma(\\mathbf{w}^\\top \\tilde{\\mathbf{x}}_i) - y_i\\big)\\tilde{\\mathbf{x}}_i, \\qquad b = ${batch}, \\quad \\eta = ${f(rate, 2)}, \\quad \\|\\nabla L\\| = ${f(grad.norm, 4)}`;
  const description =
    `Descenso de gradiente con tasa ${f(rate, 2)} en ${count} puntos. Iteración ${index} de ${iterations}: ` +
    `la pérdida con el gradiente completo es ${f(fullLoss)} y con minilotes de ${batch} puntos ${f(miniLoss)}, contra el mínimo ${f(bestLoss)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Iteración', value: `${index} de ${iterations}` },
        { label: 'Pérdida con gradiente completo', value: f(fullLoss), color: DATA_COLORS.primary },
        {
          label: `Pérdida con minilotes de ${batch}`,
          value: f(miniLoss),
          color: DATA_COLORS.highlight,
        },
        { label: 'Pérdida mínima', value: f(bestLoss), color: DATA_COLORS.secondary },
        { label: 'Norma del gradiente completo', value: f(grad.norm, 4) },
        {
          label: 'Pesos óptimos (w₀, w₁, w₂)',
          value: `(${optimum.w.map((v) => f(v, 2)).join(', ')})`,
        },
      ]}
      legend={[
        { label: 'Gradiente completo', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Minilotes', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Mínimo', color: DATA_COLORS.secondary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Pérdida sobre (w₁, w₂) con w₀ en su óptimo</p>
          <ChartSvg label={description} aspect={0.85} minHeight={260} maxHeight={440}>
            {(box) => {
              const { left, top, width, height } = box.inner;
              const x = (v: number) =>
                left + ((v - w1Domain[0]) / (w1Domain[1] - w1Domain[0])) * width;
              const y = (v: number) =>
                top + height - ((v - w2Domain[0]) / (w2Domain[1] - w2Domain[0])) * height;
              const cw = width / GRID;
              const ch = height / GRID;
              const pathOf = (list: LogisticModel[]) =>
                list
                  .slice(0, index + 1)
                  .map((m, k) => `${k === 0 ? 'M' : 'L'} ${x(m.w[1])} ${y(m.w[2])}`)
                  .join(' ');
              return (
                <>
                  {landscape.map((value, k) => {
                    const i = k % GRID;
                    const j = Math.floor(k / GRID);
                    const level = Math.floor(
                      (LEVELS * Math.log(value / lo)) / Math.log(hi / lo + 1e-12),
                    );
                    return (
                      <rect
                        key={k}
                        x={left + i * cw}
                        y={top + height - (j + 1) * ch}
                        width={cw + 0.5}
                        height={ch + 0.5}
                        shapeRendering="crispEdges"
                        fill={DATA_COLORS.primary}
                        opacity={0.05 + 0.5 * (1 - Math.min(LEVELS, level) / LEVELS)}
                      />
                    );
                  })}
                  <path
                    d={pathOf(paths.full)}
                    fill="none"
                    stroke={DATA_COLORS.primary}
                    strokeWidth={2.5}
                  />
                  <path
                    d={pathOf(paths.mini)}
                    fill="none"
                    stroke={DATA_COLORS.highlight}
                    strokeWidth={1.6}
                  />
                  <circle
                    cx={x(optimum.w[1])}
                    cy={y(optimum.w[2])}
                    r={6}
                    fill={DATA_COLORS.secondary}
                  />
                  <text
                    className={svgStyles.tickLabel}
                    x={left + width / 2}
                    y={top + height + 16}
                    textAnchor="middle"
                  >
                    w₁
                  </text>
                  <text
                    className={svgStyles.tickLabel}
                    x={left - 10}
                    y={top + height / 2}
                    textAnchor="end"
                  >
                    w₂
                  </text>
                </>
              );
            }}
          </ChartSvg>
        </div>
        <div>
          <p className={styles.panelTitle}>Pérdida por iteración</p>
          <SeriesChart
            series={[
              { points: lossCurve(paths.full), color: DATA_COLORS.primary, width: 2 },
              { points: lossCurve(paths.mini), color: DATA_COLORS.highlight, width: 1.4 },
              {
                points: [
                  { x: 0, y: bestLoss },
                  { x: iterations, y: bestLoss },
                ],
                color: DATA_COLORS.secondary,
                dashed: true,
              },
            ]}
            xDomain={[0, iterations]}
            yDomain={[
              0,
              Math.max(Math.log(2), ...paths.mini.map((m) => logisticLoss(m, data))) * 1.05,
            ]}
            xLabel="iteración"
            yLabel="entropía cruzada"
            label={`Pérdida por iteración con gradiente completo y con minilotes; mínimo ${f(bestLoss)}.`}
            aspect={0.85}
          />
        </div>
      </div>
    </VizFrame>
  );
}
