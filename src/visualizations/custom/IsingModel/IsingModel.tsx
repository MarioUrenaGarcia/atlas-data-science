import { useCallback, useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  energyPerSpin,
  ISING_CRITICAL_TEMPERATURE,
  isingLattice,
  isingSweep,
  magnetization,
  onsagerMagnetization,
  type IsingDynamics,
} from '../../../lib/stochastic/ising.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import type { VisualizationProps } from '../../types.ts';
import { GridCanvas } from '../../shared/GridCanvas.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import type { IsingConfig } from './schema.ts';
import styles from './IsingModel.module.css';

const SWEEPS_PER_SECOND = 8;
/** Number of recent sweeps kept in the magnetization and energy plot. */
const HISTORY = 400;

interface IsingState {
  spins: Int8Array;
  sweeps: number;
  magnetizations: number[];
  energies: number[];
}

/**
 * Two-dimensional Ising model on a periodic square lattice, a Markov random
 * field in which each spin interacts only with its four neighbors. Single-site
 * Metropolis or Gibbs updates leave the Boltzmann distribution invariant;
 * below the critical temperature 2 / log(1 + sqrt 2) = 2.269 large domains of
 * equal spins form and the magnetization approaches Onsager's value, while
 * above it the spins stay disordered.
 */
export default function IsingModel({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as IsingConfig;
  const size = config.tamano ?? 64;
  const total = config.barridos ?? 600;
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'temperatura',
        label: 'Temperatura',
        symbol: 'T',
        min: 0.5,
        max: 5,
        step: 0.01,
        digits: 2,
        default: config.temperatura ?? 2.27,
      },
      {
        type: 'number',
        key: 'campo',
        label: 'Campo externo',
        symbol: 'h',
        min: -1,
        max: 1,
        step: 0.05,
        digits: 2,
        default: config.campo ?? 0,
      },
      {
        type: 'select',
        key: 'dinamica',
        label: 'Dinámica',
        options: [
          { value: 'metropolis', label: 'Metropolis' },
          { value: 'gibbs', label: 'Gibbs (baño térmico)' },
        ],
        default: config.dinamica ?? 'metropolis',
      },
    ],
    [config.temperatura, config.campo, config.dinamica],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const temperature = Number(values.temperatura);
  const field = Number(values.campo);
  const dynamics = values.dinamica as IsingDynamics;
  const beta = 1 / temperature;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  const runKey = `${size}|${config.inicial}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [state, update] = useResettableState<IsingState>(`${runKey}|${seed.seed}`, () => {
    const spins = isingLattice(size, config.inicial ?? 'aleatorio', random());
    return {
      spins,
      sweeps: 0,
      magnetizations: [magnetization(spins)],
      energies: [energyPerSpin(spins, size)],
    };
  });
  const stepMany = useCallback(
    (count: number) => {
      const generator = random();
      update((previous) => {
        const spins = Int8Array.from(previous.spins);
        const magnetizations = [...previous.magnetizations];
        const energies = [...previous.energies];
        const n = Math.min(count, total - previous.sweeps);
        for (let s = 0; s < n; s += 1) {
          isingSweep(spins, size, beta, dynamics, generator, field);
          magnetizations.push(magnetization(spins));
          energies.push(energyPerSpin(spins, size));
        }
        return {
          spins,
          sweeps: previous.sweeps + n,
          magnetizations: magnetizations.slice(-HISTORY),
          energies: energies.slice(-HISTORY),
        };
      });
    },
    [random, update, size, beta, dynamics, field, total],
  );
  const playback = usePlayback({
    step: () => stepMany(1),
    stepMany,
    reset: () => setRun((value) => value + 1),
    rate: SWEEPS_PER_SECOND,
    done: state.sweeps >= total,
  });
  const m = state.magnetizations[state.magnetizations.length - 1] ?? 0;
  const energy = state.energies[state.energies.length - 1] ?? 0;
  const offset = state.sweeps + 1 - state.magnetizations.length;
  const onsager = onsagerMagnetization(temperature);
  const phase = temperature < ISING_CRITICAL_TEMPERATURE ? 'ordenada' : 'desordenada';

  const description =
    `Retícula de ${size} por ${size} a temperatura ${formatNumber(temperature, 2)} (fase ${phase}; crítica ${formatNumber(ISING_CRITICAL_TEMPERATURE, 3)}). ` +
    `Tras ${state.sweeps} barridos la magnetización es ${formatNumber(m, 3)} y la energía por espín ${formatNumber(energy, 3)}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Barridos', value: `${state.sweeps} de ${total}` },
        { label: 'Magnetización m', value: formatNumber(m, 3), color: DATA_COLORS.primary },
        {
          label: 'Energía por espín',
          value: formatNumber(energy, 3),
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Temperatura crítica 2/log(1 + √2)',
          value: formatNumber(ISING_CRITICAL_TEMPERATURE, 3),
        },
        { label: '|m| de equilibrio (Onsager, h = 0)', value: formatNumber(onsager, 3) },
      ]}
      legend={[
        { label: 'Espín -1', color: DATA_COLORS.primary },
        { label: 'Espín +1', color: DATA_COLORS.highlight },
        { label: 'Magnetización', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Energía por espín', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`P(\\boldsymbol{\\sigma}) \\propto \\exp\\Big(\\tfrac{1}{${formatNumber(temperature, 2)}}\\big(\\textstyle\\sum_{\\langle i,j\\rangle} \\sigma_i\\sigma_j + ${formatNumber(field, 2)}\\sum_i \\sigma_i\\big)\\Big), \\qquad m = ${formatNumber(m, 3)}`}
      />
      <div className={styles.pair}>
        <GridCanvas
          values={state.spins}
          size={size}
          domain={[-1, 1]}
          lowColor={DATA_COLORS.primary}
          highColor={DATA_COLORS.highlight}
          label={description}
        />
        <div>
          <p className={styles.panelTitle}>Magnetización y energía por barrido</p>
          <SeriesChart
            series={[
              {
                points: state.magnetizations.map((y, i) => ({ x: offset + i, y })),
                color: DATA_COLORS.primary,
                width: 2,
              },
              {
                points: state.energies.map((y, i) => ({ x: offset + i, y })),
                color: DATA_COLORS.secondary,
                width: 2,
              },
            ]}
            xDomain={[offset, Math.max(offset + 20, state.sweeps)]}
            yDomain={[-2, 1]}
            label="Magnetización y energía por espín a lo largo de los barridos"
            xLabel="barrido"
            aspect={0.8}
            minHeight={220}
          >
            {({ x, y }) =>
              onsager > 0 ? (
                <g aria-hidden="true">
                  <line
                    x1={x(offset)}
                    x2={x(Math.max(offset + 20, state.sweeps))}
                    y1={y(onsager)}
                    y2={y(onsager)}
                    stroke={DATA_COLORS.primary}
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={x(offset)}
                    x2={x(Math.max(offset + 20, state.sweeps))}
                    y1={y(-onsager)}
                    y2={y(-onsager)}
                    stroke={DATA_COLORS.primary}
                    strokeDasharray="4 4"
                  />
                </g>
              ) : null
            }
          </SeriesChart>
        </div>
      </div>
    </VizFrame>
  );
}
