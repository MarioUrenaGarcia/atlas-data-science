import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  empiricalVariogram,
  fieldMoments,
  gaussianField,
  theoreticalVariogram,
} from '../../../lib/stochastic/randomField.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import type { VisualizationProps } from '../../types.ts';
import { GridCanvas } from '../../shared/GridCanvas.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import type { RandomFieldConfig } from './schema.ts';
import styles from './RandomField.module.css';

const FRAMES = 160;
const FRAMES_PER_SECOND = 20;
/** Smallest smoothing scale: at this length the field is practically white noise. */
const START_SCALE = 0.3;
/** Correlation 0.05 is reached at sqrt(2 log 20) = 2.45 correlation lengths. */
const PRACTICAL_RANGE = Math.sqrt(2 * Math.log(20));

/**
 * Stationary Gaussian random field on a periodic grid, built by smoothing
 * white noise with a Gaussian kernel so that its correlation decays like
 * exp(-h^2 / (2 l^2)). The animation keeps the same white noise and lets the
 * smoothing length grow from almost zero to the chosen l: independent cells
 * merge into patches, and the empirical variogram, compared with the
 * theoretical one at the current length, bends to reach its plateau later.
 */
export default function RandomField({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as RandomFieldConfig;
  const size = config.tamano ?? 64;
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'escala',
          label: 'Longitud de correlación (celdas)',
          symbol: 'ℓ',
          min: 0.5,
          max: 20,
          step: 0.5,
          digits: 1,
          default: config.escala ?? 5,
        },
        {
          type: 'number',
          key: 'pepita',
          label: 'Fracción de ruido independiente',
          symbol: 'ν',
          min: 0,
          max: 1,
          step: 0.05,
          digits: 2,
          default: config.pepita ?? 0,
        },
      ]),
    [config.escala, config.pepita],
  );
  const parameters = useParameters(definitions);
  const { escala: lengthScale, pepita: nugget } = parameters.values;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const { shown, playback } = useReveal(
    FRAMES,
    FRAMES_PER_SECOND,
    `${lengthScale}|${nugget}|${seed.seed}`,
    0,
  );
  const scale = START_SCALE + (lengthScale - START_SCALE) * (shown / FRAMES);
  // A fresh generator with the same seed reproduces the same white noise at
  // every frame, so only the smoothing length changes between frames.
  const field = useMemo(
    () => gaussianField(size, Math.max(START_SCALE, scale), new Random(seed.seed), nugget),
    [size, scale, nugget, seed.seed],
  );
  const maxLag = Math.min(Math.floor(size / 2), Math.max(10, Math.ceil(3 * lengthScale)));
  const variogram = useMemo(() => empiricalVariogram(field, size, maxLag), [field, size, maxLag]);
  const moments = fieldMoments(field);
  const row = Math.floor(size / 2);
  const profile = Array.from({ length: size }, (_, column) => ({
    x: column,
    y: field[row * size + column] ?? 0,
  }));

  const description =
    `Campo gaussiano de ${size} por ${size} celdas: el mismo ruido blanco suavizado con longitud ${formatNumber(scale, 1)} de ${formatNumber(lengthScale, 1)}, con fracción de ruido ${formatNumber(nugget, 2)}. ` +
    `Media ${formatNumber(moments.mean, 2)} y varianza ${formatNumber(moments.variance, 2)}; el variograma deja de crecer hacia ${formatNumber(PRACTICAL_RANGE * scale, 0)} celdas, unas 2.45 longitudes de correlación.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Longitud de correlación actual y final',
          value: `${formatNumber(scale, 1)} y ${formatNumber(lengthScale, 1)}`,
          color: DATA_COLORS.primary,
        },
        { label: 'Media del campo', value: formatNumber(moments.mean, 3) },
        {
          label: 'Varianza del campo',
          value: formatNumber(moments.variance, 3),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Alcance práctico 2.45ℓ (correlación 0.05)',
          value: `${formatNumber(PRACTICAL_RANGE * scale, 1)} celdas`,
        },
        {
          label: 'Variograma a distancia 1 (observado y teórico)',
          value: `${formatNumber(variogram[1] ?? 0, 3)} y ${formatNumber(theoreticalVariogram(1, scale, 1, nugget), 3)}`,
        },
      ]}
      legend={[
        { label: 'Valores bajos', color: DATA_COLORS.primary },
        { label: 'Valores altos', color: DATA_COLORS.secondary },
        { label: 'Variograma empírico', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Variograma teórico', color: DATA_COLORS.text, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\operatorname{Cov}\\big(Z(\\mathbf{x}), Z(\\mathbf{x} + \\mathbf{h})\\big) = ${formatNumber(1 - nugget, 2)}\\, e^{-\\|\\mathbf{h}\\|^2 / (2 \\cdot ${formatNumber(scale, 1)}^2)}, \\qquad \\gamma(h) = 1 - \\operatorname{Cov}(h)`}
      />
      <div className={styles.pair}>
        <GridCanvas
          values={field}
          size={size}
          domain={[-2.5, 2.5]}
          lowColor={DATA_COLORS.primary}
          highColor={DATA_COLORS.secondary}
          markedRow={row}
          label={description}
        />
        <div>
          <p className={styles.panelTitle}>Variograma</p>
          <SeriesChart
            series={[
              {
                points: variogram.map((y, x) => ({ x, y })),
                color: DATA_COLORS.secondary,
                dots: true,
              },
              {
                points: Array.from({ length: 81 }, (_, i) => ({
                  x: (maxLag * i) / 80,
                  y: theoreticalVariogram((maxLag * i) / 80, scale, 1, nugget),
                })),
                color: DATA_COLORS.text,
                width: 2,
              },
            ]}
            xDomain={[0, maxLag]}
            yDomain={[0, 1.4]}
            label="Variograma empírico del campo actual y variograma teórico"
            xLabel="distancia h (celdas)"
            aspect={0.7}
            minHeight={200}
          />
        </div>
      </div>
      <p className={styles.panelTitle}>Perfil del campo a lo largo del renglón marcado</p>
      <SeriesChart
        series={[{ points: profile, color: DATA_COLORS.primary, width: 2 }]}
        xDomain={[0, size - 1]}
        yDomain={[-3, 3]}
        label="Valores del campo a lo largo de un renglón"
        xLabel="columna"
        aspect={0.25}
        minHeight={150}
      />
    </VizFrame>
  );
}
