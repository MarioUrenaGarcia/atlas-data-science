import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { stationaryDistribution } from '../../../lib/stochastic/markov.ts';
import {
  matrixPower,
  secondEigenvalueModulus,
  worstCaseDistances,
} from '../../../lib/stochastic/markovMixing.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { useReveal } from '../../shared/useReveal.ts';
import { chainSelect, chosenChain } from './chainChoice.ts';
import styles from './MarkovAnalysis.module.css';
import { RowBars } from './RowBars.tsx';
import type { ModeConfig } from './schema.ts';

const STEPS_PER_SECOND = 1.5;
const DEFAULT_STEPS = 30;
/** Distances below this are drawn at this height on the logarithmic axis. */
const FLOOR = 1e-6;

interface ConvergenceViewProps {
  config: ModeConfig<'convergencia'>;
  title: string;
  seed: number;
}

/**
 * Every row of P^n is the law of X_n started from one state. For an
 * irreducible aperiodic chain all rows approach pi; the worst row's total
 * variation distance d(n) is drawn on a logarithmic axis next to the
 * geometric rate |lambda_2|^n given by the second largest eigenvalue modulus.
 * A periodic alternative shows rows that never settle.
 */
export function ConvergenceView({ config, title, seed: initialSeed }: ConvergenceViewProps) {
  const states = config.estados;
  const definitions = useMemo(() => chainSelect(config), [config]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const steps = config.pasos ?? DEFAULT_STEPS;
  const stationary = useMemo(() => stationaryDistribution(transition), [transition]);
  const distances = useMemo(
    () => worstCaseDistances(transition, stationary, steps),
    [transition, stationary, steps],
  );
  const lambda = useMemo(
    () => secondEigenvalueModulus(transition, stationary),
    [transition, stationary],
  );
  const seed = useSeed(initialSeed);
  const { shown: n, playback } = useReveal(steps, STEPS_PER_SECOND, `${values.cadena}|${steps}`, 0);
  const power = useMemo(() => matrixPower(transition, n), [transition, n]);
  const d = distances[n] ?? 0;
  const start = Math.max(FLOOR, distances[1] ?? 1) / Math.max(FLOOR, lambda);
  const series = [
    {
      points: distances.slice(0, n + 1).map((value, k) => ({ x: k, y: Math.max(FLOOR, value) })),
      color: DATA_COLORS.primary,
      width: 2.5,
    },
    ...(lambda > 0
      ? [
          {
            points: Array.from({ length: steps }, (_, k) => ({
              x: k + 1,
              y: Math.max(FLOOR, start * lambda ** (k + 1)),
            })),
            color: DATA_COLORS.secondary,
            dashed: true,
            width: 1.5,
          },
        ]
      : []),
  ];

  const description =
    `Después de ${n} pasos, la mayor distancia de variación total entre un renglón de Pⁿ y π es ${formatNumber(d, 4)}. ` +
    `El segundo valor propio tiene módulo ${formatNumber(lambda, 3)}, que fija la velocidad geométrica de convergencia.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={definitions.length > 0 ? { ...parameters, values } : undefined}
      readouts={[
        { label: 'Paso n', value: `${n} de ${steps}` },
        {
          label: 'd(n) = máxᵢ TV(renglón i de Pⁿ, π)',
          value: formatNumber(d, 5),
          color: DATA_COLORS.primary,
        },
        { label: '|λ₂|', value: formatNumber(lambda, 4), color: DATA_COLORS.secondary },
        { label: '|λ₂|ⁿ', value: formatNumber(lambda ** n, 5) },
        { label: 'π', value: stationary.map((v) => formatNumber(v, 3)).join(', ') },
      ]}
      legend={[
        {
          label: 'Distancia d(n) del peor estado inicial',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Tasa geométrica |λ₂|ⁿ', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`d(${n}) = \\max_i \\big\\|\\mathbf{P}^{${n}}(i, \\cdot) - \\boldsymbol{\\pi}\\big\\|_{TV} = ${formatNumber(d, 4)}, \\qquad |\\lambda_2|^{${n}} = ${formatNumber(lambda ** n, 4)}`}
      />
      <p className={styles.panelTitle}>
        Renglones de Pⁿ contra π: cada barra es la ley de Xₙ desde un estado
      </p>
      <RowBars
        rowLabels={states.map((s) => `desde ${s}`)}
        rows={power}
        reference={stationary}
        label={`Renglones de la matriz de transición elevada a ${n}, con la distribución estacionaria al final`}
      />
      <p className={styles.panelTitle}>
        Distancia a la distribución estacionaria, escala logarítmica
      </p>
      <SeriesChart
        series={series}
        xDomain={[0, steps]}
        yDomain={[FLOOR, 1]}
        logY
        label="Distancia de variación total contra el número de pasos"
        xLabel="n"
        yLabel="d(n)"
        aspect={0.42}
        minHeight={200}
      />
    </VizFrame>
  );
}
