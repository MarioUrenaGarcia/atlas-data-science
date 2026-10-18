import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { linearRegression, mean } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ScatterFrame } from '../../shared/ScatterCharts.tsx';

const POPULATION = 1500;
const SAMPLE = 200;
const POINTS_PER_SECOND = 40;

interface Person {
  age: number;
  spend: number;
}

/**
 * A city's adults (age and monthly spending) and a sample collected through
 * an app whose users spend more. The more the chance of entering the sample
 * depends on spending, the more the sample mean and the fitted relation
 * differ from those of the population.
 */
export function SamplingBiasView({
  title,
  strength,
  seed: seed0,
}: {
  title: string;
  strength: number;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'number',
      key: 'fuerza',
      label: 'Dependencia de la selección respecto al gasto',
      min: 0,
      max: 4,
      step: 0.1,
      default: strength,
      symbol: 'γ',
      digits: 1,
    },
  ];
  const parameters = useParameters(definitions);
  const gamma = Number(parameters.values.fuerza);
  const seed = useSeed(seed0);
  const { population, sample } = useMemo(() => {
    const random = new Random(seed.seed);
    const people: Person[] = Array.from({ length: POPULATION }, () => {
      const age = random.uniform(18, 70);
      return { age, spend: 4 + 0.08 * age + random.normal(0, 2) };
    });
    const meanSpend = mean(people.map((p) => p.spend));
    // Weighted sampling without replacement (Efraimidis and Spirakis): keep the
    // largest keys log(u) / w, where the weight grows exponentially with spending.
    const keyed = people.map((p) => ({
      p,
      key:
        Math.log(random.next() || Number.MIN_VALUE) / Math.exp(gamma * ((p.spend - meanSpend) / 2)),
    }));
    keyed.sort((u, v) => v.key - u.key);
    const chosen = random.shuffle(keyed.slice(0, SAMPLE).map((k) => k.p));
    return { population: people, sample: chosen };
  }, [gamma, seed.seed]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${gamma}|${run}`, () =>
    reducedMotion ? SAMPLE : 10,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(SAMPLE, v + 1)),
    stepMany: (count) => update((v) => Math.min(SAMPLE, v + count)),
    reset: () => setRun((v) => v + 1),
    rate: POINTS_PER_SECOND,
    done: shown >= SAMPLE,
  });
  const visible = sample.slice(0, shown);
  const popFit = linearRegression(
    population.map((p) => p.age),
    population.map((p) => p.spend),
  );
  const sampFit = linearRegression(
    visible.map((p) => p.age),
    visible.map((p) => p.spend),
  );
  const popMean = mean(population.map((p) => p.spend));
  const sampMean = mean(visible.map((p) => p.spend));
  const g = (v: number) => formatNumber(v, 3);
  const header = `P(\\text{entrar} \\mid y) \\propto e^{\\gamma (y - \\bar{y})/2},\\ \\gamma = ${formatNumber(gamma, 1)}:\\quad \\bar{y}_{\\text{muestra}} - \\bar{y}_{\\text{población}} = ${g(sampMean - popMean)}`;
  const description =
    `Población de ${POPULATION} adultos y muestra de ${shown} reunida por una aplicación. Gasto medio ${g(popMean)} en la población y ${g(sampMean)} en la muestra; ` +
    `pendiente del gasto con la edad ${g(popFit.slope)} en la población y ${g(sampFit.slope)} en la muestra.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Gasto medio de la población', value: g(popMean) },
        { label: 'Gasto medio de la muestra', value: g(sampMean), color: DATA_COLORS.highlight },
        { label: 'Pendiente en la población', value: g(popFit.slope) },
        { label: 'Pendiente en la muestra', value: g(sampFit.slope), color: DATA_COLORS.highlight },
      ]}
      legend={[
        { label: 'Población', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Muestra', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Recta de la población', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Recta de la muestra', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ScatterFrame
        xDomain={[16, 72]}
        yDomain={[0, 16]}
        xLabel="Edad (años)"
        yLabel="Gasto mensual (miles de pesos)"
        label={description}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {population.map((p, i) => (
              <circle
                key={`p${i}`}
                cx={x(p.age)}
                cy={y(p.spend)}
                r={1.8}
                fill={DATA_COLORS.neutral}
                fillOpacity={0.25}
              />
            ))}
            {visible.map((p, i) => (
              <circle
                key={`s${i}`}
                cx={x(p.age)}
                cy={y(p.spend)}
                r={3.5}
                fill={DATA_COLORS.primary}
                fillOpacity={0.8}
              />
            ))}
            <line
              x1={x(16)}
              y1={y(popFit.intercept + popFit.slope * 16)}
              x2={x(72)}
              y2={y(popFit.intercept + popFit.slope * 72)}
              stroke={DATA_COLORS.muted}
              strokeWidth={2}
              strokeDasharray="6 4"
            />
            <line
              x1={x(16)}
              y1={y(sampFit.intercept + sampFit.slope * 16)}
              x2={x(72)}
              y2={y(sampFit.intercept + sampFit.slope * 72)}
              stroke={DATA_COLORS.highlight}
              strokeWidth={2.5}
            />
          </g>
        )}
      </ScatterFrame>
    </VizFrame>
  );
}
