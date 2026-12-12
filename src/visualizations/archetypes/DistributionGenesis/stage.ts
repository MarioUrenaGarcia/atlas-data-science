import type { Experiment, GenesisEvent, GenesisSettings } from './processes.ts';

export interface StageBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StageProps {
  box: StageBox;
  settings: GenesisSettings;
  experiment: Experiment | null;
  /** Events of the experiment revealed so far. */
  shown: number;
  /** Completed experiments, used to number the current one. */
  completed: number;
  /** Whether new objects grow in; off at high speed, where the growth would never finish. */
  animate: boolean;
}

export function revealed(experiment: Experiment | null, shown: number): GenesisEvent[] {
  return experiment ? experiment.events.slice(0, shown) : [];
}

export function isDone(experiment: Experiment | null, shown: number): boolean {
  return experiment !== null && shown >= experiment.events.length;
}

/** Number of the experiment on screen, counting the one in progress. */
export function experimentNumber(experiment: Experiment | null, shown: number, completed: number) {
  if (!experiment) return 0;
  return isDone(experiment, shown) ? completed : completed + 1;
}

/** Largest circle radius that fits `perRow` circles in the width and `rows` rows in the height. */
export function fitRadius(
  width: number,
  height: number,
  perRow: number,
  rows: number,
  max: number,
) {
  const byWidth = width / (Math.max(1, perRow) * 2.5);
  const byHeight = height / (Math.max(1, rows) * 2.6);
  return Math.max(3, Math.min(max, byWidth, byHeight));
}

/** Caption of the scene: whether an experiment is running, finished or not started. */
export function stageTitle(
  noun: string,
  ready: string,
  experiment: Experiment | null,
  shown: number,
  completed: number,
): string {
  const number = experimentNumber(experiment, shown, completed);
  if (number === 0) return ready;
  return isDone(experiment, shown)
    ? `${noun} ${number}: resultado registrado`
    : `${noun} ${number} en curso`;
}

/** Stages narrower than this move the status caption below the title instead of beside it. */
const NARROW_STAGE = 520;
/** Height of the extra caption line on narrow stages. */
const STATUS_LINE = 16;

/**
 * Position of the status caption that accompanies the stage title. On wide
 * stages it sits at the right end of the title line; on narrow ones both
 * texts would collide, so it drops to its own line and the scene below moves
 * down by `offset`.
 */
export function statusPlacement(box: StageBox, top: number) {
  if (box.width >= NARROW_STAGE)
    return { x: box.x + box.width - 8, y: top, anchor: 'end' as const, offset: 0 };
  return { x: box.x + 8, y: top + STATUS_LINE, anchor: 'start' as const, offset: STATUS_LINE };
}
