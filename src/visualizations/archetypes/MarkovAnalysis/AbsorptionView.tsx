import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { distributionPath } from '../../../lib/stochastic/markovMixing.ts';
import { absorptionAnalysis } from '../../../lib/stochastic/markovStructure.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { MatrixDisplay } from '../../core/MatrixDisplay.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { ChainDiagram } from './ChainDiagram.tsx';
import { chainSelect, chosenChain, layoutOf } from './chainChoice.ts';
import { GroupedBars } from './GroupedBars.tsx';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const STEPS_PER_SECOND = 10;
const DEFAULT_RUNS = 400;
/** A run that has not been absorbed after this many steps is counted at the cap. */
const RUN_CAP = 10000;
const MASS_HORIZON_MIN = 12;

type View = ModeConfig<'absorcion'>['vista'];

interface Simulation {
  runs: number;
  current: number;
  previous: number | null;
  steps: number;
  /** Steps taken in the current run. */
  length: number;
  absorbedAt: number[];
  times: number[];
  /** Total visits to each state over all finished runs, counting time zero. */
  visits: number[];
  runVisits: number[];
}

const fmt = (value: number) => (Number.isNaN(value) ? '-' : formatNumber(value, 3));

interface AbsorptionViewProps {
  config: ModeConfig<'absorcion'>;
  title: string;
  seed: number;
}

/**
 * Canonical form of an absorbing chain, with matrices Q, R, N = (I - Q)^-1,
 * B = N R and t = N 1, checked against repeated runs from a chosen
 * transient state: absorption frequencies, absorption times and visit
 * counts converge to the exact values.
 */
