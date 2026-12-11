import { useMemo } from 'react';
import { successiveHalving } from '../../../lib/ml/validation.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { HyperparameterConfig } from './schema.ts';

const ROUNDS_PER_SECOND = 0.7;
/** Points per drawn loss curve. */
const CURVE_SAMPLES = 24;
/** Length, in log budget units, of the stub drawn before budget 1. */
const STUB = 0.2;
/** Upper end of the loss axis: floor at most 0.5 plus scale at most 1 at budget 1. */
const Y_MAX = 1.55;
const f3 = (x: number) => formatNumber(x, 3);

interface Curve {
  floor: number;
  scale: number;
}

/** Validation loss of a configuration trained with a budget b: it falls toward its floor as b grows. */
function loss(curve: Curve, budget: number): number {
  return curve.floor + curve.scale / Math.sqrt(budget);
}

interface HalvingViewProps {
  config: HyperparameterConfig;
  conceptId: string;
  title: string;
}

/**
 * Successive halving: many configurations are trained with a small budget
 * (epochs), only the best fraction 1/eta survives and gets eta times more
 * budget, and so on until one remains. Most of the budget goes to the
 * promising configurations. The cost is that a configuration that starts
 * slowly but would end best can be eliminated early.
 */
export function HalvingView({ config, conceptId, title }: HalvingViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('configuraciones', 'Configuraciones iniciales', 'N', 8, 81, 1, initial.configuraciones ?? 27, 0),
      num('eta', 'Factor de reducción', 'η', 2, 4, 1, initial.eta ?? 3, 0),
    ],
    [initial.configuraciones, initial.eta],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const configs = Number(v.configuraciones);
  const eta = Number(v.eta);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const curves = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: configs }, (): Curve => ({ floor: random.uniform(0.1, 0.5), scale: random.uniform(0.1, 1) }));
  }, [seed.seed, configs]);
  const rounds = useMemo(() => successiveHalving(configs, 1, eta, (c, b) => loss(curves[c] ?? { floor: 1, scale: 1 }, b)), [configs, eta, curves]);
  // Opens on the last round so the budget readouts match the drawing; restarting replays from the first round.
  const [shown, setShown] = useResettableState(`${configs}|${eta}|${seed.seed}`, () => rounds.length);
  const visible = Math.min(shown, rounds.length);
  const playback = usePlayback({
    step: () => setShown((s) => Math.min(rounds.length, s + 1)),
    reset: () => setShown(() => 1),
    rate: ROUNDS_PER_SECOND,
    done: visible >= rounds.length,
    autoplay: false,
  });
  const maxBudget = rounds[rounds.length - 1]?.budget ?? 1;
  const reach = new Map<number, number>();
  rounds.slice(0, visible).forEach((round) => round.survivors.forEach((c) => reach.set(c, round.budget)));
  const used = rounds.slice(0, visible).reduce((s, r) => s + r.budget * r.survivors.length, 0);
  const full = configs * maxBudget;
  const winner = rounds[rounds.length - 1]?.survivors[0] ?? 0;
  const trueBest = curves.reduce((bi, c, i, arr) => (c.floor < (arr[bi]?.floor ?? Infinity) ? i : bi), 0);
  const current = rounds[visible - 1];
  const description =
    `${configs} configuraciones con factor ${eta}: ${rounds.map((r) => r.survivors.length).join(', ')} sobrevivientes por ronda con presupuestos ${rounds.map((r) => r.budget).join(', ')}. ` +
    `Presupuesto usado ${used} de ${full} que costaría entrenar todo al máximo. ` +
    `${visible === rounds.length ? `Gana la configuración ${winner + 1}; la de menor pérdida final posible era la ${trueBest + 1}.` : ''}`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Ronda', value: `${visible} de ${rounds.length}` },
        { label: 'Sobrevivientes y presupuesto de la ronda', value: `${current?.survivors.length ?? 0} con ${current?.budget ?? 0}` },
        { label: 'Presupuesto usado', value: `${used} de ${full}`, color: DATA_COLORS.secondary },
        { label: 'Ganadora / mejor real', value: visible === rounds.length ? `${winner + 1} / ${trueBest + 1}` : 'en curso' },
        { label: 'Pérdida final de la ganadora', value: visible === rounds.length ? f3(curves[winner]?.floor ?? 0) : 'en curso' },
        { label: 'Mejor pérdida final posible', value: f3(curves[trueBest]?.floor ?? 0) },
      ]}
      legend={[
        { label: 'Configuración que sigue en carrera', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Configuración eliminada', color: DATA_COLORS.muted, shape: 'line' as const },
        { label: 'Mejor configuración real', color: DATA_COLORS.tertiary, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`n_r = \\Big\\lfloor \\frac{${configs}}{${eta}^{r}} \\Big\\rfloor,\\quad b_r = ${eta}^{r},\\quad \\text{ronda } ${visible - 1}: ${current?.survivors.length ?? 0} \\text{ configuraciones con presupuesto } ${current?.budget ?? 0}`}
      />
      <FunctionPlot
        xDomain={[-STUB - 0.1, Math.log(maxBudget) / Math.log(eta) + 0.1]}
        yDomain={[0, Y_MAX]}
        xLabel={`log en base ${eta} del presupuesto`}
        label={description}
        curves={[]}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {curves.map((curve, c) => {
              const last = reach.get(c);
              if (last === undefined) return null;
              const alive = (rounds[visible - 1]?.survivors ?? []).includes(c);
              // The loss curve is drawn continuously from budget 1 to the last budget the configuration
              // received. A short level stub before budget 1 marks the first evaluation, so a
              // configuration cut in the first round is still a visible stroke and not a lone dot.
              const span = Math.log(last) / Math.log(eta);
              const points = [
                `${x(-STUB)},${y(loss(curve, 1))}`,
                ...Array.from({ length: CURVE_SAMPLES + 1 }, (_, k) => {
                  const position = (span * k) / CURVE_SAMPLES;
                  return `${x(position)},${y(loss(curve, eta ** position))}`;
                }),
              ];
              const color = c === trueBest ? DATA_COLORS.tertiary : alive ? DATA_COLORS.secondary : DATA_COLORS.muted;
              return (
                <g key={c}>
                  <polyline
                    points={points.join(' ')}
                    fill="none"
                    stroke={color}
                    strokeOpacity={alive || c === trueBest ? 1 : 0.45}
                    strokeWidth={c === trueBest ? 2.5 : alive ? 2 : 1}
                    strokeDasharray={c === trueBest ? '5 3' : undefined}
                  />
                  <circle cx={x(span)} cy={y(loss(curve, last))} r={c === trueBest ? 4.5 : 2.5} fill={color} fillOpacity={alive || c === trueBest ? 1 : 0.6} />
                </g>
              );
            })}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
