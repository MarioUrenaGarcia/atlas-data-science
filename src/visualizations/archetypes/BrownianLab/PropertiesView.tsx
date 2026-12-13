import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { brownianPath, refineBrownian, signChanges } from '../../../lib/stochastic/brownian.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { LineCanvas } from '../../shared/LineCanvas.tsx';
import styles from './BrownianLab.module.css';
import type { ModeConfig } from './schema.ts';

/** Points drawn at every zoom level. */
const POINTS = 4096;
/** Each zoom shrinks the time window by this factor. */
const ZOOM = 4;
/** The window kept from the previous level has POINTS / ZOOM intervals; two refinements restore POINTS. */
const REFINEMENTS = 2;
const LEVELS_PER_SECOND = 0.8;

interface Level {
  /** Left end and width of the time window. */
  start: number;
  width: number;
  /** Values of W on POINTS + 1 equally spaced times of the window. */
  values: Float64Array;
}

/** Window of a level that holds the next zoom, centered at the target time when possible. */
function nextWindow(level: Level, center: number): { from: number; to: number } {
  const intervals = POINTS / ZOOM;
  const target = (center - level.start) / level.width;
  const middle = Math.round(target * POINTS);
  const from = Math.min(POINTS - intervals, Math.max(0, middle - intervals / 2));
  return { from, to: from + intervals };
}

interface PropertiesViewProps {
  config: ModeConfig<'propiedades'>;
  title: string;
  seed: number;
}

/**
 * Successive zooms into one Brownian path. Each zoom keeps a quarter of the
 * time window and fills in detail with Lévy's midpoint construction, so the
 * path at every scale has exactly the law of Brownian motion. Rescaled by the
 * square root of the window, every zoom looks statistically the same
 * (self-similarity), the path never becomes smooth (no derivative) and, near
 * a zero, it keeps crossing zero at every scale.
 */
