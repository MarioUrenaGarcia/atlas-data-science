import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  simulateToyProcess,
  TOY_PROCESS_GRID,
  toyTimes,
  type ToyProcessId,
} from '../../../lib/stochastic/examples.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ProcessCanvas } from '../../shared/ProcessCanvas.tsx';
import { TOY_LABELS, TOY_SETS, timeSymbol } from './labels.ts';
import styles from './ProcessFoundations.module.css';
import { useReveal } from '../../shared/useReveal.ts';

/** The time axis is revealed in this many stages, the same for every panel. */
const STAGES = 120;
const STAGES_PER_SECOND = 15;
const HIGHLIGHTS = ['var(--data-1)', 'var(--data-3)', 'var(--data-4)', 'var(--data-2)'] as const;

interface GalleryViewProps {
  title: string;
  processes: readonly ToyProcessId[];
  count: number;
  seed: number;
}

/**
 * The four classes of processes by index set and state space, side by side
 * and revealed at the same pace: discrete time shows isolated instants
 * (dots), continuous time a value at every instant; discrete states jump
 * between separated levels, continuous states move through a continuum.
 */
export function GalleryView({ title, processes, count, seed: initialSeed }: GalleryViewProps) {
  const seed = useSeed(initialSeed);
  const panels = useMemo(() => {
    const random = new Random(seed.seed);
    return processes.map((id) => ({
      id,
      times: toyTimes(id),
      paths: Array.from({ length: count }, () => simulateToyProcess(id, random)),
    }));
  }, [processes, count, seed.seed]);
  const { shown, playback } = useReveal(STAGES, STAGES_PER_SECOND, `${seed.seed}|${count}`, 1);
  const fraction = shown / STAGES;

  const description = panels
    .map(({ id, times }) => {
      const grid = TOY_PROCESS_GRID[id];
      const sets = TOY_SETS[id];
      return `${TOY_LABELS[id]}: tiempo ${sets.index}; estados ${sets.state}; revelado hasta ${timeSymbol(grid.discreteTime)} = ${formatNumber((times.at(-1) ?? 0) * fraction, 1)}.`;
    })
    .join(' ');

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      readouts={panels.flatMap(({ id }) => [
        { label: `${TOY_LABELS[id]}: conjunto índice`, value: TOY_SETS[id].index },
        { label: `${TOY_LABELS[id]}: espacio de estados`, value: TOY_SETS[id].state },
      ])}
      legend={[
        { label: 'Trayectorias simuladas', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Puntos: tiempo discreto', color: DATA_COLORS.primary, shape: 'circle' },
      ]}
      description={description}
    >
      <div className={styles.grid}>
        {panels.map(({ id, times, paths }) => {
          const grid = TOY_PROCESS_GRID[id];
          const revealed = Math.max(1, Math.ceil(fraction * (grid.points - 1)) + 1);
          let lo = 0;
          let hi = 1;
          for (const path of paths)
            for (const v of path) {
              lo = Math.min(lo, v);
              hi = Math.max(hi, v);
            }
          const yDomain: [number, number] =
            id === 'markov' ? [-0.3, 2.3] : [Math.floor(lo - 0.5), Math.ceil(hi + 0.5)];
          return (
            <div key={id}>
              <p className={styles.panelTitle}>{TOY_LABELS[id]}</p>
              <FormulaLine tex={TOY_SETS[id].tex} />
              <ProcessCanvas
                times={times}
                paths={paths}
                revealed={revealed}
                yDomain={yDomain}
                label={`${TOY_LABELS[id]}, tiempo ${TOY_SETS[id].index}, estados ${TOY_SETS[id].state}`}
                xLabel={timeSymbol(grid.discreteTime)}
                pathStyle={grid.discreteTime ? 'dots' : grid.discreteState ? 'step' : 'line'}
                highlightColors={HIGHLIGHTS.slice(0, Math.min(count, HIGHLIGHTS.length))}
                yTicks={id === 'markov' ? 3 : 4}
                aspect={0.62}
                minHeight={200}
                maxHeight={300}
              />
              <p className={styles.tag}>
                Tiempo {grid.discreteTime ? 'discreto' : 'continuo'}, estados{' '}
                {grid.discreteState ? 'discretos' : 'continuos'}
                {id === 'markov' ? ' (0 soleado, 1 nublado, 2 lluvioso)' : ''}
              </p>
            </div>
          );
        })}
      </div>
    </VizFrame>
  );
}
