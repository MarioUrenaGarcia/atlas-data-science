import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  agreement,
  backward,
  forward,
  pathProbability,
  pointwiseArgmax,
  sampleHmm,
  smoothed,
  viterbi,
} from '../../../lib/stochastic/hmm.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import svgStyles from '../../core/svg/svg.module.css';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './HMMViz.module.css';
import { HmmStrip, type StripRow } from './HmmStrip.tsx';
import { SCENARIO_OPTIONS, SCENARIOS, type ScenarioId } from './scenarios.ts';
import type { ModeConfig } from './schema.ts';

const TARGET_SECONDS = 18;
const NODE_RADIUS = 6;
const TRELLIS_LEFT = 104;
const TRELLIS_ROW = 54;
/** Log-score gap at which a node is drawn fully faded. */
const FADE_GAP = 6;

interface ViterbiViewProps {
  config: ModeConfig<'viterbi'>;
  title: string;
  seed: number;
}

/**
 * The Viterbi algorithm on its trellis. The forward pass fills one column per
 * step with delta_t(j), the log-probability of the best path ending in state j,
 * and keeps a pointer to the best predecessor; the backtracking pass follows
 * the pointers from the best final state and draws the most probable path,
 * which is then compared with the true states and with the pointwise most
 * probable states of the forward-backward algorithm.
 */
