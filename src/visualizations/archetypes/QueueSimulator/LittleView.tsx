import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { singleQueue } from '../../../lib/stochastic/queueNetwork.ts';
import type { TimeKind } from '../../../lib/stochastic/serviceTimes.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { CurvePath } from '../../core/svg/CurvePath.tsx';
import { VizFrame } from '../../core/VizFrame.tsx';
import {
  kindParameter,
  lastBlockedTime,
  rateParameter,
  serversParameter,
  timeSpec,
} from './queueHelpers.ts';
import { QueueScene } from './QueueScene.tsx';
import styles from './QueueSimulator.module.css';
import { useQueueRun } from './useQueueRun.ts';

interface LittleViewProps {
  title: string;
  seed: number;
  customers: number;
  lambda?: number;
  mu?: number;
  servers?: number;
  arrivals?: TimeKind;
  service?: TimeKind;
}

/** Customers drawn as bars; beyond this the oldest rows scroll out of view. */
const MAX_ROWS = 60;
/** Slower than the other views so that each bar can be followed as it grows. */
const ARRIVALS_SHOWN_PER_SECOND = 1.2;

/**
 * Little's law as an accounting identity: each customer is a bar from
 * arrival to departure, N(t) counts the bars that cross time t, and the area
 * under N(t) equals the total length of the bars.
 */
