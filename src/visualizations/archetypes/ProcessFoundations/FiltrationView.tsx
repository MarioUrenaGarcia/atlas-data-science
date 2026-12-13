import { useMemo } from 'react';
import {
  atomAt,
  atomStatuses,
  isKnownAt,
  outcomeLabel,
  timeKnown,
  walkFromOutcome,
  type AtomStatus,
} from '../../../lib/stochastic/foundations.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useResponsiveSize } from '../../core/useResponsiveSize.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ProcessFoundations.module.css';
import { FILTRATION_EVENT_IDS, type FiltrationEventId } from './schema.ts';
import { useReveal } from '../../shared/useReveal.ts';

const FLIPS = 4;
const OUTCOMES = 2 ** FLIPS;
const STAGES_PER_SECOND = 0.6;
const ROW = 19;
const TREE_HEIGHT = 250;

const EVENTS: Record<
  FiltrationEventId,
  { label: string; tex: string; test: (path: Int32Array) => boolean }
> = {
  'primer-sol': { label: 'El primer volado es sol', tex: 'S_1 = 1', test: (p) => p[1] === 1 },
  'regreso-al-cero': {
    label: 'La caminata vale 0 en n = 2',
    tex: 'S_2 = 0',
    test: (p) => p[2] === 0,
  },
  'tercer-sol': {
    label: 'El tercer volado es sol',
    tex: 'S_3 - S_2 = 1',
    test: (p) => (p[3] ?? 0) - (p[2] ?? 0) === 1,
  },
  'toca-el-dos': {
    label: 'La caminata llega a 2 en algún momento',
    tex: '\\max_{k \\le 4} S_k \\ge 2',
    test: (p) => Math.max(...p) >= 2,
  },
  'tres-soles': {
    label: 'Al menos tres soles en total',
    tex: 'S_4 \\ge 2',
    test: (p) => (p[4] ?? 0) >= 2,
  },
};

const STATUS_TEXT: Record<AtomStatus, string> = {
  dentro: 'A ocurre',
  fuera: 'A no ocurre',
  mezclado: 'todavía no se sabe',
};

const STATUS_FILL: Record<AtomStatus, string> = {
  dentro: 'var(--color-success-soft)',
  fuera: 'var(--color-surface-2)',
  mezclado: 'var(--color-warning-soft)',
};

function outcomeFromLabel(label: string): number {
  return [...label].reduce((code, letter) => code * 2 + (letter === 'S' ? 1 : 0), 0);
}

interface FiltrationViewProps {
  title: string;
  event: FiltrationEventId;
  outcome: string;
}

/**
 * The natural filtration of four coin flips. At time k the information is
 * the partition of the 16 outcomes into 2^k blocks that share their first k
 * flips; an event belongs to F_k when no block is split by it. The tree on
 * the left shows the walk of the true outcome revealed up to time k.
 */
