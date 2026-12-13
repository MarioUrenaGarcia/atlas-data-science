import { useMemo, useState } from 'react';
import { communicationClasses, reachability } from '../../../lib/stochastic/markovStructure.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { ChainDiagram } from './ChainDiagram.tsx';
import { chainSelect, chosenChain, layoutOf } from './chainChoice.ts';
import { ClassList } from './ClassList.tsx';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const STAGES_PER_SECOND = 0.6;

const setTex = (names: string[]) => `\\{${names.map((n) => `\\text{${n}}`).join(',\\ ')}\\}`;

interface ClassesViewProps {
  config: ModeConfig<'clases'>;
  title: string;
}

/**
 * Communication classes found one at a time: from a representative state
 * the reachable states are marked, then the ones that can come back, and
 * their intersection is the class. Closed classes keep the chain forever;
 * open ones are eventually left.
 */
export function ClassesView({ config, title }: ClassesViewProps) {
  const states = config.estados;
  const definitions = useMemo(() => chainSelect(config), [config]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const reach = useMemo(() => reachability(transition), [transition]);
  const { classes, classOf, closed } = useMemo(
    () => communicationClasses(transition),
    [transition],
  );
  // Two stages per class (reach forward, then the states that come back), and a final summary.
  const totalStages = classes.length * 2 + 1;

  const [run, setRun] = useState(0);
  const [stage, update] = useResettableState<number>(
    `${JSON.stringify(transition)}|${run}`,
    () => 0,
  );
  const playback = usePlayback({
    step: () => update((value) => Math.min(totalStages, value + 1)),
    stepMany: (count) => update((value) => Math.min(totalStages, value + count)),
    reset: () => setRun((value) => value + 1),
    rate: STAGES_PER_SECOND,
    done: stage >= totalStages,
  });

  const classIndex = Math.min(classes.length - 1, Math.floor(stage / 2));
  const finished = stage >= totalStages - 1;
  const forward = stage % 2 === 0 && !finished;
  const discovered = finished ? classes.length : Math.floor(stage / 2) + (forward ? 0 : 1);
  const representative = classes[classIndex]?.[0] ?? 0;
  const repName = states[representative] ?? '';
  const reachFrom = states.flatMap((_, j) => (reach[representative]?.[j] ? [j] : []));
  const reachTo = states.flatMap((_, j) => (reach[j]?.[representative] ? [j] : []));
  const names = (indices: number[]) => indices.map((i) => states[i] ?? '');
  const classNote = (k: number) => (closed[k] ? 'cerrada, recurrente' : 'abierta, transitoria');

  let header: string;
  if (finished) {
    header =
      classes.length === 1
        ? `\\text{Una sola clase } ${setTex(names(classes[0] ?? []))}: \\text{ la cadena es irreducible}`
        : `${classes.length} \\text{ clases: } ${classes.map((c) => setTex(names(c))).join(',\\ ')}`;
  } else if (forward) {
    header = `\\text{Desde ${repName} se alcanza } ${setTex(names(reachFrom))}`;
  } else {
    header = `C(\\text{${repName}}) = \\{j : \\text{${repName}} \\to j,\\ j \\to \\text{${repName}}\\} = ${setTex(names(classes[classIndex] ?? []))}\\ (\\text{${closed[classIndex] ? 'cerrada' : 'abierta'}})`;
  }

  const highlighted = new Set(finished ? [] : forward ? reachFrom : reachTo);
  const nodeColor = (i: number) => {
    const k = classOf[i] ?? 0;
    return k < discovered ? seriesColor(k) : DATA_COLORS.muted;
  };
  const description = finished
    ? `La cadena tiene ${classes.length} clases de comunicación: ${classes
        .map((c, k) => `{${names(c).join(', ')}} ${classNote(k)}`)
        .join('; ')}.`
    : forward
      ? `Desde ${repName} se alcanzan ${names(reachFrom).join(', ')}.`
      : `Llegan de regreso a ${repName}: ${names(reachTo).join(', ')}. La clase de ${repName} es {${names(classes[classIndex] ?? []).join(', ')}}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={definitions.length > 0 ? { ...parameters, values } : undefined}
      readouts={[
        { label: 'Clases encontradas', value: `${discovered} de ${classes.length}` },
        { label: 'Clases cerradas', value: String(closed.filter(Boolean).length) },
        { label: 'Irreducible', value: classes.length === 1 ? 'sí' : 'no' },
      ]}
      legend={[
        {
          label: forward
            ? 'Alcanzables desde el representante'
            : 'Pueden regresar al representante',
          color: DATA_COLORS.text,
          shape: 'circle',
        },
        {
          label: 'Transición entre clases distintas',
          color: DATA_COLORS.negative,
          shape: 'dashed',
        },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChainDiagram
        states={states}
        transition={transition}
        layout={layoutOf(config)}
        label={description}
        nodeColor={nodeColor}
        nodeFilled={(i) => highlighted.has(i) || ((classOf[i] ?? 0) < discovered && finished)}
        doubleRing={(i) => i === representative && !finished}
        edgeStyle={(i, j) => {
          const a = classOf[i] ?? 0;
          const b = classOf[j] ?? 0;
          if (a !== b) return { color: DATA_COLORS.negative, dashed: true, opacity: 0.8 };
          return a < discovered ? { color: seriesColor(a), opacity: 0.7 } : {};
        }}
      />
      <ClassList
        label="Clases de comunicación encontradas"
        entries={classes.slice(0, discovered).map((members, k) => ({
          members: names(members),
          color: seriesColor(k),
          note: classNote(k),
        }))}
      />
      {discovered === 0 && (
        <p className={styles.caption}>Las clases aparecen conforme se encuentran.</p>
      )}
    </VizFrame>
  );
}
