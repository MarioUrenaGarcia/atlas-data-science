import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { distributionPath } from '../../../lib/stochastic/markovMixing.ts';
import { statePeriod } from '../../../lib/stochastic/markovStructure.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import { ChainDiagram } from './ChainDiagram.tsx';
import { chainSelect, chosenChain, layoutOf } from './chainChoice.ts';
import styles from './MarkovAnalysis.module.css';
import type { ModeConfig } from './schema.ts';

const STEPS_PER_SECOND = 1.5;
const DEFAULT_STEPS = 24;
const POSITIVE = 1e-12;
const SHOWN_LENGTHS = 6;

function gcd(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y > 0) [x, y] = [y, x % y];
  return x;
}

interface PeriodViewProps {
  config: ModeConfig<'periodo'>;
  title: string;
}

/**
 * Starting from one state, the chain spreads over the diagram step by step.
 * The return probabilities p_ii^(n) are positive only at multiples of the
 * period, and the gcd of the lengths found so far settles on the period. In
 * a periodic chain the occupied states rotate and the distribution never
 * settles.
 */
export function PeriodView({ config, title }: PeriodViewProps) {
  const states = config.estados;
  const definitions = useMemo(
    () => [
      ...chainSelect(config),
      {
        type: 'select' as const,
        key: 'estado',
        label: 'Estado de partida i',
        default: String(config.estado ?? 0),
        options: states.map((state, index) => ({ value: String(index), label: state })),
      },
    ],
    [config, states],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string>;
  const focus = Number(values.estado ?? 0);
  const transition = useMemo(() => chosenChain(config, values.cadena), [config, values.cadena]);
  const steps = config.pasos ?? DEFAULT_STEPS;
  const path = useMemo(
    () =>
      distributionPath(
        states.map((_, i) => (i === focus ? 1 : 0)),
        transition,
        steps,
      ),
    [states, focus, transition, steps],
  );
  const period = useMemo(() => statePeriod(transition, focus), [transition, focus]);

  const [run, setRun] = useState(0);
  const [n, update] = useResettableState<number>(
    `${JSON.stringify(transition)}|${focus}|${run}`,
    () => 0,
  );
  const playback = usePlayback({
    step: () => update((value) => Math.min(steps, value + 1)),
    stepMany: (count) => update((value) => Math.min(steps, value + count)),
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: n >= steps,
  });

  const current = path[n] ?? [];
  const returns = path
    .slice(1, n + 1)
    .flatMap((mu, index) => ((mu[focus] ?? 0) > POSITIVE ? [index + 1] : []));
  const running = returns.reduce((g, length) => gcd(g, length), 0);
  const focusName = states[focus] ?? '';
  const lengthsTex =
    returns.length === 0
      ? '\\varnothing'
      : `\\{${returns.slice(0, SHOWN_LENGTHS).join(', ')}${returns.length > SHOWN_LENGTHS ? ', \\dots' : ''}\\}`;
  const header =
    returns.length === 0
      ? `\\{n \\le ${n} : p^{(n)}_{\\text{${focusName}},\\text{${focusName}}} > 0\\} = \\varnothing`
      : `d(\\text{${focusName}}) = \\operatorname{mcd}\\{n \\le ${n} : p^{(n)}_{\\text{${focusName}},\\text{${focusName}}} > 0\\} = \\operatorname{mcd}${lengthsTex} = ${running}`;

  const returnPoints = path
    .slice(1, n + 1)
    .map((mu, index) => ({ x: index + 1, y: mu[focus] ?? 0 }));
  const lines = states.map((_, j) => ({
    points: path.slice(0, n + 1).map((mu, k) => ({ x: k, y: mu[j] ?? 0 })),
    color: seriesColor(j),
    width: j === focus ? 2.5 : 1.5,
  }));
  const occupied = states.filter((_, j) => (current[j] ?? 0) > POSITIVE);
  const description =
    `Tras ${n} pasos desde ${focusName} la cadena puede estar en ${occupied.join(', ')}. ` +
    `Longitudes de regreso encontradas: ${returns.slice(0, 10).join(', ') || 'ninguna'}; ` +
    `su máximo común divisor es ${running || 'indefinido'} y el periodo de ${focusName} es ${period || 'indefinido'}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Paso n', value: String(n) },
        {
          label: `P(Xₙ = ${focusName} | X₀ = ${focusName})`,
          value: formatNumber(current[focus] ?? 0, 4),
          color: DATA_COLORS.primary,
        },
        {
          label: 'mcd de las longitudes halladas',
          value: running ? String(running) : 'sin regresos',
        },
        { label: 'Periodo', value: period > 0 ? String(period) : 'sin regreso posible' },
      ]}
      legend={[
        { label: 'Estados posibles en el paso n', color: DATA_COLORS.text, shape: 'circle' },
        { label: `Probabilidad de estar en ${focusName}`, color: DATA_COLORS.primary },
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
          nodeFilled={(j) => (current[j] ?? 0) > POSITIVE}
          nodeNote={(j) =>
            (current[j] ?? 0) > POSITIVE ? formatNumber(current[j] ?? 0, 2) : undefined
          }
          doubleRing={(j) => j === focus}
          aspect={0.75}
          minHeight={220}
        />
        <div>
          <p
            className={styles.panelTitle}
          >{`Probabilidad de regresar a ${focusName} en n pasos`}</p>
          <SeriesChart
            series={[{ points: returnPoints, color: DATA_COLORS.primary, dots: true }]}
            xDomain={[0, steps]}
            yDomain={[0, 1]}
            label={`Probabilidad de estar en ${focusName} después de n pasos`}
            aspect={0.7}
            minHeight={200}
          >
            {({ x, y }) =>
              returnPoints.map((point) => (
                <line
                  key={point.x}
                  x1={x(point.x)}
                  x2={x(point.x)}
                  y1={y(0)}
                  y2={y(point.y)}
                  stroke={point.y > POSITIVE ? DATA_COLORS.primary : DATA_COLORS.muted}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ))
            }
          </SeriesChart>
        </div>
      </div>
      <p className={styles.panelTitle}>Probabilidad de cada estado contra n</p>
      <SeriesChart
        series={lines}
        xDomain={[0, steps]}
        yDomain={[0, 1]}
        label="Probabilidad de cada estado en cada paso"
        aspect={0.3}
        minHeight={160}
      />
    </VizFrame>
  );
}