export function FiltrationView({
  title,
  event: initialEvent,
  outcome: initialOutcome,
}: FiltrationViewProps) {
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'select',
          key: 'evento',
          label: 'Evento A',
          options: FILTRATION_EVENT_IDS.map((value) => ({ value, label: EVENTS[value].label })),
          default: initialEvent,
        },
        {
          type: 'select',
          key: 'resultado',
          label: 'Resultado verdadero ω',
          options: Array.from({ length: OUTCOMES }, (_, o) => {
            const label = outcomeLabel(o, FLIPS);
            return { value: label, label };
          }),
          default: initialOutcome,
        },
      ]),
    [initialEvent, initialOutcome],
  );
  const parameters = useParameters(definitions);
  const eventId = parameters.values.evento as FiltrationEventId;
  const truth = outcomeFromLabel(parameters.values.resultado);
  const { shown: k, playback } = useReveal(FLIPS, STAGES_PER_SECOND, `${eventId}|${truth}`, 0);

  const paths = useMemo(
    () => Array.from({ length: OUTCOMES }, (_, o) => walkFromOutcome(o, FLIPS)),
    [],
  );
  const membership = useMemo(
    () => paths.map((path) => EVENTS[eventId].test(path)),
    [paths, eventId],
  );
  const statuses = atomStatuses(membership, k, FLIPS);
  const known = isKnownAt(membership, k, FLIPS);
  const firstKnown = timeKnown(membership, FLIPS);
  const truthAtom = atomAt(truth, k, FLIPS);
  const truthStatus = statuses[truthAtom] ?? 'mezclado';
  const blocks = 2 ** k;
  const prefix = outcomeLabel(truth, FLIPS).slice(0, k);

  const [treeRef, treeSize] = useResponsiveSize<HTMLDivElement>();
  const treeWidth = Math.max(200, treeSize.width);
  const tx = (time: number) => 30 + ((treeWidth - 60) * time) / FLIPS;
  const ty = (level: number) => TREE_HEIGHT / 2 - (level * (TREE_HEIGHT - 40)) / (2 * FLIPS);
  const truthPath = paths[truth] ?? new Int32Array(FLIPS + 1);

  const tex = `k = ${k}:\\quad \\mathcal{F}_{${k}} \\text{ distingue } 2^{${k}} = ${blocks} \\text{ bloques};\\quad A = \\{${EVENTS[eventId].tex}\\} ${known ? '\\in' : '\\notin'} \\mathcal{F}_{${k}}`;
  const description =
    `Tiempo k = ${k}: se conocen los primeros ${k} volados (${prefix || 'ninguno'}). La información separa los 16 resultados en ${blocks} bloques. ` +
    `El evento "${EVENTS[eventId].label}" ${known ? 'ya pertenece' : 'todavía no pertenece'} a F_${k}; ` +
    `en el bloque del resultado verdadero, ${STATUS_TEXT[truthStatus]}.`;

  const listHeight = OUTCOMES * ROW + 8;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Tiempo k', value: String(k) },
        { label: 'Volados conocidos', value: prefix || 'ninguno' },
        { label: 'Bloques de la partición', value: String(blocks) },
        {
          label: `¿A pertenece a F${k}?`,
          value: known ? 'sí' : 'no',
          color: known ? DATA_COLORS.positive : DATA_COLORS.highlight,
        },
        { label: 'Primer k con A en Fₖ', value: String(firstKnown) },
        { label: 'En el bloque de ω', value: STATUS_TEXT[truthStatus] },
      ]}
      legend={[
        { label: 'Bloque contenido en A', color: 'var(--color-success)' },
        { label: 'Bloque fuera de A', color: 'var(--color-border-strong)' },
        { label: 'Bloque partido por A', color: 'var(--color-warning)' },
        { label: 'Camino del resultado verdadero', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={tex} />
      <div className={styles.pair}>
        <div ref={treeRef}>
          <p className={styles.panelTitle}>Caminata del resultado verdadero hasta k = {k}</p>
          <svg
            data-viz=""
            width={treeWidth}
            height={TREE_HEIGHT}
            role="img"
            aria-label={description}
          >
            {Array.from({ length: FLIPS }, (_, time) =>
              Array.from({ length: time + 1 }, (_, j) => {
                const level = -time + 2 * j;
                return [1, -1].map((step) => (
                  <line
                    key={`${time}-${level}-${step}`}
                    x1={tx(time)}
                    y1={ty(level)}
                    x2={tx(time + 1)}
                    y2={ty(level + step)}
                    stroke="var(--data-grid)"
                    strokeWidth={1.5}
                  />
                ));
              }),
            )}
            {Array.from({ length: FLIPS + 1 }, (_, time) => (
              <text
                key={`t${time}`}
                x={tx(time)}
                y={TREE_HEIGHT - 4}
                textAnchor="middle"
                fontSize={11}
                fill="var(--color-text-muted)"
              >
                {time}
              </text>
            ))}
            {Array.from({ length: k }, (_, i) => (
              <line
                key={`p${i}`}
                x1={tx(i)}
                y1={ty(truthPath[i] ?? 0)}
                x2={tx(i + 1)}
                y2={ty(truthPath[i + 1] ?? 0)}
                stroke={DATA_COLORS.primary}
                strokeWidth={3.5}
                strokeLinecap="round"
              />
            ))}
            <circle
              cx={tx(k)}
              cy={ty(truthPath[k] ?? 0)}
              r={6}
              fill={DATA_COLORS.highlight}
              stroke="var(--color-bg)"
              strokeWidth={1.5}
            />
          </svg>
          <p className={styles.tag}>Eje horizontal: número de volados conocidos k</p>
        </div>
        <div>
          <p className={styles.panelTitle}>
            Los 16 resultados agrupados por la información en k = {k}
          </p>
          <svg
            width={260}
            height={listHeight}
            style={{ display: 'block', margin: '0 auto' }}
            role="img"
            aria-label={`Partición de los 16 resultados en ${blocks} bloques`}
          >
            {statuses.map((status, atom) => {
              const size = OUTCOMES / blocks;
              const y = 4 + atom * size * ROW;
              return (
                <g key={`a${atom}`}>
                  <rect
                    x={2}
                    y={y + 1}
                    width={256}
                    height={size * ROW - 2}
                    rx={5}
                    fill={STATUS_FILL[status]}
                    stroke="var(--color-border-strong)"
                  />
                  {size * ROW >= 2 * ROW && (
                    <text
                      x={252}
                      y={y + (size * ROW) / 2}
                      dy="0.32em"
                      textAnchor="end"
                      fontSize={11}
                      fill="var(--color-text-muted)"
                    >
                      {STATUS_TEXT[status]}
                    </text>
                  )}
                </g>
              );
            })}
            {Array.from({ length: OUTCOMES }, (_, o) => {
              const y = 4 + o * ROW + ROW / 2;
              const label = outcomeLabel(o, FLIPS);
              const isTruth = o === truth;
              return (
                <g key={`o${o}`}>
                  <circle
                    cx={20}
                    cy={y}
                    r={5}
                    fill={membership[o] ? DATA_COLORS.positive : 'none'}
                    stroke={membership[o] ? DATA_COLORS.positive : 'var(--color-text-muted)'}
                    strokeWidth={1.5}
                  />
                  <text
                    x={34}
                    y={y}
                    dy="0.32em"
                    fontFamily="var(--font-mono)"
                    fontSize={12}
                    fontWeight={isTruth ? 700 : 400}
                    fill={isTruth ? DATA_COLORS.primary : 'var(--color-text)'}
                  >
                    <tspan>{label.slice(0, k)}</tspan>
                    <tspan fill={isTruth ? DATA_COLORS.primary : 'var(--color-text-faint)'}>
                      {label.slice(k)}
                    </tspan>
                    {isTruth ? '  ω' : ''}
                  </text>
                </g>
              );
            })}
          </svg>
          <p className={styles.tag}>
            Círculo lleno: el resultado pertenece a A. Letras atenuadas: volados futuros.
          </p>
        </div>
      </div>
    </VizFrame>
  );
}
