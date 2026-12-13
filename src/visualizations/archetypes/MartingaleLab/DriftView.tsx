import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import {
  biasedStep,
  compensator,
  ensembleMean,
  martingalePart,
} from '../../../lib/stochastic/martingales.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { MartingaleCanvas } from './MartingaleCanvas.tsx';
import styles from './MartingaleLab.module.css';
import type { ModeConfig } from './schema.ts';
import { useReveal } from './useReveal.ts';

const FAIR_TOLERANCE = 1e-9;

interface DriftViewProps {
  title: string;
  config: ModeConfig<'sub-super'>;
  seed: number;
}

function kindOf(p: number): string {
  if (Math.abs(p - 0.5) < FAIR_TOLERANCE) return 'martingala';
  return p > 0.5 ? 'submartingala' : 'supermartingala';
}

/**
 * A walk that goes up with probability p: favorable (submartingale),
 * unfavorable (supermartingale) or fair. The lower panel removes the
 * predictable drift A_n = n (2p - 1), the Doob decomposition, and what
 * remains is a martingale whose average stays flat.
 */
export function DriftView({ title, config, seed: initialSeed }: DriftViewProps) {
  const definitions = useMemo(
    () =>
      [
        {
          type: 'number' as const,
          key: 'p',
          label: 'Probabilidad de ganar cada ronda',
          symbol: 'p',
          min: 0.3,
          max: 0.7,
          step: 0.01,
          digits: 2,
          default: config.p ?? 0.55,
        },
        {
          type: 'number' as const,
          key: 'trayectorias',
          label: 'Jugadores',
          symbol: 'K',
          min: 10,
          max: 400,
          step: 10,
          default: config.trayectorias ?? 150,
        },
        {
          type: 'number' as const,
          key: 'pasos',
          label: 'Rondas',
          symbol: 'N',
          min: 10,
          max: 400,
          step: 10,
          default: config.pasos ?? 100,
        },
      ] as const,
    [config.p, config.trayectorias, config.pasos],
  );
  const parameters = useParameters(definitions);
  const { p, trayectorias: count, pasos: steps } = parameters.values;
  const seed = useSeed(initialSeed);

  const paths = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: count }, () => {
      const path = new Float64Array(steps + 1);
      for (let n = 1; n <= steps; n += 1) path[n] = biasedStep(path[n - 1] ?? 0, p, random);
      return path;
    });
  }, [seed.seed, count, steps, p]);
  const parts = useMemo(() => paths.map((path) => martingalePart(path, p)), [paths, p]);
  const average = useMemo(() => ensembleMean(paths, steps + 1), [paths, steps]);
  const partAverage = useMemo(() => ensembleMean(parts, steps + 1), [parts, steps]);
  const drift = useMemo(
    () => Float64Array.from({ length: steps + 1 }, (_, n) => compensator(n, p)),
    [steps, p],
  );
  const { revealed, playback } = useReveal(`${seed.seed}|${p}|${count}|${steps}`, steps + 1);
  const n = revealed - 1;

  const reach = Math.max(Math.abs(compensator(steps, p)) + 3 * Math.sqrt(steps), 5);
  const topDomain: [number, number] = [-reach, reach];
  const partReach = 3.2 * Math.sqrt(steps);
  const bottomDomain: [number, number] = [-partReach, partReach];

  const first = paths[0]?.[n] ?? 0;
  const firstPart = parts[0]?.[n] ?? 0;
  const a = compensator(n, p);
  const kind = kindOf(p);

  const topOverlays = useMemo(
    () => [
      { values: average, color: DATA_COLORS.highlight, width: 3 },
      { values: drift, color: DATA_COLORS.secondary, width: 2.5, dashed: true },
    ],
    [average, drift],
  );
  const bottomOverlays = useMemo(
    () => [{ values: partAverage, color: DATA_COLORS.highlight, width: 3 }],
    [partAverage],
  );
  const zero = useMemo(() => [{ value: 0, color: DATA_COLORS.muted, dashed: true }], []);

  const header = `X_{${n}} = X_0 + M_{${n}} + A_{${n}}: \\quad ${formatNumber(first, 0)} = 0 + (${formatNumber(firstPart, 2)}) + ${formatNumber(a, 2)}, \\qquad A_{${n}} = ${n}\\,(2 \\cdot ${formatNumber(p, 2)} - 1)`;
  const description =
    `Juego con probabilidad de ganar ${formatNumber(p, 2)}: el capital es una ${kind}. ` +
    `En la ronda ${n} el promedio de los capitales es ${formatNumber(average[n] ?? 0, 2)} y la tendencia predecible vale ${formatNumber(a, 2)}; ` +
    `al restarla queda una martingala con promedio ${formatNumber(partAverage[n] ?? 0, 2)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: parameters.values as Record<string, unknown> }}
      readouts={[
        { label: 'Tipo de proceso', value: kind },
        { label: 'Ronda n', value: String(n) },
        { label: 'E[Xₙ₊₁ − Xₙ | Fₙ] = 2p − 1', value: formatNumber(2 * p - 1, 2) },
        {
          label: 'Promedio de Xₙ',
          value: formatNumber(average[n] ?? 0, 2),
          color: DATA_COLORS.highlight,
        },
        { label: 'Tendencia Aₙ', value: formatNumber(a, 2), color: DATA_COLORS.secondary },
        { label: 'Promedio de Mₙ = Xₙ − Aₙ', value: formatNumber(partAverage[n] ?? 0, 2) },
      ]}
      legend={[
        { label: 'Un jugador destacado', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Promedio del conjunto', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Tendencia predecible Aₙ', color: DATA_COLORS.secondary, shape: 'dashed' },
      ]}
      description={description}
      graphic="canvas"
    >
      <FormulaLine tex={header} />
      <p className={styles.panelTitle}>Capital Xₙ ({kind})</p>
      <MartingaleCanvas
        paths={paths}
        revealed={revealed}
        horizon={steps}
        yDomain={topDomain}
        highlighted={1}
        overlays={topOverlays}
        references={zero}
        label={description}
        xLabel="ronda n"
        aspect={0.42}
      />
      <p className={styles.panelTitle}>Parte de martingala Mₙ = Xₙ − Aₙ</p>
      <MartingaleCanvas
        paths={parts}
        revealed={revealed}
        horizon={steps}
        yDomain={bottomDomain}
        highlighted={1}
        overlays={bottomOverlays}
        references={zero}
        label={`Capitales menos la tendencia. ${description}`}
        xLabel="ronda n"
        aspect={0.34}
      />
    </VizFrame>
  );
}
