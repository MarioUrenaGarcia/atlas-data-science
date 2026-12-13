import { useMemo } from 'react';
import { poisson } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { dispersion, poissonPattern, quadratCounts } from '../../../lib/stochastic/spatial.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CountHistogram } from '../../shared/CountHistogram.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { PointField } from './PointField.tsx';
import styles from './SpatialPointPattern.module.css';

const SWEEP_SECONDS = 8;

interface HomogeneousViewProps {
  title: string;
  expected: number;
  cells: number;
  seed: number;
}

/**
 * Homogeneous spatial Poisson process on the unit square: the total count is
 * Poisson(lambda) and, given it, the points are independent and uniform. The
 * square is divided into quadrats; their counts are independent
 * Poisson(lambda / cells^2) variables, so their variance-to-mean ratio is
 * close to one.
 */
export function HomogeneousView({
  title,
  expected,
  cells: initialCells,
  seed: initialSeed,
}: HomogeneousViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'puntos',
          label: 'Intensidad (puntos esperados en el cuadrado)',
          symbol: 'λ',
          min: 10,
          max: 600,
          step: 10,
          default: expected,
        },
        {
          type: 'number',
          key: 'celdas',
          label: 'Celdas por lado',
          symbol: 'c',
          min: 2,
          max: 8,
          step: 1,
          default: initialCells,
        },
      ]),
    [expected, initialCells],
  );
  const parameters = useParameters(definitions);
  const { puntos: lambda, celdas: cells } = parameters.values;
  const seed = useSeed(initialSeed);
  const points = useMemo(
    () => poissonPattern(lambda, 1, 1, new Random(seed.seed)),
    [lambda, seed.seed],
  );
  const { shown, playback } = useReveal(
    points.length,
    Math.max(1, points.length / SWEEP_SECONDS),
    `${lambda}|${seed.seed}`,
    0,
  );
  const visible = points.slice(0, shown);
  const counts = quadratCounts(visible, cells, 1, 1);
  const finalCounts = quadratCounts(points, cells, 1, 1);
  const cellMean = lambda / (cells * cells);
  const law = poisson(cellMean);
  const stats = dispersion(finalCounts);
  const kMax = Math.max(6, Math.ceil(cellMean + 4 * Math.sqrt(cellMean) + 2));

  const description =
    `${shown} de ${points.length} puntos colocados; se esperaban ${lambda}. Cada una de las ${cells * cells} celdas espera ${formatNumber(cellMean, 2)} puntos; ` +
    `con el patrón completo, la razón varianza entre media de los conteos es ${formatNumber(stats.index, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Puntos colocados',
          value: `${shown} de ${points.length}`,
          color: DATA_COLORS.primary,
        },
        { label: 'Total esperado λ|A|', value: String(lambda) },
        { label: 'Media por celda λ|A|/c²', value: formatNumber(cellMean, 2) },
        {
          label: 'Media y varianza de los conteos',
          value: `${formatNumber(stats.mean, 2)} y ${formatNumber(stats.variance, 2)}`,
        },
        {
          label: 'Razón varianza / media',
          value: formatNumber(stats.index, 2),
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Punto del patrón', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Frecuencia de los conteos por celda', color: DATA_COLORS.secondary },
        { label: 'Poisson(λ|A|/c²)', color: DATA_COLORS.primary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`N(B) \\sim \\text{Poisson}(\\lambda |B|) = \\text{Poisson}\\Big(${lambda} \\cdot \\tfrac{1}{${cells * cells}}\\Big) = \\text{Poisson}(${formatNumber(cellMean, 2)})`}
      />
      <div className={styles.pair}>
        <PointField
          points={visible}
          cells={cells}
          counts={counts}
          label={`Patrón de Poisson con ${shown} puntos y los conteos por celda`}
        />
        <div>
          <p className={styles.panelTitle}>Conteos por celda contra la Poisson</p>
          <CountHistogram
            values={shown >= points.length ? finalCounts : counts}
            pmf={(k) => law.pmf(k)}
            kMax={kMax}
            label="Frecuencia de los conteos de las celdas con la distribución de Poisson"
            axisLabel="puntos en una celda"
            aspect={0.8}
          />
        </div>
      </div>
    </VizFrame>
  );
}
