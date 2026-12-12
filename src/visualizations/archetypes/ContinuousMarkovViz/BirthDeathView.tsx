import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { birthDeathStationary } from '../../../lib/stochastic/ctmc.ts';
import type { ModeConfig } from './schema.ts';
import { TrajectoryView } from './TrajectoryView.tsx';

interface BirthDeathViewProps {
  config: ModeConfig<'nacimiento-muerte'>;
  title: string;
  seed: number;
}

/**
 * A birth-death process moves only to neighboring states: up at rate
 * lambda_n and down at rate mu_n. It is drawn on a line, and its stationary
 * law follows from balancing the flow across each edge,
 * pi_n lambda_n = pi_{n+1} mu_{n+1}, which the header evaluates at the
 * current state.
 */
export function BirthDeathView({ config, title, seed }: BirthDeathViewProps) {
  const states = config.estados;
  const size = states.length;
  const tasas = useMemo(
    () =>
      Array.from({ length: size }, (_, i) =>
        Array.from({ length: size }, (_, j) => {
          if (j === i + 1) return config.nacimientos[i] ?? 0;
          if (j === i - 1) return config.muertes[i] ?? 0;
          return 0;
        }),
      ),
    [size, config.nacimientos, config.muertes],
  );
  const stationary = useMemo(
    () => birthDeathStationary(config.nacimientos, config.muertes),
    [config.nacimientos, config.muertes],
  );
  const header = (state: number) => {
    const n = Math.min(state, size - 2);
    const lambda = config.nacimientos[n] ?? 0;
    const mu = config.muertes[n + 1] ?? 0;
    return `\\pi_{${n}}\\lambda_{${n}} = ${formatNumber(stationary[n] ?? 0, 3)} \\cdot ${formatNumber(lambda, 2)} = ${formatNumber((stationary[n] ?? 0) * lambda, 3)} = ${formatNumber(stationary[n + 1] ?? 0, 3)} \\cdot ${formatNumber(mu, 2)} = \\pi_{${n + 1}}\\mu_{${n + 1}}`;
  };
  return (
    <TrajectoryView
      config={{
        estados: states,
        tasas,
        inicial: config.inicial,
        horizonte: config.horizonte,
        semilla: config.semilla,
      }}
      title={title}
      seed={seed}
      layout="line"
      header={header}
    />
  );
}
