import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { drawFrom, QueueNetwork } from '../../../lib/stochastic/queueNetwork.ts';
import { jacksonNetwork } from '../../../lib/stochastic/queues.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { GroupedBars } from '../MarkovAnalysis/GroupedBars.tsx';
import { NetworkScene } from './NetworkScene.tsx';
import { ARRIVALS_PER_SECOND, timeSpec } from './queueHelpers.ts';
import { NETWORKS } from './networks.ts';
import { NETWORK_IDS, type NetworkId } from './schema.ts';
import styles from './QueueSimulator.module.css';
import { useQueueRun } from './useQueueRun.ts';

interface JacksonViewProps {
  title: string;
  seed: number;
  customers: number;
  network?: NetworkId;
  lambda?: number;
  feedback?: number;
}

const NETWORK_LABELS: Record<NetworkId, string> = {
  tandem: 'Línea de dos estaciones',
  retroalimentacion: 'Inspección con retrabajo',
  clinica: 'Clínica con laboratorio',
};

/**
 * Open Jackson network: Poisson arrivals from outside, exponential servers and
 * probabilistic routing. The traffic equations give the total arrival rate at
 * each station, and Jackson's theorem says each station then behaves as an
 * independent M/M/c queue. The simulated time averages of each station are
 * compared with those product-form predictions.
 */
export function JacksonView({
  title,
  seed,
  customers,
  network: initialNetwork,
  lambda: initialLambda,
  feedback: initialFeedback,
}: JacksonViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(() => {
    const preset = NETWORKS[initialNetwork ?? 'tandem'];
    return [
      {
        type: 'select',
        key: 'red',
        label: 'Red',
        options: NETWORK_IDS.map((value) => ({ value, label: NETWORK_LABELS[value] })),
        default: initialNetwork ?? 'tandem',
      },
      {
        type: 'number',
        key: 'lambda',
        label: 'Llegadas externas',
        symbol: 'γ',
        min: 0.1,
        max: 2,
        step: 0.05,
        digits: 2,
        default: initialLambda ?? preset.defaultLambda,
      },
      {
        type: 'number',
        key: 'retorno',
        label: 'Probabilidad de retorno',
        symbol: 'p',
        min: 0,
        max: 0.9,
        step: 0.05,
        digits: 2,
        default: initialFeedback ?? preset.defaultReturn,
      },
    ];
  }, [initialNetwork, initialLambda, initialFeedback]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, string | number>;
  const networkId = values.red as NetworkId;
  const preset = NETWORKS[networkId];
  const gamma = Number(values.lambda);
  const p = preset.usesReturn ? Number(values.retorno) : 0;
  const routing = preset.routing(p);
  const theory = jacksonNetwork(
    preset.names.map((_, i) => ({
      external: i === 0 ? gamma : 0,
      mu: preset.mu[i] ?? 1,
      servers: preset.servers[i] ?? 1,
    })),
    routing,
  );
  const rho = theory.lambda.map(
    (rate, i) => rate / ((preset.servers[i] ?? 1) * (preset.mu[i] ?? 1)),
  );

  const run = useQueueRun({
    key: `${networkId}|${gamma}|${p}|${customers}`,
    initialSeed: seed,
    timePerSecond: ARRIVALS_PER_SECOND / gamma,
    build: (s) =>
      new QueueNetwork({
        stations: preset.names.map((_, i) => ({
          servers: preset.servers[i] ?? 1,
          capacity: Number.POSITIVE_INFINITY,
          service: drawFrom(timeSpec('M', 1 / (preset.mu[i] ?? 1))),
        })),
        arrivals: preset.names.map((_, i) => (i === 0 ? drawFrom(timeSpec('M', 1 / gamma)) : null)),
        routing,
        maxArrivals: customers,
        seed: s,
      }),
    isDone: (sim) => sim.finished,
  });
  const { sim } = run;
  const T = sim.clock;
  const share = (value: number) => (T > 0 ? value / T : 0);
  const simulatedL = sim.stations.map((station) => share(station.areaN));
  const simulatedRate = sim.stations.map((station) => share(station.arrivals));
  const f = (v: number, d = 3) => formatNumber(v, d);
  const theoryL = theory.stations.map((m) => m?.L ?? Number.NaN);

  const description =
    `${NETWORK_LABELS[networkId]} con llegadas externas a tasa ${f(gamma, 2)}` +
    (preset.usesReturn ? ` y probabilidad de retorno ${f(p, 2)}` : '') +
    `. Tiempo ${f(T, 1)}, ${sim.inSystem} clientes en la red. ` +
    preset.names
      .map(
        (name, i) =>
          `${name}: tasa total ${f(theory.lambda[i] ?? 0)}, utilización ${f(rho[i] ?? 0)}, L simulado ${f(simulatedL[i] ?? 0, 2)} y teórico ${theory.stations[i] ? f(theoryL[i] ?? 0, 2) : 'infinito'}`,
      )
      .join('; ') +
    '.';

  return (
    <VizFrame
      title={title}
      playback={run.playback}
      seed={run.seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Tiempo simulado', value: f(T, 1) },
        { label: 'Clientes en la red', value: String(sim.inSystem), color: DATA_COLORS.primary },
        ...preset.names.flatMap((name, i) => [
          {
            label: `${name}: tasa de llegada simulada y λ de las ecuaciones de tráfico`,
            value: `${f(simulatedRate[i] ?? 0)} y ${f(theory.lambda[i] ?? 0)}`,
          },
          {
            label: `${name}: L simulado y teórico (M/M/${preset.servers[i] ?? 1})`,
            value: `${f(simulatedL[i] ?? 0)} y ${theory.stations[i] ? f(theoryL[i] ?? 0) : 'infinito'}`,
            color: DATA_COLORS.secondary,
          },
        ]),
        {
          label: 'L de la red y W = L / γ',
          value: theory.stable ? `${f(theory.L)} y ${f(theory.W)}` : 'sin régimen estacionario',
        },
      ]}
      legend={[
        { label: 'Simulado', color: DATA_COLORS.secondary },
        { label: 'Teoría de Jackson', color: DATA_COLORS.primary },
      ]}
      description={description}
    >
      <FormulaLine tex={preset.header(gamma, p, theory.lambda, rho)} />
      <NetworkScene
        stations={sim.stations}
        names={preset.names}
        servers={preset.servers}
        routing={routing}
        label={description}
      />
      <p className={styles.panelTitle}>Número medio en cada estación</p>
      <GroupedBars
        groups={preset.names}
        series={[
          { values: simulatedL, color: DATA_COLORS.secondary },
          {
            values: theoryL.map((v) => (Number.isFinite(v) ? v : 0)),
            color: DATA_COLORS.primary,
          },
        ]}
        label="Número medio de clientes en cada estación, simulado y según el teorema de Jackson"
      />
    </VizFrame>
  );
}