export function LittleView({ title, seed, customers, ...config }: LittleViewProps) {
  const definitions = useMemo(
    () => [
      kindParameter('llegadas', config.arrivals, 'M'),
      kindParameter('servicio', config.service, 'M'),
      serversParameter(config.servers, 1, 6),
      rateParameter('lambda', config.lambda, 0.5),
      rateParameter('mu', config.mu, 0.7),
    ],
    [config.arrivals, config.service, config.servers, config.lambda, config.mu],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number | string>;
  const arrivals = values.llegadas as TimeKind;
  const service = values.servicio as TimeKind;
  const servers = Number(values.servidores);
  const lambda = Number(values.lambda);
  const mu = Number(values.mu);

  const run = useQueueRun({
    key: `${arrivals}|${service}|${servers}|${lambda}|${mu}`,
    initialSeed: seed,
    timePerSecond: ARRIVALS_SHOWN_PER_SECOND / lambda,
    build: (s) =>
      singleQueue({
        arrival: timeSpec(arrivals, 1 / lambda),
        service: timeSpec(service, 1 / mu),
        servers,
        maxArrivals: customers,
        recordLimit: customers,
        seed: s,
      }),
    isDone: (sim) => sim.finished,
  });
  const { sim } = run;
  const station = sim.stations[0];
  if (!station) return null;

  const T = sim.clock;
  const bars = [
    ...sim.records.map((r) => ({ ...r, open: false })),
    ...sim.openCustomers().map((c) => ({ ...c, departure: T, open: true })),
  ].sort((a, b) => a.id - b.id);
  const visible = bars.slice(-MAX_ROWS);
  const area = sim.areaSystem;
  const totalTime = bars.reduce((sum, b) => sum + (b.departure - b.arrival), 0);
  const completedTime = sim.sumSystemTime;
  const n = sim.entered;
  const lambdaHat = T > 0 ? n / T : 0;
  const L = T > 0 ? area / T : 0;
  const W = sim.completed > 0 ? completedTime / sim.completed : 0;
  const f = (v: number, d = 3) => formatNumber(v, d);
  const header = `\\underbrace{\\frac{1}{T}\\int_0^T N(t)\\,dt}_{L} = \\frac{${f(area, 2)}}{${f(T, 2)}} = ${f(L)},\\qquad \\underbrace{\\frac{n}{T}}_{\\lambda}\\cdot\\underbrace{\\frac{1}{n}\\sum_{i} W_i}_{W} = ${f(lambdaHat)} \\cdot ${f(n > 0 ? totalTime / n : 0)} = ${f(n > 0 ? lambdaHat * (totalTime / n) : 0)}`;
  const description =
    `${n} clientes han entrado hasta el tiempo ${f(T, 1)}; ${sim.completed} ya salieron. ` +
    `Área bajo N(t) ${f(area, 2)}, suma de los tiempos en el sistema ${f(totalTime, 2)}. ` +
    `L estimado ${f(L, 3)} y lambda por W ${f(lambdaHat * (n > 0 ? totalTime / n : 0), 3)}.`;
  const firstId = visible[0]?.id ?? 0;
  const pathPoints = [...sim.path.map((p) => ({ x: p.t, y: p.n })), { x: T, y: sim.inSystem }];
  const xMax = Math.max(1, T);
  const nMax = Math.max(3, ...sim.path.map((p) => p.n));

  return (
    <VizFrame
      title={title}
      playback={run.playback}
      seed={run.seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tiempo observado T', value: f(T, 2) },
        { label: 'Clientes que entraron n', value: String(n) },
        { label: 'Área bajo N(t)', value: f(area, 3), color: DATA_COLORS.primary },
        {
          label: 'Suma de tiempos en el sistema',
          value: f(totalTime, 3),
          color: DATA_COLORS.secondary,
        },
        { label: 'L = área / T', value: f(L, 3) },
        { label: 'λ = n / T', value: f(lambdaHat, 3) },
        { label: 'W de los que ya salieron', value: f(W, 3) },
        {
          label: 'λ W (con todos los tiempos)',
          value: f(n > 0 ? lambdaHat * (totalTime / n) : 0, 3),
        },
      ]}
      legend={[
        { label: 'Espera en la fila', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Servicio', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'N(t) y su área', color: DATA_COLORS.primary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <QueueScene
        station={station}
        servers={servers}
        capacity={Number.POSITIVE_INFINITY}
        clock={T}
        lastBlocked={lastBlockedTime(sim)}
        flash={0}
        label={description}
        showIds
      />
      <p className={styles.panelTitle}>Cada cliente es una barra de su llegada a su salida</p>
      <ChartSvg
        label="Barras horizontales: intervalo que cada cliente pasa en el sistema, con la espera y el servicio en colores distintos."
        aspect={0.42}
        minHeight={200}
        maxHeight={340}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0, xMax])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const rows = Math.max(visible.length, 10);
          const y = scaleLinear()
            .domain([firstId - 0.5, firstId + rows - 0.5])
            .range([box.inner.top, box.inner.top + box.inner.height]);
          const thickness = Math.max(2, Math.min(12, box.inner.height / rows - 2));
          return (
            <>
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                gridLength={box.inner.height}
                ticks={6}
                label="tiempo"
              />
              <text
                aria-hidden="true"
                className={styles.sceneText}
                transform={`translate(${box.inner.left - 14},${box.inner.top + box.inner.height / 2}) rotate(-90)`}
                textAnchor="middle"
              >
                clientes en orden de llegada
              </text>
              <g aria-hidden="true">
                {visible.map((b) => {
                  const start = Number.isNaN(b.start) ? b.departure : b.start;
                  const row = y(b.id) - thickness / 2;
                  return (
                    <g key={b.id}>
                      <rect
                        x={x(b.arrival)}
                        y={row}
                        width={Math.max(0, x(start) - x(b.arrival))}
                        height={thickness}
                        fill={DATA_COLORS.primary}
                        fillOpacity={0.55}
                      />
                      <rect
                        x={x(start)}
                        y={row}
                        width={Math.max(0.5, x(b.departure) - x(start))}
                        height={thickness}
                        fill={DATA_COLORS.secondary}
                        fillOpacity={b.open ? 0.5 : 0.85}
                      />
                    </g>
                  );
                })}
              </g>
            </>
          );
        }}
      </ChartSvg>
      <p className={styles.panelTitle}>N(t): barras que cruzan cada instante</p>
      <ChartSvg
        label={`Número en el sistema N(t) con su área sombreada, igual a ${f(area, 2)}.`}
        aspect={0.28}
        minHeight={150}
        maxHeight={220}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([0, xMax])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([0, nMax])
            .nice()
            .range([box.inner.top + box.inner.height, box.inner.top]);
          return (
            <>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={4}
                label="N(t)"
                format={(v) => String(v)}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={6}
                label="tiempo"
              />
              <CurvePath
                points={pathPoints}
                xScale={x}
                yScale={y}
                color={DATA_COLORS.primary}
                width={1.6}
                step
                fill
                fillOpacity={0.25}
                animate={false}
              />
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
