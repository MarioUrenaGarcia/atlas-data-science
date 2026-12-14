import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { bootstrapReplicates, movingBlockResample } from '../../../lib/inference/resampling.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, standardDeviation } from '../../../lib/stats/index.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ReplicateHistogram } from './ReplicateHistogram.tsx';
import styles from './ResamplingViz.module.css';

const DAYS = 60;
const REPLICATES = 400;
const TRUE_SERIES = 2000;
const NOISE_C = 1;

function ar1(g: Random, phi: number, length: number): number[] {
  // The first value comes from the stationary law so the series has no warm-up.
  const out = [g.normal(0, NOISE_C / Math.sqrt(1 - phi * phi))];
  for (let t = 1; t < length; t += 1) out.push(phi * (out[t - 1] as number) + g.normal(0, NOISE_C));
  return out.map((v) => Math.round(v * 100) / 100);
}

interface BlockViewProps {
  title: string;
  blockLength: number;
  phi: number;
  seed: SeedState;
}

/**
 * Daily temperature anomalies with autocorrelation phi. The ordinary
 * bootstrap shuffles days independently and destroys the dependence; the
 * moving-block bootstrap glues together runs of l consecutive days, which
 * keeps it inside each block.
 */
export function BlockView({ title, blockLength: l0, phi: p0, seed }: BlockViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'l',
        label: 'Longitud del bloque',
        symbol: 'l',
        unit: 'días',
        min: 1,
        max: 20,
        step: 1,
        default: l0,
      },
      {
        type: 'number',
        key: 'phi',
        label: 'Autocorrelación de un día al siguiente',
        symbol: 'φ',
        min: -0.9,
        max: 0.95,
        step: 0.05,
        default: p0,
        digits: 2,
      },
    ],
    [l0, p0],
  );
  const parameters = useParameters(definitions);
  const l = Number(parameters.values.l);
  const phi = Number(parameters.values.phi);

  const series = useMemo(() => ar1(new Random(seed.seed), phi, DAYS), [seed.seed, phi]);
  const blocks = useMemo(() => {
    const g = new Random(seed.seed + 1);
    return Array.from({ length: REPLICATES }, () => movingBlockResample(g, series, l));
  }, [seed.seed, series, l]);
  const blockMeans = useMemo(() => blocks.map((b) => mean(b.values)), [blocks]);
  const iidMeans = useMemo(
    () => bootstrapReplicates(new Random(seed.seed + 2), series, mean, REPLICATES),
    [seed.seed, series],
  );
  const seTrue = useMemo(() => {
    const g = new Random(seed.seed + 3);
    return standardDeviation(Array.from({ length: TRUE_SERIES }, () => mean(ar1(g, phi, DAYS))));
  }, [seed.seed, phi]);

  const { index: shown, playback } = useStepTimeline({
    count: REPLICATES,
    rate: 20,
    resetKey: `${seed.seed}|${l}|${phi}`,
  });
  const done = blockMeans.slice(0, shown);
  const seBlock = shown > 1 ? standardDeviation(done) : NaN;
  const seIid = standardDeviation(iidMeans);
  const estimate = mean(series);
  const current = shown ? blocks[shown - 1] : null;

  const header = current
    ? `\\text{réplica } ${shown}: ${current.starts.length} \\text{ bloques de } l = ${l} \\text{ días},\\quad \\bar{x}^{*} = ${formatNumber(blockMeans[shown - 1] as number, 3)},\\quad \\widehat{\\text{ee}}_{\\text{bloques}} = ${shown > 1 ? formatNumber(seBlock, 3) : '\\text{pendiente}'}`
    : `\\bar{x} = ${formatNumber(estimate, 3)}\\ {}^{\\circ}\\text{C},\\quad \\text{serie AR(1) con } \\varphi = ${formatNumber(phi, 2)}`;
  const description =
    `Serie de ${DAYS} días con autocorrelación ${formatNumber(phi, 2)}; bloques de ${l} días; ${shown} réplicas. ` +
    `Error estándar de la media: bootstrap por bloques ${shown > 1 ? formatNumber(seBlock, 3) : 'pendiente'}, bootstrap ordinario ${formatNumber(seIid, 3)}, real ${formatNumber(seTrue, 3)}.`;
  const extent = Math.max(...series.map(Math.abs), 1) * 1.1;
  const spread =
    Math.max(seTrue, seIid, ...(done.length ? [standardDeviation(blockMeans)] : [])) * 4.5;

  const seriesChart = (
    values: readonly number[],
    colorOf: (t: number) => string,
    name: string,
    shaded: boolean,
  ) => (
    <ChartSvg
      label={name}
      aspect={0.26}
      minHeight={130}
      maxHeight={190}
      margins={{ top: 10, right: 14, bottom: 40, left: 56 }}
    >
      {(box) => {
        const bottom = box.inner.top + box.inner.height;
        const x = scaleLinear()
          .domain([1, DAYS])
          .range([box.inner.left, box.inner.left + box.inner.width]);
        const y = scaleLinear().domain([-extent, extent]).range([bottom, box.inner.top]);
        return (
          <g>
            <Axis
              scale={y}
              orientation="left"
              position={box.inner.left}
              gridLength={box.inner.width}
              ticks={3}
              label="Anomalía (°C)"
            />
            <Axis scale={x} orientation="bottom" position={bottom} ticks={6} label={name} />
            <g aria-hidden="true">
              {shaded &&
                current?.starts.map((s, k) => (
                  <rect
                    key={k}
                    x={x(s + 1) - 2}
                    width={x(s + l) - x(s + 1) + 4}
                    y={box.inner.top}
                    height={box.inner.height}
                    fill={seriesColor(k)}
                    opacity={0.18}
                  />
                ))}
              {values.slice(1).map((v, t) => (
                <line
                  key={t}
                  x1={x(t + 1)}
                  x2={x(t + 2)}
                  y1={y(values[t] as number)}
                  y2={y(v)}
                  stroke={colorOf(t + 1)}
                  strokeWidth={2}
                />
              ))}
            </g>
          </g>
        );
      }}
    </ChartSvg>
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Media de la serie',
          value: `${formatNumber(estimate, 3)} °C`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Réplicas por bloques', value: `${shown} de ${REPLICATES}` },
        {
          label: 'Error estándar por bloques',
          value: shown > 1 ? formatNumber(seBlock, 3) : 'pendiente',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Error estándar del bootstrap ordinario',
          value: formatNumber(seIid, 3),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Error estándar real (2000 series)',
          value: formatNumber(seTrue, 3),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        {
          label: 'Bloques de la réplica (cada color, un bloque)',
          color: seriesColor(0),
          shape: 'square',
        },
        { label: 'Réplicas por bloques', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Bootstrap ordinario (días sueltos)', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Distribución real de la media', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Inicio de los bloques de las primeras réplicas',
        columns: ['Réplica', 'Días donde empieza cada bloque', 'Media'],
        rows: blocks
          .slice(0, Math.min(shown, 20))
          .map((b, k) => [
            k + 1,
            b.starts.map((s) => s + 1).join(', '),
            formatNumber(blockMeans[k] as number, 3),
          ]),
      }}
    >
      <FormulaLine tex={header} />
      {seriesChart(series, () => DATA_COLORS.neutral, 'Día de la serie original', true)}
      {seriesChart(
        current?.values ?? [],
        (t) => seriesColor(Math.floor(t / l)),
        'Día de la réplica (bloques pegados)',
        false,
      )}
      <p className={styles.note}>
        Arriba, la serie original con los tramos que tomó la réplica actual sombreados. En medio, la
        réplica: los mismos tramos pegados uno tras otro, cada uno con su color; dentro de un bloque
        se conserva el orden de los días.
      </p>
      <ReplicateHistogram
        values={done}
        domain={[estimate - spread, estimate + spread]}
        markers={[{ value: estimate, color: DATA_COLORS.highlight, label: 'media de la serie' }]}
        comparison={{ values: iidMeans, color: DATA_COLORS.negative }}
        density={{ f: (v) => normal(estimate, seTrue).pdf(v), color: DATA_COLORS.tertiary }}
        xLabel="Media de la réplica (°C)"
        label="Medias de las réplicas por bloques"
        note="Barras: medias de las réplicas por bloques. Línea roja escalonada: bootstrap ordinario, que remuestrea días sueltos. Curva verde: normal centrada en la media de la serie con el error estándar real; con autocorrelación positiva el bootstrap ordinario queda demasiado angosto."
      />
    </VizFrame>
  );
}