export function AbsorptionView({ config, title, seed: initialSeed }: AbsorptionViewProps) {
  const states = config.estados;
  const view: View = config.vista;
  // Start options come from the main chain so the selector does not depend on its own value.
  const mainTransient = useMemo(
    () => absorptionAnalysis(chosenChain(config, '0'))?.transient ?? [],
    [config],
  );
  const definitions = useMemo(
    () => [
      ...chainSelect(config),
      {
        type: 'select' as const,
        key: 'inicial',
        label: 'Estado inicial',
        default: String(config.inicial ?? mainTransient[0] ?? 0),
        options: mainTransient.map((i) => ({ value: String(i), label: states[i] ?? '' })),
      },
    ],
    [config, mainTransient, states],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const analysis = useMemo(() => absorptionAnalysis(transition), [transition]);
  const transient = analysis?.transient ?? [];
  const absorbing = analysis?.absorbing ?? [];
  const start = transient.includes(Number(values.inicial))
    ? Number(values.inicial)
    : (transient[0] ?? 0);
  const row = Math.max(0, transient.indexOf(start));
  const totalRuns = config.corridas ?? DEFAULT_RUNS;

  const seed = useSeed(initialSeed);
  const [run, setRun] = useState(0);
  const runKey = `${JSON.stringify(transition)}|${start}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const fresh = (): number[] => states.map((_, i) => (i === start ? 1 : 0));
  const [sim, update] = useResettableState<Simulation>(`${runKey}|${seed.seed}`, () => ({
    runs: 0,
    current: start,
    previous: null,
    steps: 0,
    length: 0,
    absorbedAt: absorbing.map(() => 0),
    times: [],
    visits: states.map(() => 0),
    runVisits: fresh(),
  }));
  const advance = (count: number) => {
    const generator = random();
    update((previous) => {
      let { runs, current, length, steps } = previous;
      let before: number | null = current;
      const absorbedAt = [...previous.absorbedAt];
      const times = previous.times;
      let visits = previous.visits;
      let runVisits = [...previous.runVisits];
      const newTimes: number[] = [];
      for (let s = 0; s < count && runs < totalRuns; s += 1) {
        before = current;
        current = generator.categorical(transition[current] ?? []);
        length += 1;
        steps += 1;
        const slot = absorbing.indexOf(current);
        if (slot < 0) runVisits[current] = (runVisits[current] ?? 0) + 1;
        if (slot >= 0 || length >= RUN_CAP) {
          if (slot >= 0) absorbedAt[slot] = (absorbedAt[slot] ?? 0) + 1;
          newTimes.push(length);
          visits = visits.map((v, i) => v + (runVisits[i] ?? 0));
          runs += 1;
          length = 0;
          if (runs < totalRuns) {
            runVisits = fresh();
            current = start;
            before = null;
          }
        }
      }
      return {
        runs,
        current,
        previous: before,
        steps,
        length,
        absorbedAt,
        times: newTimes.length > 0 ? [...times, ...newTimes] : times,
        visits,
        runVisits,
      };
    });
  };
  const playback = usePlayback({
    step: () => advance(1),
    stepMany: advance,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: sim.runs >= totalRuns,
  });

  const exactB = analysis?.b[row] ?? [];
  const exactT = analysis?.t[row] ?? 0;
  const exactN = analysis?.n[row] ?? [];
  const runs = Math.max(1, sim.runs);
  const shares = absorbing.map((_, k) => (sim.absorbedAt[k] ?? 0) / runs);
  const meanTime =
    sim.times.length > 0 ? sim.times.reduce((s, t) => s + t, 0) / sim.times.length : Number.NaN;
  const meanVisits = transient.map((i) => (sim.visits[i] ?? 0) / runs);
  const startName = states[start] ?? '';
  const nameList = (indices: number[]) => indices.map((i) => states[i] ?? '');
  const absorbingNames = nameList(absorbing);
  const transientNames = nameList(transient);
  const tuple = (v: readonly number[]) => `(${v.map((x) => formatNumber(x, 3)).join(',\\ ')})`;

  const horizon = Math.max(MASS_HORIZON_MIN, Math.ceil(exactT * 3));
  const massPath = useMemo(
    () =>
      distributionPath(
        states.map((_, i) => (i === start ? 1 : 0)),
        transition,
        horizon,
      ),
    [states, start, transition, horizon],
  );
  const absorbedBy = (n: number) =>
    absorbing.reduce((s, a) => s + (massPath[Math.min(n, horizon)]?.[a] ?? 0), 0);

  let header: string;
  switch (view) {
    case 'masa': {
      const n = Math.min(horizon, sim.length);
      header = `P(T \\le ${n} \\mid X_0 = \\text{${startName}}) = 1 - \\sum_j (\\mathbf{Q}^{${n}})_{\\text{${startName}},j} = ${formatNumber(absorbedBy(n), 4)}`;
      break;
    }
    case 'probabilidades':
      header = `\\mathbf{b}_{\\text{${startName}}} = \\mathbf{n}_{\\text{${startName}}}\\mathbf{R} = ${tuple(exactB)},\\qquad \\text{simulado: } ${tuple(shares)}`;
      break;
    case 'tiempos':
      header = `t_{\\text{${startName}}} = \\sum_j N_{\\text{${startName}},j} = ${exactN.map((v) => formatNumber(v, 3)).join(' + ')} = ${formatNumber(exactT, 3)},\\qquad \\bar{T} = ${Number.isNaN(meanTime) ? '\\cdot' : formatNumber(meanTime, 3)}`;
      break;
    case 'fundamental':
      header = `\\mathbf{n}_{\\text{${startName}}} = \\big((\\mathbf{I} - \\mathbf{Q})^{-1}\\big)_{\\text{${startName}}} = ${tuple(exactN)},\\qquad \\text{visitas promedio: } ${tuple(meanVisits)}`;
      break;
  }

  if (!analysis || transient.length === 0) {
    return (
      <VizFrame
        title={title}
        description="La cadena no es absorbente: algún estado nunca llega a un estado absorbente."
      >
        <p className={styles.caption}>
          La cadena no es absorbente: algún estado nunca llega a un estado absorbente.
        </p>
      </VizFrame>
    );
  }

  const matrices: { name: string; matrix: number[][]; rows: string[]; highlightRow?: boolean }[] =
    [];
  if (view === 'masa') {
    matrices.push(
      { name: 'Q', matrix: analysis.q, rows: transientNames },
      { name: 'R', matrix: analysis.r, rows: transientNames },
    );
  } else if (view === 'probabilidades') {
    matrices.push(
      { name: 'N', matrix: analysis.n, rows: transientNames, highlightRow: true },
      { name: 'R', matrix: analysis.r, rows: transientNames },
      { name: 'B = NR', matrix: analysis.b, rows: transientNames, highlightRow: true },
    );
  } else if (view === 'tiempos') {
    matrices.push(
      { name: 'N', matrix: analysis.n, rows: transientNames, highlightRow: true },
      {
        name: 't = N1',
        matrix: analysis.t.map((v) => [v]),
        rows: transientNames,
        highlightRow: true,
      },
    );
  } else {
    const iMinusQ = analysis.q.map((r, a) => r.map((v, b) => (a === b ? 1 : 0) - v));
    matrices.push(
      { name: 'I - Q', matrix: iMinusQ, rows: transientNames },
      { name: 'N', matrix: analysis.n, rows: transientNames, highlightRow: true },
    );
  }

  const maxTime = Math.max(5, ...sim.times.slice(-2000));
  const binWidth = Math.max(1, Math.ceil(maxTime / 40));
  const bins = new Array<number>(Math.ceil((maxTime + 1) / binWidth)).fill(0);
  for (const t of sim.times)
    bins[Math.floor(t / binWidth)] = (bins[Math.floor(t / binWidth)] ?? 0) + 1;
  const binShare = bins.map((b) => b / Math.max(1, sim.times.length) / binWidth);

  const description =
    `Corridas terminadas: ${sim.runs} de ${totalRuns}, todas desde ${startName}. ` +
    `Absorción simulada: ${absorbingNames.map((a, k) => `${a} ${formatNumber(shares[k] ?? 0, 3)}`).join(', ')}; ` +
    `exacta: ${absorbingNames.map((a, k) => `${a} ${formatNumber(exactB[k] ?? 0, 3)}`).join(', ')}. ` +
    `Tiempo medio simulado ${Number.isNaN(meanTime) ? 'indefinido' : formatNumber(meanTime, 2)}, exacto ${formatNumber(exactT, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Corridas terminadas', value: `${sim.runs} de ${totalRuns}` },
        ...absorbing.map((a, k) => ({
          label: `Absorción en ${states[a]}: simulada y exacta`,
          value: `${formatNumber(shares[k] ?? 0, 3)} y ${formatNumber(exactB[k] ?? 0, 3)}`,
          color: seriesColor(a),
        })),
        {
          label: 'Tiempo medio hasta la absorción: simulado y exacto',
          value: `${Number.isNaN(meanTime) ? '-' : formatNumber(meanTime, 2)} y ${formatNumber(exactT, 2)}`,
        },
        {
          label: 'Desviación estándar exacta de T',
          value: formatNumber(Math.sqrt(Math.max(0, analysis.tVariance[row] ?? 0)), 2),
        },
      ]}
      legend={[
        { label: 'Estado absorbente (doble anillo)', color: DATA_COLORS.text, shape: 'circle' },
        { label: 'Simulación', color: DATA_COLORS.secondary },
        { label: 'Valor exacto', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <ChainDiagram
          states={states}
          transition={transition}
          layout={layoutOf(config)}
          label={description}
          doubleRing={(i) => absorbing.includes(i)}
          nodeFilled={(i) => i === sim.current}
          nodeNote={(i) =>
            absorbing.includes(i) && view === 'probabilidades'
              ? formatNumber(shares[absorbing.indexOf(i)] ?? 0, 2)
              : i === start
                ? 'inicio'
                : undefined
          }
          tokens={[{ current: sim.current, previous: sim.previous, stepCount: sim.steps }]}
          tokenDuration={Math.min(300, 600 / (STEPS_PER_SECOND * playback.speed))}
          aspect={0.7}
          minHeight={220}
        />
        <div>
          {view === 'masa' && (
            <>
              <p className={styles.panelTitle}>Probabilidad de haber sido absorbido en n pasos</p>
              <SeriesChart
                series={[
                  ...absorbing.map((a) => ({
                    points: massPath.map((mu, n) => ({ x: n, y: mu[a] ?? 0 })),
                    color: seriesColor(a),
                  })),
                  {
                    points: massPath.map((_, n) => ({
                      x: n,
                      y:
                        sim.times.length > 0
                          ? sim.times.filter((t) => t <= n).length / sim.times.length
                          : 0,
                    })),
                    color: DATA_COLORS.secondary,
                    step: true,
                    dashed: true,
                  },
                ]}
                xDomain={[0, horizon]}
                yDomain={[0, 1]}
                label="Probabilidad de estar en cada estado absorbente después de n pasos"
                aspect={0.7}
                minHeight={200}
              />
            </>
          )}
          {view === 'probabilidades' && (
            <>
              <p className={styles.panelTitle}>{`Dónde termina la cadena desde ${startName}`}</p>
              <GroupedBars
                groups={absorbingNames}
                series={[{ values: shares, color: DATA_COLORS.secondary }]}
                references={[exactB]}
                label="Frecuencia simulada y probabilidad exacta de absorción en cada estado"
                aspect={0.7}
                minHeight={200}
              />
            </>
          )}
          {view === 'tiempos' && (
            <>
              <p className={styles.panelTitle}>
                Distribución del número de pasos hasta la absorción
              </p>
              <SeriesChart
                series={[]}
                xDomain={[0, (bins.length + 1) * binWidth]}
                yDomain={[0, Math.max(0.05, ...binShare) * 1.15]}
                label="Histograma de los tiempos de absorción con la media exacta"
                xLabel="pasos"
                aspect={0.7}
                minHeight={200}
              >
                {({ x, y }) => (
                  <g aria-hidden="true">
                    {binShare.map((h, k) => (
                      <rect
                        key={k}
                        x={x(k * binWidth)}
                        y={y(h)}
                        width={Math.max(1, x((k + 1) * binWidth) - x(k * binWidth) - 1)}
                        height={Math.max(0, y(0) - y(h))}
                        fill={DATA_COLORS.secondary}
                        fillOpacity={0.75}
                      />
                    ))}
                    <line
                      x1={x(exactT)}
                      x2={x(exactT)}
                      y1={y(0)}
                      y2={y(Math.max(0.05, ...binShare) * 1.1)}
                      stroke={DATA_COLORS.text}
                      strokeWidth={2}
                      strokeDasharray="5 4"
                    />
                    {!Number.isNaN(meanTime) && (
                      <line
                        x1={x(meanTime)}
                        x2={x(meanTime)}
                        y1={y(0)}
                        y2={y(Math.max(0.05, ...binShare) * 1.1)}
                        stroke={DATA_COLORS.primary}
                        strokeWidth={2}
                      />
                    )}
                  </g>
                )}
              </SeriesChart>
            </>
          )}
          {view === 'fundamental' && (
            <>
              <p
                className={styles.panelTitle}
              >{`Visitas promedio a cada estado transitorio desde ${startName}`}</p>
              <GroupedBars
                groups={transientNames}
                series={[{ values: meanVisits, color: DATA_COLORS.secondary }]}
                references={[exactN]}
                yMax={Math.max(1, ...exactN, ...meanVisits) * 1.2}
                format={(v) => v.toFixed(1)}
                label="Visitas promedio simuladas y esperadas a cada estado transitorio"
                aspect={0.7}
                minHeight={200}
              />
            </>
          )}
        </div>
      </div>
      <div className={styles.matrices} role="group" aria-label="Matrices de la forma canónica">
        {matrices.map((entry) => (
          <div key={entry.name} className={styles.matrixBlock}>
            <span className={styles.matrixName}>{entry.name}</span>
            <MatrixDisplay
              matrix={entry.matrix}
              label={`Matriz ${entry.name}`}
              format={fmt}
              rowLabels={
                entry.name === 'Q' || entry.name === 'I - Q' || entry.name === 'N'
                  ? entry.rows
                  : undefined
              }
              rowState={(r) => (entry.highlightRow && r === row ? 'pivot' : undefined)}
              compact={transient.length > 3}
            />
          </div>
        ))}
      </div>
    </VizFrame>
  );
}