export function PropertiesView({ config, title, seed: initialSeed }: PropertiesViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'centro',
        label: 'Centro del acercamiento',
        symbol: 't₀',
        min: 0,
        max: 1,
        step: 0.05,
        digits: 2,
        default: config.centro ?? 0,
      },
      {
        type: 'number',
        key: 'acercamientos',
        label: 'Acercamientos',
        symbol: 'K',
        min: 2,
        max: 7,
        step: 1,
        default: config.acercamientos ?? 6,
      },
    ],
    [config.centro, config.acercamientos],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const center = Number(values.centro);
  const zooms = Number(values.acercamientos);
  const seed = useSeed(initialSeed);

  const levels = useMemo<Level[]>(() => {
    const random = new Random(seed.seed);
    const list: Level[] = [{ start: 0, width: 1, values: brownianPath(POINTS, 1, random) }];
    for (let k = 1; k <= zooms; k += 1) {
      const previous = list[k - 1];
      if (!previous) break;
      const { from, to } = nextWindow(previous, center);
      const width = previous.width / ZOOM;
      let piece: Float64Array = previous.values.slice(from, to + 1);
      for (let r = 0; r < REFINEMENTS; r += 1) piece = refineBrownian(piece, width, random);
      list.push({ start: previous.start + (from / POINTS) * previous.width, width, values: piece });
    }
    return list;
  }, [seed.seed, zooms, center]);

  const { index, playback } = useStepTimeline({
    count: zooms,
    labels: Array.from({ length: zooms + 1 }, (_, k) =>
      k === 0
        ? 'Trayectoria en [0, 1]'
        : `Acercamiento ${k}: ventana de ${formatNumber(ZOOM ** -k, 6)}`,
    ),
    rate: LEVELS_PER_SECOND,
    resetKey: `${seed.seed}|${zooms}|${center}`,
  });
  const level = levels[index] ?? levels[0];
  const next = index < zooms ? levels[index + 1] : undefined;
  const start = level?.start ?? 0;
  const width = level?.width ?? 1;
  const path = level?.values ?? new Float64Array(POINTS + 1);
  const base = path[0] ?? 0;
  const scale = Math.sqrt(width);
  const rescaled = path.map((v) => (v - base) / scale);
  let low = Infinity;
  let high = -Infinity;
  for (const v of path) {
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  const pad = (high - low) * 0.08 + 1e-9;
  const dt = width / POINTS;
  let largestStep = 0;
  for (let i = 1; i < path.length; i += 1)
    largestStep = Math.max(largestStep, Math.abs((path[i] ?? 0) - (path[i - 1] ?? 0)));
  const quotient = largestStep / dt;
  const crossings = signChanges(path.map((v) => v - (center === 0 ? 0 : base)));
  const rescaledRange = (high - low) / scale;
  const f = (v: number, d = 3) => formatNumber(v, d);

  const header = `\\frac{W_{t_0 + w s} - W_{t_0}}{\\sqrt{w}} \\overset{d}{=} W_s, \\qquad w = 4^{-${index}} = ${f(width, 6)}, \\qquad \\sqrt{w} = ${f(scale, 4)}`;
  const description =
    `Acercamiento ${index} de ${zooms}: ventana [${f(start, 6)}, ${f(start + width, 6)}] de ancho ${f(width, 6)}. ` +
    `Reescalada por la raíz del ancho, la trayectoria tiene rango ${f(rescaledRange, 2)}, del mismo orden en todos los acercamientos. ` +
    `El mayor cociente |ΔW|/Δt en la rejilla es ${f(quotient, 0)} y la trayectoria cambia de signo ${crossings} veces en la ventana${center === 0 ? '' : ' respecto a su valor inicial'}.`;

  return (
    <VizFrame
      title={title}
      graphic="canvas"
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Acercamiento', value: `${index} de ${zooms}` },
        { label: 'Ancho de la ventana w', value: f(width, 6) },
        { label: 'Escala vertical √w', value: f(scale, 4) },
        { label: 'Rango sin reescalar', value: f(high - low, 4) },
        {
          label: 'Rango reescalado (rango / √w)',
          value: f(rescaledRange, 2),
          color: DATA_COLORS.primary,
        },
        { label: 'Mayor cociente |ΔW| / Δt', value: f(quotient, 0), color: DATA_COLORS.secondary },
        {
          label: center === 0 ? 'Cambios de signo en la ventana' : 'Cruces del valor inicial',
          value: String(crossings),
        },
      ]}
      legend={[
        { label: 'Trayectoria en la ventana actual', color: DATA_COLORS.primary, shape: 'line' },
        {
          label: 'Ventana del siguiente acercamiento',
          color: DATA_COLORS.highlight,
          shape: 'dashed',
        },
        { label: 'Misma ventana reescalada por √w', color: DATA_COLORS.tertiary, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Ventana actual, W sin reescalar</p>
          <LineCanvas
            series={[
              { values: path, x0: 0, dx: 1 / POINTS, color: DATA_COLORS.primary, width: 1.2 },
            ]}
            xDomain={[0, 1]}
            yDomain={[low - pad, high + pad]}
            vRules={
              next
                ? [
                    {
                      value: (next.start - start) / width,
                      color: DATA_COLORS.highlight,
                      dashed: true,
                    },
                    {
                      value: (next.start + next.width - start) / width,
                      color: DATA_COLORS.highlight,
                      dashed: true,
                    },
                  ]
                : []
            }
            hRules={center === 0 ? [{ value: 0, color: DATA_COLORS.muted, dashed: true }] : []}
            label={description}
            xLabel={`(t - ${f(start, 6)}) / w`}
            aspect={0.65}
          />
        </div>
        <div>
          <p className={styles.panelTitle}>Reescalada: (W(t₀ + ws) − W(t₀)) / √w</p>
          <LineCanvas
            series={[
              { values: rescaled, x0: 0, dx: 1 / POINTS, color: DATA_COLORS.tertiary, width: 1.2 },
            ]}
            xDomain={[0, 1]}
            yDomain={[-3.5, 3.5]}
            hRules={[{ value: 0, color: DATA_COLORS.muted, dashed: true }]}
            label={`La misma ventana reescalada: rango ${f(rescaledRange, 2)}.`}
            xLabel="tiempo reescalado s"
            aspect={0.65}
          />
        </div>
      </div>
    </VizFrame>
  );
}
