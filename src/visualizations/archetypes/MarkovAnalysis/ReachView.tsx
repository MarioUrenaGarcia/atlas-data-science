import { useMemo, useState } from 'react';
import {
  communicationClasses,
  shortestPathLengths,
} from '../../../lib/stochastic/markovStructure.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { MatrixDisplay } from '../../core/MatrixDisplay.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ChainDiagram } from './ChainDiagram.tsx';
import { chainSelect, chosenChain, layoutOf } from './chainChoice.ts';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const STAGES_PER_SECOND = 0.7;

interface ReachViewProps {
  config: ModeConfig<'alcance'>;
  title: string;
}

/**
 * Reachability matrix filled by path length: after stage k, entry (i, j)
 * shows the fewest steps needed to go from i to j when that is at most k.
 * The chain is irreducible exactly when every entry ends up filled.
 */
export function ReachView({ config, title }: ReachViewProps) {
  const states = config.estados;
  const size = states.length;
  const definitions = useMemo(() => chainSelect(config), [config]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  // Distance 0 from each state to itself, otherwise the shortest path length.
  const lengths = useMemo(
    () => shortestPathLengths(transition).map((row, i) => row.map((d, j) => (i === j ? 0 : d))),
    [transition],
  );
  const { classes, classOf } = useMemo(() => communicationClasses(transition), [transition]);
  const maxStage = size;

  const [run, setRun] = useState(0);
  const [k, update] = useResettableState<number>(`${JSON.stringify(transition)}|${run}`, () => 0);
  const playback = usePlayback({
    step: () => update((value) => Math.min(maxStage, value + 1)),
    stepMany: (count) => update((value) => Math.min(maxStage, value + count)),
    reset: () => setRun((value) => value + 1),
    rate: STAGES_PER_SECOND,
    done: k >= maxStage,
  });

  const cells = size * size;
  const filled = lengths.flat().filter((d) => d <= k).length;
  const finished = k >= maxStage;
  const irreducible = classes.length === 1;
  const missing: [number, number][] = [];
  lengths.forEach((row, i) =>
    row.forEach((d, j) => (Number.isFinite(d) ? null : missing.push([i, j]))),
  );
  const firstMissing = missing[0];
  const shown = lengths.map((row) => row.map((d) => (d <= k ? d : Number.NaN)));
  const newEdges = new Set<string>();
  // Last transition of every shortest path that appears at this stage.
  if (k > 0) {
    lengths.forEach((row) =>
      row.forEach((d, j) => {
        if (d !== k) return;
        row.forEach((du, u) => {
          if (du === k - 1 && (transition[u]?.[j] ?? 0) > 0) newEdges.add(`${u}-${j}`);
        });
      }),
    );
  }

  let header: string;
  if (!finished) {
    header = `\\#\\{(i, j) : j \\text{ se alcanza desde } i \\text{ en a lo más } ${k} \\text{ paso${k === 1 ? '' : 's'}}\\} = ${filled} \\text{ de } ${cells}`;
  } else if (irreducible) {
    header = `\\text{Todas las parejas se comunican: la cadena es irreducible}`;
  } else {
    const [a, b] = firstMissing ?? [0, 0];
    header = `\\text{${states[a]}} \\not\\to \\text{${states[b]}}: \\text{ la cadena no es irreducible (${classes.length} clases)}`;
  }

  const description =
    `Etapa ${k}: ${filled} de ${cells} parejas de estados se conectan con caminos de a lo más ${k} pasos. ` +
    (finished
      ? irreducible
        ? 'Todas las parejas se conectan, así que la cadena es irreducible.'
        : `Quedan ${missing.length} parejas sin camino, así que la cadena no es irreducible.`
      : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={definitions.length > 0 ? { ...parameters, values } : undefined}
      readouts={[
        { label: 'Longitud máxima de camino k', value: String(k) },
        { label: 'Parejas conectadas', value: `${filled} de ${cells}` },
        { label: 'Irreducible', value: finished ? (irreducible ? 'sí' : 'no') : 'por decidir' },
      ]}
      legend={[
        { label: 'Conectada en exactamente k pasos', color: DATA_COLORS.highlight },
        { label: 'Último paso de los caminos nuevos', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Menor número de pasos para ir de cada estado a cada estado',
        columns: ['Desde', ...states],
        rows: lengths.map((row, i) => [
          states[i] ?? '',
          ...row.map((d) => (Number.isFinite(d) ? String(d) : 'sin camino')),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChainDiagram
          states={states}
          transition={transition}
          layout={layoutOf(config)}
          label={description}
          nodeColor={(i) => (finished ? seriesColor(classOf[i] ?? 0) : DATA_COLORS.text)}
          nodeFilled={() => finished}
          edgeStyle={(i, j) =>
            !finished && newEdges.has(`${i}-${j}`)
              ? { color: DATA_COLORS.primary, opacity: 0.85 }
              : {}
          }
          aspect={0.75}
          minHeight={220}
        />
        <div className={styles.matrixBlock}>
          <p className={styles.panelTitle}>Pasos mínimos de i (renglón) a j (columna)</p>
          <MatrixDisplay
            matrix={shown}
            label="Matriz de alcance con el menor número de pasos"
            format={(value) => (Number.isNaN(value) ? '·' : String(value))}
            rowLabels={states}
            cellState={(i, j) => {
              const d = lengths[i]?.[j] ?? Infinity;
              if (d === k && k > 0) return 'changed';
              if (d <= k) return 'filled';
              return finished ? 'zero' : 'muted';
            }}
          />
        </div>
      </div>
    </VizFrame>
  );
}