export function ViterbiView({ config, title, seed: initialSeed }: ViterbiViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'escenario',
        label: 'Escenario',
        options: SCENARIO_OPTIONS,
        default: config.escenario ?? 'casino',
      },
      {
        type: 'number',
        key: 'pasos',
        label: 'Observaciones',
        symbol: 'T',
        min: 8,
        max: 80,
        step: 1,
        default: config.pasos ?? 40,
      },
    ],
    [config.escenario, config.pasos],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const scenario = SCENARIOS[values.escenario as ScenarioId];
  const length = Number(values.pasos);
  const seed = useSeed(initialSeed);
  const { model, states: stateNames, symbols } = scenario;

  const result = useMemo(() => {
    const sample = sampleHmm(model, length, new Random(seed.seed));
    const best = viterbi(model, sample.observations);
    const fwd = forward(model, sample.observations);
    const gamma = smoothed(fwd.alpha, backward(model, sample.observations, fwd.scales));
    return { sample, best, posterior: pointwiseArgmax(gamma) };
  }, [model, length, seed.seed]);
  const { sample, best, posterior } = result;

  const labels = useMemo(
    () => [
      'Inicio',
      ...Array.from({ length }, (_, k) => `Columna t = ${k + 1}`),
      ...Array.from({ length }, (_, k) => `Retroceso a t = ${length - k}`),
    ],
    [length],
  );
  const { index, playback } = useStepTimeline({
    count: 2 * length,
    labels,
    rate: Math.max(2, (2 * length) / TARGET_SECONDS),
    resetKey: `${scenario.id}|${length}|${seed.seed}`,
  });
  const columns = Math.min(index, length);
  const traced = Math.max(0, index - length);
  const backtracking = index > length;
  const finished = index >= 2 * length;
  const firstTraced = length - traced;
  const t = backtracking ? firstTraced + 1 : columns;

  const truth = sample.states;
  const viterbiHits = agreement(best.path, truth);
  const posteriorHits = agreement(posterior, truth);
  const bothAgree = agreement(best.path, posterior);
  const truePathLog = Math.log(pathProbability(model, truth, sample.observations));
  const f = (v: number, d = 2) => formatNumber(v, d);
  const name2 = stateNames[1] ?? '';

  const o = sample.observations[Math.max(0, t - 1)] ?? 0;
  const delta = best.delta[Math.max(0, t - 1)] ?? [];
  const prev = best.delta[t - 2];
  const logA = (i: number, j: number) => Math.log(model.transition[i]?.[j] ?? 0);
  const header =
    index === 0
      ? `\\delta_t(j) = \\log b_j(o_t) + \\max_i \\big[\\delta_{t-1}(i) + \\log a_{ij}\\big], \\qquad \\psi_t(j) = \\arg\\max_i \\big[\\delta_{t-1}(i) + \\log a_{ij}\\big]`
      : backtracking
        ? `\\hat{x}_{${t}} = ${t === length ? `\\arg\\max_j \\delta_{${length}}(j)` : `\\psi_{${t + 1}}(\\hat{x}_{${t + 1}})`} = \\text{${stateNames[best.path[t - 1] ?? 0]}}, \\qquad \\log P(\\hat{x}, o) = ${f(best.logProbability)}`
        : prev
          ? `\\delta_{${t}}(2) = ${f(Math.log(model.emission[1]?.[o] ?? 0))} + \\max\\big(${f(prev[0] ?? 0)} + (${f(logA(0, 1))}),\\ ${f(prev[1] ?? 0)} + (${f(logA(1, 1))})\\big) = ${f(delta[1] ?? 0)}`
          : `\\delta_1(j) = \\log \\pi_j + \\log b_j(${symbols[o]}): \\ ${f(delta[0] ?? 0)}, \\ ${f(delta[1] ?? 0)}`;

  const rows: StripRow[] = [
    { label: 'Estado real', kind: 'state', values: truth },
    {
      label: 'Observación',
      kind: 'symbol',
      values: truth.map(() => null),
      texts: sample.observations.map((v) => symbols[v] ?? ''),
    },
    {
      label: 'Viterbi',
      kind: 'state',
      values: best.path.map((s, k) => (backtracking && k >= firstTraced ? s : null)),
    },
    {
      label: 'Más probable en t',
      kind: 'state',
      values: posterior.map((s) => (finished ? s : null)),
    },
  ];

  const description =
    index === 0
      ? `${scenario.label}: ${length} observaciones; la rejilla tiene ${length} columnas y 2 estados.`
      : backtracking
        ? `Retroceso en t = ${t}: el camino de Viterbi pasa por ${stateNames[best.path[t - 1] ?? 0]}. ` +
          (finished
            ? `El camino completo acierta ${f(viterbiHits * 100, 1)} % de los estados reales; el estado más probable en cada tiempo acierta ${f(posteriorHits * 100, 1)} %.`
            : `Su log-probabilidad conjunta es ${f(best.logProbability)}.`)
        : `Columna t = ${t}: delta vale ${f(delta[0] ?? 0)} para ${stateNames[0]} y ${f(delta[1] ?? 0)} para ${name2}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        {
          label: 'Fase',
          value: index === 0 ? 'sin iniciar' : backtracking ? 'retroceso' : 'llenado de la rejilla',
        },
        { label: 'Tiempo t', value: String(t) },
        {
          label: `δₜ(${stateNames[0]})`,
          value: t > 0 ? f(delta[0] ?? 0) : 'sin calcular',
          color: seriesColor(0),
        },
        {
          label: `δₜ(${name2})`,
          value: t > 0 ? f(delta[1] ?? 0) : 'sin calcular',
          color: seriesColor(1),
        },
        { label: 'log P del camino de Viterbi', value: f(best.logProbability) },
        { label: 'log P del camino real', value: f(truePathLog) },
        {
          label: 'Aciertos de Viterbi',
          value: finished ? `${f(viterbiHits * 100, 1)} %` : 'sin calcular',
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Aciertos del más probable en t',
          value: finished ? `${f(posteriorHits * 100, 1)} %` : 'sin calcular',
        },
        {
          label: 'Coincidencia entre ambos',
          value: finished ? `${f(bothAgree * 100, 1)} %` : 'sin calcular',
        },
      ]}
      legend={[
        ...stateNames.map((name, i) => ({
          label: `Estado ${name}`,
          color: seriesColor(i),
          shape: 'circle' as const,
        })),
        { label: 'Mejor predecesor ψ', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Camino de Viterbi', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Rejilla de Viterbi</p>
      <ChartSvg
        label={`Rejilla de Viterbi con ${columns} columnas llenas y ${traced} pasos de retroceso.`}
        aspect={0.22}
        minHeight={TRELLIS_ROW * 2 + 30}
        maxHeight={TRELLIS_ROW * 2 + 30}
        margins={{ top: 14, right: 12, bottom: 16, left: TRELLIS_LEFT }}
      >
        {(box) => {
          const step = box.inner.width / Math.max(1, length - 1);
          const x = (k: number) => box.inner.left + k * step;
          const y = (j: number) => box.inner.top + 10 + j * TRELLIS_ROW;
          return (
            <>
              {stateNames.map((name, j) => (
                <text
                  key={name}
                  className={svgStyles.tickLabel}
                  x={box.inner.left - 10}
                  y={y(j)}
                  textAnchor="end"
                  dominantBaseline="middle"
                >
                  {name}
                </text>
              ))}
              {best.psi
                .slice(1, columns)
                .map((row, k) =>
                  row.map((from, j) => (
                    <line
                      key={`psi-${k}-${j}`}
                      x1={x(k)}
                      y1={y(from)}
                      x2={x(k + 1)}
                      y2={y(j)}
                      stroke={DATA_COLORS.neutral}
                      strokeWidth={1}
                      opacity={0.7}
                    />
                  )),
                )}
              {backtracking &&
                best.path.slice(firstTraced).map((s, k) => {
                  const time = firstTraced + k;
                  if (time === 0) return null;
                  return (
                    <line
                      key={`path-${time}`}
                      x1={x(time - 1)}
                      y1={y(best.path[time - 1] ?? 0)}
                      x2={x(time)}
                      y2={y(s)}
                      stroke={DATA_COLORS.highlight}
                      strokeWidth={3.5}
                      opacity={time - 1 >= firstTraced ? 1 : 0.5}
                    />
                  );
                })}
              {best.delta.slice(0, columns).map((row, k) => {
                const top = Math.max(...row);
                return row.map((value, j) => {
                  const gap = Math.min(FADE_GAP, top - value);
                  const onPath = backtracking && k >= firstTraced && best.path[k] === j;
                  return (
                    <circle
                      key={`node-${k}-${j}`}
                      cx={x(k)}
                      cy={y(j)}
                      r={onPath ? NODE_RADIUS + 1.5 : NODE_RADIUS}
                      fill={seriesColor(j)}
                      opacity={1 - (0.8 * gap) / FADE_GAP}
                      stroke={onPath ? DATA_COLORS.highlight : 'none'}
                      strokeWidth={2.5}
                    />
                  );
                });
              })}
            </>
          );
        }}
      </ChartSvg>
      <HmmStrip
        rows={rows}
        length={length}
        shown={length}
        current={t > 0 ? t - 1 : null}
        label={description}
      />
    </VizFrame>
  );
}
