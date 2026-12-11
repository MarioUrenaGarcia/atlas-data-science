import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { CLT_POPULATIONS, type CltPopulationId } from '../../../lib/limits/clt.ts';
import { Random } from '../../../lib/random/index.ts';
import { mean, standardDeviation } from '../../../lib/stats/index.ts';
import { Button } from '../../../components/ui/Button.tsx';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Ball, Scene, Urn } from '../../core/illustrations/index.ts';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DensityHistogram } from '../../shared/DensityHistogram.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';
import styles from './CentralLimit.module.css';
import { PopulationPanel } from './PopulationPanel.tsx';
import { useCltPopulation } from './useCltPopulation.ts';

const N_MAX = 12;
const MAX_SAMPLES = 2000;
const PHASES = 3;
/** Phases per second at 1x: a full sample takes two seconds. */
const PHASE_RATE = 1.5;
const FAST_SAMPLES = 100;
const POPULATION_BALLS = 30;
/** Pause between consecutive balls leaving the urn, in milliseconds. */
const BALL_STAGGER_MS = 70;

const SCENE = { width: 640, height: 200, floor: 172 } as const;
const URN = { x: 86, y: 172, size: 1.6 } as const;
const TRAY = { left: 200, right: 520, y: 124 } as const;
const OUT = { x: 610, y: 198 } as const;

const PHASE_LABELS = [
  'Sacar n valores de la población',
  'Promediarlos: x̄ = (x₁ + ... + xₙ) / n',
  'Anotar x̄ en el histograma',
] as const;

interface SampleSceneViewProps {
  title: string;
  population: CltPopulationId;
  populations: readonly CltPopulationId[];
  n: number;
  seed: number;
}

/**
 * The central limit theorem told as a draw from an urn: n balls with the
 * values of the population leave the urn, their average is written down and
 * travels to a histogram of averages, which fills in under the normal curve
 * N(μ, σ²/n). Every frame is a function of the step index and the seed, so
 * stepping back and forth shows the same draws.
 */
