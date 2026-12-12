import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  applyReaction,
  gillespieStep,
  immigrationDeath,
  lotkaVolterra,
  rateEquations,
  sirSystem,
  type ReactionSystem,
} from '../../../lib/stochastic/gillespie.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { RowBars } from '../MarkovAnalysis/RowBars.tsx';
import { SYSTEM_IDS, type ModeConfig, type SystemId } from './schema.ts';
import styles from './SimulationLab.module.css';

/** Reactions fired per real second at 1x; large systems fire thousands of them. */
const TARGET_SECONDS = 20;
const MAX_EVENTS = 20000;
const ODE_STEP = 0.05;

const SYSTEM_LABELS: Record<SystemId, string> = {
  'inmigracion-muerte': 'Producción y degradación de una proteína',
  epidemia: 'Epidemia SIR en una comunidad',
  depredadores: 'Conejos y zorros (Lotka-Volterra)',
};

interface Setup {
  system: ReactionSystem;
  initial: number[];
  horizon: number;
  /** Symbols of the propensities for the header, in reaction order. */
  propensityTex: string[];
}

function setup(id: SystemId, scale: number, horizon: number | undefined): Setup {
  switch (id) {
    case 'inmigracion-muerte':
      // Production at rate k and degradation at rate gamma per molecule: mean k / gamma = scale.
      return {
        system: immigrationDeath(scale * 0.5, 0.5),
        initial: [0],
        horizon: horizon ?? 12,
        propensityTex: ['k', '\\gamma X'],
      };
    case 'epidemia':
      return {
        system: sirSystem(0.5, 0.2, scale),
        initial: [scale - 3, 3, 0],
        horizon: horizon ?? 60,
        propensityTex: ['\\beta S I / N', '\\gamma I'],
      };
    case 'depredadores':
      return {
        system: lotkaVolterra(1, 0.01, 0.6),
        initial: [scale, Math.round(scale / 2)],
        horizon: horizon ?? 30,
        propensityTex: ['a X', 'b X Y', 'c Y'],
      };
  }
}

interface Fired {
  time: number;
  state: number[];
  reaction: number;
  tau: number;
  total: number;
  propensities: number[];
  u1: number;
  u2: number;
}

interface GillespieViewProps {
  config: ModeConfig<'gillespie'>;
  title: string;
  seed: number;
}

/**
 * Gillespie's direct method, one reaction per step: the total propensity a0
 * sets an exponential waiting time, a second uniform picks the reaction in
 * proportion to its propensity, and the counts jump. The trajectory is drawn
 * next to the solution of the rate equations, which it follows when the
 * populations are large and from which it departs when they are small.
 */
