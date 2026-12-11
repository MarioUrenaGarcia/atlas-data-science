import { useMemo } from 'react';
import { Random } from '../../../lib/random/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { ParadigmsConfig } from './schema.ts';

const CELLS = 7;
const START = 2;
const REWARDS: Record<number, number> = { 0: 0.5, 6: 1 };
const STEPS_PER_SECOND = 4;
const MAX_EPISODES = 200;
const SHOWN_EPISODES = 60;
const PRETRAIN_SALT = 0x51a7;
/** Guards the pretraining loop against an agent that never reaches an end. */
const MAX_PRETRAIN_STEPS = 20000;

interface Update {
  state: number;
  action: 0 | 1;
  reward: number;
  next: number;
  before: number;
  target: number;
  after: number;
}

interface AgentState {
  q: [number, number][];
  position: number;
  episodes: number;
  stepsInEpisode: number;
  lengths: number[];
  outcomes: number[];
  last: Update | null;
}

function freshState(): AgentState {
  return {
    q: Array.from({ length: CELLS }, () => [0, 0] as [number, number]),
    position: START,
    episodes: 0,
    stepsInEpisode: 0,
    lengths: [],
    outcomes: [],
    last: null,
  };
}

interface Learning {
  gamma: number;
  epsilon: number;
  alpha: number;
}

/** One move of the epsilon greedy agent followed by its Q-learning update. */
function transition(previous: AgentState, draws: readonly number[], learning: Learning): AgentState {
  const [tie = 0, explore = 0, side = 0] = draws;
  const s = previous.position;
  const values = previous.q[s] ?? [0, 0];
  const greedy: 0 | 1 = values[1] > values[0] ? 1 : values[0] > values[1] ? 0 : tie < 0.5 ? 0 : 1;
  const action: 0 | 1 = explore < learning.epsilon ? (side < 0.5 ? 0 : 1) : greedy;
  const next = s + (action === 1 ? 1 : -1);
  const reward = REWARDS[next] ?? 0;
  const future = isTerminal(next) ? 0 : Math.max(...(previous.q[next] ?? [0, 0]));
  const before = values[action];
  const target = reward + learning.gamma * future;
  const after = before + learning.alpha * (target - before);
  const q = previous.q.map((pair, cell) =>
    cell === s ? (action === 0 ? [after, pair[1]] : [pair[0], after]) : pair,
  ) as [number, number][];
  const last: Update = { state: s, action, reward, next, before, target, after };
  if (isTerminal(next)) {
    return {
      q,
      position: START,
      episodes: previous.episodes + 1,
      stepsInEpisode: 0,
      lengths: [...previous.lengths, previous.stepsInEpisode + 1],
      outcomes: [...previous.outcomes, reward],
      last,
    };
  }
  return { ...previous, q, position: next, stepsInEpisode: previous.stepsInEpisode + 1, last };
}

/** Runs a number of episodes before showing the agent, with a generator derived from the seed. */
function pretrained(seed: number, episodes: number, learning: Learning): AgentState {
  let state = freshState();
  const random = new Random((seed ^ PRETRAIN_SALT) >>> 0);
  for (let i = 0; state.episodes < episodes && i < MAX_PRETRAIN_STEPS; i += 1) {
    state = transition(state, [random.uniform(), random.uniform(), random.uniform()], learning);
  }
  return state;
}

function isTerminal(cell: number): boolean {
  return cell in REWARDS;
}

interface ReinforcementViewProps {
  config: ParadigmsConfig;
  conceptId: string;
  title: string;
}

/**
 * Reinforcement learning in a corridor: an agent starts in cell 2, can
 * move left or right, and ends the episode at either end, with a small
 * reward of 0.5 at the near end and 1 at the far end. Nobody tells it the
 * right move; it learns action values Q(s, a) from the rewards it gets,
 * with the Q-learning update. The discount factor decides whether the far
 * reward is worth the extra steps.
 */
