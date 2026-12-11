import { useMemo } from 'react';
import { negativeBinomial, poisson } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, variance } from '../../../lib/stats/index.ts';
import type { Point2 } from '../../../lib/stochastic/spatial.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { PointField } from './PointField.tsx';
import styles from './SpatialPointPattern.module.css';

const BUMP_SD = 0.08;
const REALIZATIONS_PER_SECOND = 4;

interface Realization {
  centers: Point2[];
  weights: number[];
  points: Point2[];
}

function wrap(value: number): number {
  return ((value % 1) + 1) % 1;
}

/** One realization: random bump centers and heights, then Poisson points around each bump. */
function simulate(expected: number, bumps: number, random: Random): Realization {
  const centers = Array.from({ length: bumps }, () => ({
    x: random.uniform(0, 1),
    y: random.uniform(0, 1),
  }));
  const weights = centers.map(() => random.exponential(1));
  const points: Point2[] = [];
  centers.forEach((center, i) => {
    const count = random.poisson((expected * (weights[i] ?? 0)) / bumps);
    for (let k = 0; k < count; k += 1) {
      points.push({
        x: wrap(center.x + random.normal(0, BUMP_SD)),
        y: wrap(center.y + random.normal(0, BUMP_SD)),
      });
    }
  });
  return { centers, weights, points };
}

interface CoxViewProps {
  title: string;
  expected: number;
  bumps: number;
  realizations: number;
  seed: number;
}

/**
 * Cox process (doubly stochastic Poisson): in each realization the intensity
 * is itself random, a sum of Gaussian bumps with random centers and Exp(1)
 * heights, and given the intensity the points are Poisson. Total counts over
 * many realizations are overdispersed: their variance is
 * lambda + lambda^2 / k instead of the Poisson value lambda.
 */
export function CoxView({
  title,
  expected: initialExpected,
  bumps: initialBumps,
  realizations,
  seed: initialSeed,
}: CoxViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'puntos',
          label: 'Puntos esperados',
          symbol: 'λ',
          min: 10,
          max: 400,
          step: 10,
          default: initialExpected,
        },
        {
          type: 'number',
          key: 'focos',
          label: 'Focos de intensidad',
          symbol: 'k',
          min: 1,
          max: 10,
          step: 1,
          default: initialBumps,
        },
      ]),
    [initialExpected, initialBumps],
  );
  const parameters = useParameters(definitions);
  const { puntos: lambda, focos: k } = parameters.values;
  const seed = useSeed(initialSeed);
  const runs = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: realizations }, () => simulate(lambda, k, random));
  }, [lambda, k, realizations, seed.seed]);
  const { shown, playback } = useReveal(
    realizations,
    REALIZATIONS_PER_SECOND,
    `${lambda}|${k}|${seed.seed}`,
    1,
  );
  const current = runs[shown - 1] ?? runs[0];
  const totals = runs.slice(0, shown).map((run) => run.points.length);
  const theoreticalVariance = lambda + (lambda * lambda) / k;
  const hi = lambda + 4 * Math.sqrt(theoreticalVariance);
  const bins = makeBins(0, hi, { spacing: 1, origin: 0 });
  const law = poisson(lambda);
  // With Exp(1) bump heights the integrated intensity is Gamma(k, scale lambda / k),
  // so the total count is exactly negative binomial with r = k and p = k / (k + lambda).
  const mixture = negativeBinomial(k, k / (k + lambda));
  const binMass = (pmf: (x: number) => number) =>
    Array.from({ length: bins.count }, (_, b) => {
      let mass = 0;
      const start = Math.ceil(bins.start + b * bins.width);
      for (let x = start; x < bins.start + (b + 1) * bins.width; x += 1) mass += pmf(x);
      return mass / bins.width;
    });
  const outline = binMass(law.pmf);
  const mixtureMass = binMass(mixture.pmf);
  const mixtureCurve = (x: number) =>
    mixtureMass[Math.min(bins.count - 1, Math.max(0, Math.floor((x - bins.start) / bins.width)))] ??
    0;
  const shade = (x: number, y: number) => {
    if (!current) return 0;
    let total = 0;
    current.centers.forEach((c, i) => {
      const dx = Math.min(Math.abs(x - c.x), 1 - Math.abs(x - c.x));
      const dy = Math.min(Math.abs(y - c.y), 1 - Math.abs(y - c.y));
      total += (current.weights[i] ?? 0) * Math.exp(-(dx * dx + dy * dy) / (2 * BUMP_SD * BUMP_SD));
    });
    return total / 2;
  };

  const description =
    `Realización ${shown} de ${realizations}: ${current?.points.length ?? 0} puntos. Sobre las realizaciones, el total tiene media ${formatNumber(mean(totals), 1)} ` +
    `y varianza ${formatNumber(totals.length > 1 ? variance(totals) : 0, 1)}; una Poisson con la misma media tendría varianza ${lambda}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Realizaciones', value: `${shown} de ${realizations}` },
        {
          label: 'Puntos en esta realización',
          value: String(current?.points.length ?? 0),
          color: DATA_COLORS.primary,
        },
        { label: 'Media observada del total', value: formatNumber(mean(totals), 1) },
        {
          label: 'Varianza observada del total',
          value: totals.length > 1 ? formatNumber(variance(totals), 1) : 'sin datos',
          color: DATA_COLORS.secondary,
        },
        { label: 'Varianza teórica λ + λ²/k', value: formatNumber(theoreticalVariance, 1) },
        { label: 'Varianza si fuera Poisson', value: String(lambda) },
        {
          label: 'Ley exacta del total',
          value: `BinNeg(${k}, ${formatNumber(k / (k + lambda), 3)})`,
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        { label: 'Intensidad aleatoria de la realización', color: DATA_COLORS.secondary },
        { label: 'Puntos', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Poisson con la misma media', color: DATA_COLORS.primary, shape: 'dashed' },
        {
          label: 'Binomial negativa exacta',
          color: DATA_COLORS.tertiary,
          shape: 'line',
        },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\operatorname{Var}(N) = \\mathbb{E}[\\Lambda] + \\operatorname{Var}(\\Lambda) = ${lambda} + \\tfrac{${lambda}^2}{${k}} = ${formatNumber(theoreticalVariance, 1)} \\ > \\ ${lambda}`}
      />
      <div className={styles.pair}>
        <PointField
          points={current?.points ?? []}
          shade={shade}
          label={`Realización ${shown} del proceso de Cox`}
        />
        <div>
          <p className={styles.panelTitle}>Total de puntos por realización</p>
          <DensityHistogram
            start={bins.start}
            width={bins.width}
            densities={binValues(totals, bins)}
            outline={outline}
            curves={[{ f: mixtureCurve, color: DATA_COLORS.tertiary }]}
            domain={[0, hi]}
            label="Histograma del total de puntos por realización con la binomial negativa exacta y la Poisson de la misma media"
            axisLabel="puntos por realización"
            aspect={0.8}
          />
        </div>
      </div>
    </VizFrame>
  );
}