export function SampleSceneView({
  title,
  population,
  populations,
  n: initialN,
  seed: initialSeed,
}: SampleSceneViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      ...(populations.length > 1
        ? [
            {
              type: 'select' as const,
              key: 'poblacion',
              label: 'Población',
              options: populations.map((id) => ({ value: id, label: CLT_POPULATIONS[id].label })),
              default: population,
            },
          ]
        : []),
      {
        type: 'number' as const,
        key: 'n',
        label: 'Tamaño de cada muestra',
        symbol: 'n',
        min: 1,
        max: N_MAX,
        step: 1,
        default: Math.min(N_MAX, initialN),
        digits: 0,
      },
    ],
    [populations, population, initialN],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number | string | boolean>;
  const selected = (
    populations.length > 1 ? String(values.poblacion) : population
  ) as CltPopulationId;
  const n = Number(values.n);
  const { population: definition, moments } = useCltPopulation(selected, 1);
  const sigma = Math.sqrt(moments.variance);
  const standardError = sigma / Math.sqrt(n);
  const seed = useSeed(initialSeed);

  // All draws come from one generator in order, so sample k is always the same n values.
  const draws = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: MAX_SAMPLES }, () =>
      Array.from({ length: n }, () => definition.sample(random)),
    );
  }, [seed.seed, n, definition]);
  const averages = useMemo(
    () => draws.map((sample) => sample.reduce((total, value) => total + value, 0) / n),
    [draws, n],
  );

  const processKey = `${seed.seed}|${n}|${selected}`;
  const [position, setPosition] = useState({ key: processKey, index: 0 });
  const index = position.key === processKey ? position.index : 0;
  const lastIndex = MAX_SAMPLES * PHASES - 1;
  const move = (steps: number) =>
    setPosition({ key: processKey, index: Math.min(lastIndex, index + steps) });
  const playback = usePlayback({
    step: () => move(1),
    stepMany: move,
    reset: () => setPosition({ key: processKey, index: 0 }),
    rate: PHASE_RATE,
    done: index >= lastIndex,
  });

  const k = Math.floor(index / PHASES);
  const phase = index % PHASES;
  const completed = k + (phase === 2 ? 1 : 0);
  const sample = draws[k] ?? [];
  const average = averages[k] ?? Number.NaN;
  const recorded = averages.slice(0, completed);

  // Averages of a lattice population live on a lattice n times finer, so bins follow it.
  const low = moments.mean - 4 * standardError;
  const high = moments.mean + 4 * standardError;
  const domain: [number, number] = [low, high];
  const isLattice = definition.lattice;
  const latticeStep = definition.masses.step / n;
  const latticeOrigin = definition.masses.start;
  const bins = useMemo(
    () => makeBins(low, high, isLattice ? { spacing: latticeStep, origin: latticeOrigin } : null),
    [low, high, isLattice, latticeStep, latticeOrigin],
  );
  const densities = useMemo(() => binValues(recorded, bins), [recorded, bins]);
  const normalCurve = (x: number) =>
    Math.exp(-0.5 * ((x - moments.mean) / standardError) ** 2) /
    (standardError * Math.sqrt(2 * Math.PI));

  const shown = sample.map((value) => formatNumber(value, definition.lattice ? 0 : 2));
  const sumText =
    shown.length > 4
      ? `${shown.slice(0, 3).join(' + ')} + \\dots + ${shown[shown.length - 1]}`
      : shown.join(' + ');
  const header =
    phase === 0
      ? `\\text{muestra } ${k + 1}:\\quad x = (${shown.slice(0, 6).join(',\\ ')}${shown.length > 6 ? ',\\ \\dots' : ''})`
      : phase === 1
        ? `\\bar{x}_{${k + 1}} = \\frac{${sumText}}{${n}} = ${formatNumber(average, 3)}`
        : `\\text{${completed} promedios: media } ${formatNumber(mean(recorded), 3)},\\ \\text{desviación } ${formatNumber(recorded.length > 1 ? standardDeviation(recorded) : Number.NaN, 3)}\\ \\text{contra } \\sigma/\\sqrt{n} = ${formatNumber(sigma, 3)}/\\sqrt{${n}} = ${formatNumber(standardError, 3)}`;

  const spacing = (TRAY.right - TRAY.left) / Math.max(1, n);
  const ballRadius = Math.min(16, spacing * 0.42);
  const inTray = phase !== 2;

  const description =
    `${definition.label}, media ${formatNumber(moments.mean, 3)} y desviación ${formatNumber(sigma, 3)}. ` +
    `Paso ${index + 1}: ${PHASE_LABELS[phase]}. Muestra ${k + 1} de tamaño ${n}: ${shown.join(', ')}; promedio ${formatNumber(average, 3)}. ` +
    `Hay ${completed} promedios en el histograma, con media ${formatNumber(mean(recorded), 3)} y desviación ${formatNumber(recorded.length > 1 ? standardDeviation(recorded) : Number.NaN, 3)}; ` +
    `el teorema predice ${formatNumber(moments.mean, 3)} y ${formatNumber(standardError, 3)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      controls={
        <Button
          size="small"
          variant="secondary"
          onClick={() => move(FAST_SAMPLES * PHASES)}
          disabled={index >= lastIndex}
        >
          {`+${FAST_SAMPLES} muestras rápidas`}
        </Button>
      }
      readouts={[
        { label: 'Muestra actual', value: String(k + 1) },
        {
          label: 'Promedio de la muestra x̄',
          value: formatNumber(average, 3),
          color: DATA_COLORS.highlight,
        },
        { label: 'Promedios anotados', value: String(completed) },
        {
          label: 'Media de los promedios',
          value: formatNumber(mean(recorded), 3),
          color: DATA_COLORS.secondary,
        },
        { label: 'Media de la población μ', value: formatNumber(moments.mean, 3) },
        {
          label: 'Desviación de los promedios',
          value: formatNumber(recorded.length > 1 ? standardDeviation(recorded) : Number.NaN, 3),
          color: DATA_COLORS.secondary,
        },
        { label: 'Teoría σ/√n', value: formatNumber(standardError, 3) },
      ]}
      legend={[
        { label: 'Población (urna)', color: DATA_COLORS.primary },
        { label: 'Valores de la muestra actual', color: DATA_COLORS.secondary },
        { label: 'Promedio x̄ que se anota', color: DATA_COLORS.highlight },
        { label: 'Histograma de los promedios', color: DATA_COLORS.secondary },
        { label: 'Normal N(μ, σ²/n)', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Últimas muestras y sus promedios',
        columns: ['muestra', 'valores', 'promedio'],
        rows: Array.from({ length: Math.min(8, completed) }, (_, j) => {
          const s = completed - 1 - j;
          return [
            s + 1,
            (draws[s] ?? []).map((value) => formatNumber(value, 2)).join(', '),
            Number((averages[s] ?? 0).toFixed(4)),
          ];
        }),
      }}
    >
      <FormulaLine tex={header} />
      <ol className={styles.steps} aria-label="Pasos de cada muestra">
        {PHASE_LABELS.map((label, p) => (
          <li key={label} aria-current={p === phase ? 'step' : undefined}>
            {label}
          </li>
        ))}
      </ol>
      <Scene width={SCENE.width} height={SCENE.height} floor={SCENE.floor} label={description}>
        <Urn
          x={URN.x}
          y={URN.y}
          size={URN.size}
          balls={Array.from({ length: POPULATION_BALLS }, () => 0)}
          label="población"
        />
        <rect
          x={TRAY.left - 12}
          y={TRAY.y + 4}
          width={TRAY.right - TRAY.left + 24}
          height={10}
          rx={5}
          fill="var(--color-border)"
        />
        <text
          x={(TRAY.left + TRAY.right) / 2}
          y={TRAY.y + 30}
          textAnchor="middle"
          fontSize={12}
          fill="var(--color-text-muted)"
        >
          {`muestra ${k + 1} (n = ${n})`}
        </text>
        {sample.map((value, j) => (
          <Ball
            key={j}
            x={inTray ? TRAY.left + spacing * (j + 0.5) : URN.x}
            y={inTray ? TRAY.y + 4 : URN.y - 50}
            radius={ballRadius}
            tone={1}
            mark={formatNumber(value, definition.lattice ? 0 : 1)}
            animate
            delay={inTray ? j * BALL_STAGGER_MS : 0}
            opacity={inTray ? 1 : 0}
            title={`x${j + 1} = ${formatNumber(value, 3)}`}
          />
        ))}
        <Ball
          x={phase === 2 ? OUT.x : (TRAY.left + TRAY.right) / 2}
          y={phase === 2 ? OUT.y : TRAY.y - 52}
          radius={22}
          tone="highlight"
          mark={formatNumber(average, 2)}
          animate={phase !== 0}
          opacity={phase === 0 ? 0 : 1}
          title={`Promedio de la muestra ${k + 1}: ${formatNumber(average, 3)}`}
        />
        {phase === 1 && (
          <text
            x={(TRAY.left + TRAY.right) / 2 + 34}
            y={TRAY.y - 64}
            fontSize={13}
            fontWeight={600}
            fill="var(--color-text)"
          >
            x̄
          </text>
        )}
      </Scene>
      <p className={styles.panelTitle}>Población: {definition.label}</p>
      <PopulationPanel
        population={definition}
        sample={sample}
        label={`Población. ${definition.label}`}
      />
      <p className={styles.panelTitle}>
        Histograma de los {completed} promedios. Eje vertical: densidad, para que el área valga 1 y
        se compare con la normal N(μ, σ²/n).
      </p>
      <DensityHistogram
        start={bins.start}
        width={bins.width}
        densities={densities}
        curves={[{ f: normalCurve, color: DATA_COLORS.tertiary }]}
        domain={domain}
        label={description}
        axisLabel="promedio de la muestra x̄"
      />
    </VizFrame>
  );
}