export function ReinforcementView({ config, conceptId, title }: ReinforcementViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('gamma', 'Factor de descuento', 'γ', 0.3, 0.99, 0.01, initial.gamma ?? 0.9, 2),
      num('epsilon', 'Probabilidad de explorar', 'ε', 0, 1, 0.05, initial.epsilon ?? 0.2, 2),
      num('alfa', 'Tasa de aprendizaje', 'α', 0.05, 1, 0.05, initial.alfa ?? 0.5, 2),
    ],
    [initial.gamma, initial.epsilon, initial.alfa],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const gamma = Number(v.gamma);
  const epsilon = Number(v.epsilon);
  const alpha = Number(v.alfa);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const key = `${seed.seed}|${gamma}|${epsilon}|${alpha}`;
  const random = useRandomSource(seed.seed, key);
  const learning = useMemo(() => ({ gamma, epsilon, alpha }), [gamma, epsilon, alpha]);
  const start = useMemo(
    () => pretrained(seed.seed, initial.episodios ?? 0, learning),
    [seed.seed, initial.episodios, learning],
  );
  const [state, update] = useResettableState(key, () => start);
  const step = () => {
    // Draws happen outside the updater so a repeated updater call cannot advance the generator.
    const generator = random();
    const draws = [generator.uniform(), generator.uniform(), generator.uniform()];
    update((previous) => transition(previous, draws, learning));
  };
  const playback = usePlayback({
    step,
    reset: () => update(() => start),
    rate: STEPS_PER_SECOND,
    done: state.episodes >= MAX_EPISODES + (initial.episodios ?? 0),
    autoplay: false,
  });
  const policy = state.q.map((pair, cell) => (isTerminal(cell) ? null : pair[1] > pair[0] ? 'derecha' : pair[0] > pair[1] ? 'izquierda' : 'empate'));
  const recent = state.outcomes.slice(-20);
  const farShare = recent.length === 0 ? 0 : recent.filter((r) => r === 1).length / recent.length;
  const startChoice = policy[START];
  const last = state.last;
  const description =
    `${state.episodes} episodios con γ = ${formatNumber(gamma, 2)}, ε = ${formatNumber(epsilon, 2)} y α = ${formatNumber(alpha, 2)}. ` +
    `Desde la casilla inicial la política aprendida va hacia la ${startChoice ?? 'nada'}; en los últimos ${recent.length} episodios el agente llegó al premio grande en ${formatNumber(farShare * 100, 0)} %.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Episodios', value: String(state.episodes) },
        { label: 'Pasos en el episodio actual', value: String(state.stepsInEpisode) },
        { label: 'Política en la casilla inicial', value: startChoice ?? 'sin datos' },
        { label: 'Q(inicio, izquierda) / Q(inicio, derecha)', value: `${formatNumber(state.q[START]?.[0] ?? 0, 3)} / ${formatNumber(state.q[START]?.[1] ?? 0, 3)}` },
        { label: 'Llegadas al premio de 1 (últimos 20)', value: `${formatNumber(farShare * 100, 0)} %`, color: DATA_COLORS.secondary },
        { label: 'Valor teórico de cada lado desde el inicio', value: `${formatNumber(0.5 * gamma, 3)} / ${formatNumber(gamma ** 3, 3)}` },
      ]}
      legend={[
        { label: 'Agente', color: DATA_COLORS.text, shape: 'circle' as const },
        { label: 'Q(s, izquierda)', color: DATA_COLORS.primary },
        { label: 'Q(s, derecha)', color: DATA_COLORS.secondary },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          last
            ? `Q(${last.state}, \\text{${last.action === 1 ? 'der' : 'izq'}}) \\leftarrow ${formatNumber(last.before, 3)} + ${formatNumber(alpha, 2)}\\big(\\underbrace{${formatNumber(last.reward, 1)} + ${formatNumber(gamma, 2)} \\max_{a'} Q(${last.next}, a')}_{${formatNumber(last.target, 3)}} - ${formatNumber(last.before, 3)}\\big) = ${formatNumber(last.after, 3)}`
            : `Q(s, a) \\leftarrow Q(s, a) + \\alpha\\big(r + \\gamma \\max_{a'} Q(s', a') - Q(s, a)\\big)`
        }
      />
      <ChartSvg label={description} aspect={0.42} minHeight={220} maxHeight={330}>
        {(box) => {
          const cell = box.inner.width / CELLS;
          const rowTop = box.inner.top + 8;
          const rowHeight = Math.min(70, box.inner.height * 0.32);
          const barTop = rowTop + rowHeight + 10;
          const barHeight = box.inner.height * 0.28;
          const historyTop = barTop + barHeight + 22;
          const historyHeight = box.inner.top + box.inner.height - historyTop;
          const shown = state.outcomes.slice(-SHOWN_EPISODES);
          const barWidth = box.inner.width / SHOWN_EPISODES;
          return (
            <g aria-hidden="true">
              {Array.from({ length: CELLS }, (_, c) => (
                <g key={c}>
                  <rect
                    x={box.inner.left + c * cell + 2}
                    y={rowTop}
                    width={cell - 4}
                    height={rowHeight}
                    rx={6}
                    fill={isTerminal(c) ? 'var(--color-success-soft)' : 'var(--color-surface)'}
                    stroke={DATA_COLORS.grid}
                    strokeWidth={1.5}
                  />
                  {isTerminal(c) && (
                    <text x={box.inner.left + (c + 0.5) * cell} y={rowTop + rowHeight / 2 + 5} textAnchor="middle" fontSize={14} fill="var(--color-text)">
                      {`+${formatNumber(REWARDS[c] ?? 0, 1)}`}
                    </text>
                  )}
                  {!isTerminal(c) && policy[c] !== 'empate' && (
                    <text x={box.inner.left + (c + 0.5) * cell} y={rowTop + rowHeight - 8} textAnchor="middle" fontSize={16} fill="var(--color-text-muted)">
                      {policy[c] === 'derecha' ? '>' : '<'}
                    </text>
                  )}
                  {[0, 1].map((a) => {
                    const value = state.q[c]?.[a] ?? 0;
                    const h = Math.max(0, Math.min(1, value)) * barHeight;
                    return (
                      <rect
                        key={a}
                        x={box.inner.left + c * cell + cell * (0.18 + a * 0.34)}
                        y={barTop + barHeight - h}
                        width={cell * 0.3}
                        height={Math.max(1, h)}
                        fill={a === 0 ? DATA_COLORS.primary : DATA_COLORS.secondary}
                        fillOpacity={isTerminal(c) ? 0 : 0.85}
                      />
                    );
                  })}
                </g>
              ))}
              <circle cx={box.inner.left + (state.position + 0.5) * cell} cy={rowTop + rowHeight / 2 - 6} r={Math.min(14, cell / 4)} fill={DATA_COLORS.text} />
              <line x1={box.inner.left} x2={box.inner.left + box.inner.width} y1={barTop + barHeight} y2={barTop + barHeight} stroke={DATA_COLORS.grid} />
              <text x={box.inner.left} y={historyTop - 6} fontSize={11} fill="var(--color-text-muted)">
                premio de cada episodio reciente
              </text>
              {shown.map((r, i) => (
                <rect
                  key={i}
                  x={box.inner.left + i * barWidth + 1}
                  y={historyTop + historyHeight * (1 - r)}
                  width={Math.max(1, barWidth - 2)}
                  height={historyHeight * r}
                  fill={r === 1 ? DATA_COLORS.secondary : DATA_COLORS.primary}
                />
              ))}
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
