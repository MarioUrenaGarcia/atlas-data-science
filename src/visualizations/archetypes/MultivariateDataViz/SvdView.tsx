import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { centerData, pcaSvd } from '../../../lib/multivariate/descriptive.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { MatrixDisplay } from '../../core/MatrixDisplay.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { defaultNames, principalSample } from './data.ts';
import styles from './MultivariateDataViz.module.css';
import type { MultivariateDataConfig } from './schema.ts';

const RANKS_PER_SECOND = 0.8;
/** Rows drawn as a matrix; larger samples are summarized by their first rows. */
const DEFAULT_ROWS = 8;

interface ViewProps {
  title: string;
  conceptId: string;
  config: MultivariateDataConfig;
}

const fmt = (value: number) => formatNumber(value, 2);

/**
 * Principal components through the singular value decomposition of the
 * centered data matrix X_c = U D Vᵀ. The animation adds one rank-one layer
 * d_k u_k v_kᵀ at a time: the reconstruction X_(r) approaches X_c, and the
 * squared error left over is exactly the sum of the discarded d_k², which is
 * (n - 1) times the variance of the discarded components.
 */
export function SvdView({ title, conceptId, config }: ViewProps) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const sample = useMemo(
    () => principalSample({ ...config, n: config.n ?? DEFAULT_ROWS }, seed.seed, DEFAULT_ROWS),
    [config, seed.seed],
  );
  const n = sample.length;
  const p = sample[0]?.length ?? 0;
  const names = config.nombres ?? defaultNames(p);
  const centered = useMemo(() => centerData(sample), [sample]);
  const { singularValues, variances, vectors, scores } = useMemo(() => pcaSvd(sample), [sample]);
  const [run, setRun] = useState(0);
  const [rank, update] = useResettableState<number>(`${seed.seed}|${n}|${run}`, () => 0);
  const playback = usePlayback({
    step: () => update((previous) => Math.min(p, previous + 1)),
    reset: () => setRun((value) => value + 1),
    rate: RANKS_PER_SECOND,
    done: rank >= p,
  });
  // X_(r) = Σ_{k≤r} d_k u_k v_kᵀ, where the scores are U D.
  const approximation = centered.map((_, i) =>
    names.map((__, j) =>
      Array.from(
        { length: rank },
        (___, k) => (scores[i]?.[k] ?? 0) * (vectors[j]?.[k] ?? 0),
      ).reduce((sum, value) => sum + value, 0),
    ),
  );
  const rawError = centered.reduce(
    (sum, row, i) =>
      sum + row.reduce((s, value, j) => s + (value - (approximation[i]?.[j] ?? 0)) ** 2, 0),
    0,
  );
  // Rounding leaves about 1e-30 after the last layer; show it as the exact zero it is.
  const error = rawError < 1e-9 * (1 + Math.abs(rawError)) ? 0 : rawError;
  const squares = singularValues.map((d) => d * d);
  const totalSquares = squares.reduce((sum, value) => sum + value, 0);
  const discarded = squares.slice(rank);
  const heat = { max: Math.max(...centered.flat().map(Math.abs), 1e-9) };
  const header =
    rank >= p
      ? `\\|\\mathbf{X}_c - \\mathbf{X}_{(${rank})}\\|_F^2 = 0\\quad(\\text{reconstrucción exacta})`
      : `\\|\\mathbf{X}_c - \\mathbf{X}_{(${rank})}\\|_F^2 = ${discarded
          .map((_, k) => `d_{${rank + k + 1}}^2`)
          .join(' + ')} = ${discarded.map(fmt).join(' + ')} = ${fmt(error)}`;
  const description =
    `Descomposición en valores singulares de ${n} observaciones centradas de ${names.join(', ')}. ` +
    `Valores singulares ${singularValues.map(fmt).join(', ')}; varianzas de las componentes ${variances.map(fmt).join(', ')}. ` +
    `Reconstrucción de rango ${rank}: error cuadrático ${fmt(error)} de ${fmt(totalSquares)}.`;
  const vt = names.map((_, k) => names.map((__, j) => vectors[j]?.[k] ?? 0));
  const d = singularValues.map((value, k) => singularValues.map((_, l) => (k === l ? value : 0)));

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={config.datos ? undefined : seed}
      readouts={[
        { label: 'Rango de la reconstrucción', value: `${rank} de ${p}` },
        ...singularValues.map((value, k) => ({
          label: `d${k + 1} y d${k + 1}² / (n - 1)`,
          value: `${fmt(value)} y ${fmt(variances[k] ?? 0)}`,
          color: k < rank ? DATA_COLORS.highlight : DATA_COLORS.muted,
        })),
        { label: 'Error cuadrático restante', value: `${fmt(error)} de ${fmt(totalSquares)}` },
        {
          label: 'Fracción reconstruida',
          value: `${formatNumber(100 * (1 - error / (totalSquares || 1)), 1)} %`,
        },
      ]}
      legend={[
        { label: 'Entrada positiva', color: 'var(--data-1)', shape: 'square' },
        { label: 'Entrada negativa', color: 'var(--data-2)', shape: 'square' },
      ]}
      description={description}
      graphic="html"
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.matrices}>
        <MatrixDisplay
          matrix={centered}
          name="Xc"
          label="Datos centrados, una fila por observación y una columna por variable"
          format={fmt}
          heat={heat}
          compact
        />
        <MatrixDisplay
          matrix={approximation}
          name={`X(${rank})`}
          label={`Reconstrucción con las ${rank} primeras componentes`}
          format={fmt}
          heat={heat}
          compact
        />
      </div>
      <p className={styles.caption}>Columnas: {names.join(', ')}.</p>
      <div className={styles.matrices}>
        <MatrixDisplay
          matrix={d}
          name="D"
          label="Valores singulares en la diagonal"
          format={fmt}
          cellState={(row, column) => (row === column && row < rank ? 'pivot' : undefined)}
          compact
        />
        <MatrixDisplay
          matrix={vt}
          name="Vᵀ"
          label="Direcciones principales, una por fila"
          format={fmt}
          rowState={(row) => (row < rank ? 'changed' : undefined)}
          heat={{ max: 1 }}
          compact
        />
      </div>
    </VizFrame>
  );
}