export function GillespieView({ config, title, seed: initialSeed }: GillespieViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'sistema',
        label: 'Sistema',
        options: SYSTEM_IDS.map((value) => ({ value, label: SYSTEM_LABELS[value] })),
        default: config.sistema ?? 'inmigracion-muerte',
      },
      {
        type: 'number',
        key: 'escala',
        label: 'Tamaño de la población',
        symbol: 'N',
        min: 10,
        max: 1000,
        step: 10,
        default: config.escala ?? 50,
      },
    ],
    [config.sistema, config.escala],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const systemId = values.sistema as SystemId;
  const scale = Number(values.escala);
  const seed = useSeed(initialSeed);
  const { system, initial, horizon, propensityTex } = useMemo(
    () => setup(systemId, scale, config.horizonte),
    [systemId, scale, config.horizonte],
  );

  const fired = useMemo(() => {
    const random = new Random(seed.seed);
    const list: Fired[] = [];
    let state = [...initial];
    let t = 0;
    while (list.length < MAX_EVENTS) {
      const step = gillespieStep(system, state, random);
      if (step.reaction < 0 || t + step.tau > horizon) break;
      t += step.tau;
      state = applyReaction(system, state, step.reaction);
      list.push({ time: t, state, ...step });
    }
    return list;
  }, [system, initial, horizon, seed.seed]);
  const ode = useMemo(
    () => rateEquations(system, initial, horizon, ODE_STEP),
    [system, initial, horizon],
  );

  const { index, playback } = useStepTimeline({
    count: fired.length,
    rate: Math.max(2, fired.length / TARGET_SECONDS),
    resetKey: `${systemId}|${scale}|${horizon}|${seed.seed}`,
  });
  const last = index > 0 ? fired[index - 1] : null;
  const state = last?.state ?? initial;
  const clock = last?.time ?? 0;
  const species = system.species;
  const f = (v: number, d = 3) => formatNumber(v, d);
  const visible = fired.slice(0, index);
  const series = species.flatMap((_, s) => [
    {
      points: [
        { x: 0, y: initial[s] ?? 0 },
        ...visible.map((e) => ({ x: e.time, y: e.state[s] ?? 0 })),
        { x: clock, y: state[s] ?? 0 },
      ],
      color: seriesColor(s),
      width: 1.6,
      step: true,
    },
    {
      points: ode.times.map((t, k) => ({ x: t, y: ode.states[k]?.[s] ?? 0 })),
      color: seriesColor(s),
      width: 1.2,
      dashed: true,
    },
  ]);
  const yMax =
    Math.max(...ode.states.flatMap((row) => row), ...fired.flatMap((e) => e.state), ...initial, 1) *
    1.1;
  const reactionName = last ? (system.reactions[last.reaction]?.name ?? '') : '';
  const header = last
    ? `a_0 = ${last.propensities.map((a) => f(a, 2)).join(' + ')} = ${f(last.total, 2)},\\quad \\tau = -\\frac{\\log(1 - u_1)}{a_0} = -\\frac{\\log(1 - ${f(last.u1, 2)})}{${f(last.total, 2)}} = ${f(last.tau, 4)},\\quad u_2\\,a_0 = ${f(last.u2 * last.total, 2)} \\Rightarrow \\text{${reactionName}}`
    : `a_0 = ${propensityTex.join(' + ')},\\qquad \\tau \\sim \\operatorname{Exp}(a_0),\\qquad P(\\text{reacción } j) = a_j / a_0`;

  const description =
    `${SYSTEM_LABELS[systemId]}. Reacción ${index} de ${fired.length}` +
    (last ? `: ${reactionName} en t = ${f(clock, 3)} tras esperar ${f(last.tau, 4)}` : '') +
    `. Estado: ${species.map((s, i) => `${s} = ${state[i] ?? 0}`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Reacciones disparadas', value: `${index} de ${fired.length}` },
        { label: 'Tiempo t', value: f(clock, 3), color: DATA_COLORS.highlight },
        ...species.map((s, i) => ({
          label: s,
          value: String(state[i] ?? 0),
          color: seriesColor(i),
        })),
        ...(last
          ? [
              { label: 'Propensión total a₀', value: f(last.total, 3) },
              {
                label: 'Espera τ y reacción elegida',
                value: `${f(last.tau, 4)} y ${reactionName}`,
              },
            ]
          : []),
      ]}
      legend={[
        ...species.map((s, i) => ({
          label: `${s} simulado`,
          color: seriesColor(i),
          shape: 'line' as const,
        })),
        { label: 'Ecuaciones de tasas', color: DATA_COLORS.text, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Trayectoria y ecuaciones de tasas</p>
          <SeriesChart
            series={series}
            xDomain={[0, horizon]}
            yDomain={[0, yMax]}
            label="Conteos simulados por el algoritmo de Gillespie y solución de las ecuaciones de tasas"
            xLabel="tiempo"
            yLabel="individuos"
            aspect={0.65}
            minHeight={220}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Propensiones en el último paso</p>
          <RowBars
            rowLabels={system.reactions.map((r) => r.name)}
            rows={system.reactions.map((_, j) => {
              const share = last && last.total > 0 ? (last.propensities[j] ?? 0) / last.total : 0;
              return [share, 1 - share];
            })}
            label="Probabilidad de que cada reacción sea la siguiente, a_j / a_0"
          />
        </div>
      </div>
    </VizFrame>
  );
}
