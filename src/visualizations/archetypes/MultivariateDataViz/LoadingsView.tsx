import { scaleLinear } from 'd3-scale';
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { pca } from '../../../lib/multivariate/descriptive.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { MatrixDisplay } from '../../core/MatrixDisplay.tsx';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { defaultNames, formatVector, principalSample } from './data.ts';
import styles from './MultivariateDataViz.module.css';
import type { MultivariateDataConfig } from './schema.ts';

const OBSERVATIONS_PER_SECOND = 2.5;
const ASPECT = 0.7;
/** Components shown: the scores plane uses the first two. */
const SHOWN = 2;

interface ViewProps {
  title: string;
  conceptId: string;
  config: MultivariateDataConfig;
}

const fmt = (value: number) => formatNumber(value, 2);
const signed = (value: number) => (value < 0 ? `(${fmt(value)})` : fmt(value));

/**
 * Coefficients, loadings and scores of the first two components. The
 * coefficients v_jk build each score as a weighted sum of the prepared
 * variables; the loadings v_jk √λ_k are the correlations between variable and
 * component when the variables are standardized. The animation computes one
 * observation at a time: the header writes its first score term by term and
 * the point lands on the plane of scores.
 */
export function LoadingsView({ title, conceptId, config }: ViewProps) {
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const clipId = `recorte-${useId().replace(/:/g, '')}`;
  const sample = useMemo(() => principalSample(config, seed.seed, 120), [config, seed.seed]);
  const n = sample.length;
  const p = sample[0]?.length ?? 0;
  const standardize = config.estandarizar ?? true;
  const names = config.nombres ?? defaultNames(p);
  const result = useMemo(() => pca(sample, standardize), [sample, standardize]);
  const { vectors, loadings, scores, variances, mean, scale } = result;
  const [run, setRun] = useState(0);
  const [count, update] = useResettableState<number>(`${seed.seed}|${n}|${run}`, () => 1);
  const playback = usePlayback({
    step: () => update((previous) => Math.min(n, previous + 1)),
    stepMany: (steps) => update((previous) => Math.min(n, previous + steps)),
    reset: () => setRun((value) => value + 1),
    rate: OBSERVATIONS_PER_SECOND,
    done: count >= n,
  });
  const index = count - 1;
  const row = sample[index] ?? [];
  const prepared = row.map((value, j) => (value - (mean[j] ?? 0)) / (scale[j] ?? 1));
  const score = scores[index] ?? [];
  const coefficients = vectors.map((r) => r.slice(0, SHOWN));
  const loadingsShown = loadings.map((r) => r.slice(0, SHOWN));
  const terms = prepared
    .map((value, j) => `${signed(vectors[j]?.[0] ?? 0)} \\cdot ${signed(value)}`)
    .join(' + ');
  const header = `z_{${count},1} = \\sum_{j=1}^{${p}} v_{j1}\\, x^{*}_{${count} j} = ${terms} = ${fmt(score[0] ?? 0)}`;
  const reach = Math.max(3, ...scores.flatMap((r) => [Math.abs(r[0] ?? 0), Math.abs(r[1] ?? 0)]));
  const limit = Math.ceil(reach * 1.05);
  const description =
    `Observación ${count} de ${n}: valores ${standardize ? 'estandarizados' : 'centrados'} ${formatVector(prepared)}, ` +
    `puntuaciones (${fmt(score[0] ?? 0)}, ${fmt(score[1] ?? 0)}). ` +
    `Cargas de CP1: ${names.map((name, j) => `${name} ${fmt(loadings[j]?.[0] ?? 0)}`).join(', ')}. ` +
    `Cargas de CP2: ${names.map((name, j) => `${name} ${fmt(loadings[j]?.[1] ?? 0)}`).join(', ')}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={config.datos ? undefined : seed}
      readouts={[
        { label: 'Observación', value: `${count} de ${n}` },
        {
          label: standardize ? 'Valores estandarizados x*' : 'Valores centrados',
          value: formatVector(prepared),
        },
        {
          label: 'Puntuación en CP1 (z₁)',
          value: fmt(score[0] ?? 0),
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Puntuación en CP2 (z₂)',
          value: fmt(score[1] ?? 0),
          color: DATA_COLORS.highlight,
        },
        ...variances.slice(0, SHOWN).map((value, k) => ({
          label: `Varianza de las puntuaciones de CP${k + 1} (λ${k + 1})`,
          value: fmt(value),
        })),
      ]}
      legend={[
        { label: 'Puntuaciones ya calculadas', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Observación actual', color: DATA_COLORS.highlight, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.matrices}>
        <MatrixDisplay
          matrix={coefficients}
          name="V"
          label="Coeficientes de las dos primeras componentes, una fila por variable"
          format={fmt}
          rowLabels={names}
          heat={{ max: 1 }}
        />
        <MatrixDisplay
          matrix={loadingsShown}
          name="L"
          label="Cargas de las dos primeras componentes, una fila por variable"
          format={fmt}
          rowLabels={names}
          heat={{ max: Math.max(1, ...loadingsShown.flat().map(Math.abs)) }}
        />
      </div>
      <p className={styles.caption}>
        Columnas: CP1 y CP2. Cargas L = V con cada columna multiplicada por √λ.
      </p>
      <ChartSvg label={description} aspect={ASPECT} minHeight={260} maxHeight={460}>
        {(box) => {
          // Same scale on both axes, so the spread of each component compares at a glance.
          const halfHeight = limit * (box.inner.height / box.inner.width);
          const x = scaleLinear()
            .domain([-limit, limit])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear()
            .domain([-halfHeight, halfHeight])
            .range([box.inner.top + box.inner.height, box.inner.top]);
          return (
            <>
              <defs>
                <clipPath id={clipId}>
                  <rect
                    x={box.inner.left}
                    y={box.inner.top}
                    width={box.inner.width}
                    height={box.inner.height}
                  />
                </clipPath>
              </defs>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label="puntuación en CP2"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={7}
                label="puntuación en CP1"
              />
              <g aria-hidden="true" clipPath={`url(#${clipId})`}>
                {scores.slice(0, count - 1).map((r, i) => (
                  <circle
                    key={i}
                    cx={x(r[0] ?? 0)}
                    cy={y(r[1] ?? 0)}
                    r={3.5}
                    fill={DATA_COLORS.primary}
                    fillOpacity={0.5}
                  />
                ))}
                <circle
                  cx={x(score[0] ?? 0)}
                  cy={y(score[1] ?? 0)}
                  r={7}
                  fill={DATA_COLORS.highlight}
                  stroke={DATA_COLORS.text}
                  strokeWidth={1.5}
                />
              </g>
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
