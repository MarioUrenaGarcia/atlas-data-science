import { useMemo } from 'react';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { f1 } from '../ConjugateLab/shared.ts';
import { GroupChart } from './GroupChart.tsx';
import styles from './HierarchyLab.module.css';
import type { HierarchyLabConfig } from './schema.ts';
import { fitHierarchy, thetaSummaries, valueRange } from './shared.ts';

/** Steps for each half of the journey: no pooling to partial, partial to complete. */
const HALF = 20;
const RATE = 6;

const STAGES = ['Sin agrupamiento', 'Agrupamiento parcial', 'Agrupamiento completo'];

/**
 * The three ways of estimating group means: each group alone, all groups as
 * one, and the hierarchical compromise. The markers travel from the separate
 * estimates to the partial pooling estimates and then to the single pooled
 * mean, while the readouts compare the three for the noisiest group.
 */
export function PoolingView({ title, config }: { title: string; config: HierarchyLabConfig }) {
  const { index, playback } = useStepTimeline({
    count: 2 * HALF,
    rate: RATE,
    labels: Array.from({ length: 2 * HALF + 1 }, (_, i) =>
      i === 0
        ? (STAGES[0] ?? '')
        : i === HALF
          ? (STAGES[1] ?? '')
          : i === 2 * HALF
            ? (STAGES[2] ?? '')
            : `Transición ${i}`,
    ),
    resetKey: JSON.stringify(config),
  });
  const fit = useMemo(() => fitHierarchy(config), [config]);
  const partial = useMemo(() => thetaSummaries(fit.groups, fit.taus, fit.tauDensity), [fit]);
  const range = useMemo(() => valueRange(config), [config]);
  const pooled = fit.pooled.mean;
  const position = (j: number) => {
    const g = config.grupos[j];
    const p = partial[j]?.mean ?? 0;
    if (!g) return 0;
    if (index <= HALF) {
      const t = index / HALF;
      return g.y + (p - g.y) * t;
    }
    const t = (index - HALF) / HALF;
    return p + (pooled - p) * t;
  };
  const stage = index < HALF / 2 ? 0 : index < HALF + HALF / 2 ? 1 : 2;
  const noisiest = config.grupos.reduce(
    (best, g, j) => (g.s > (config.grupos[best]?.s ?? 0) ? j : best),
    0,
  );
  const ng = config.grupos[noisiest];

  const description =
    `${STAGES[stage] ?? ''}. ` +
    config.grupos.map((g, j) => `${g.nombre}: ${f1(position(j))}`).join('; ') +
    `. Media agrupada ${f1(pooled)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Etapa', value: STAGES[stage] ?? '' },
        { label: `${ng?.nombre ?? ''}: sin agrupar`, value: ng ? `${f1(ng.y)} ± ${f1(ng.s)}` : '' },
        {
          label: `${ng?.nombre ?? ''}: parcial`,
          value: `${f1(partial[noisiest]?.mean ?? 0)} ± ${f1(partial[noisiest]?.sd ?? 0)}`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'Todos: agrupamiento completo',
          value: `${f1(pooled)} ± ${f1(fit.pooled.se)}`,
          color: DATA_COLORS.highlight,
        },
        { label: 'E[τ | y]', value: f1(fit.tauMean) },
      ]}
      legend={[
        {
          label: 'Estimación sin agrupar y ± 2 errores',
          color: DATA_COLORS.neutral,
          shape: 'ring',
        },
        { label: 'Estimación en la etapa actual', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Media agrupada', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Las tres estimaciones de cada grupo',
        columns: ['grupo', 'sin agrupar', 'parcial', 'completo'],
        rows: config.grupos.map((g, j) => [
          g.nombre,
          f1(g.y),
          f1(partial[j]?.mean ?? 0),
          f1(pooled),
        ]),
      }}
    >
      <FormulaLine
        tex={
          stage === 0
            ? '\\hat{\\theta}_j = y_j \\quad (\\tau = \\infty)'
            : stage === 1
              ? `\\hat{\\theta}_j = \\mathbb{E}[\\theta_j \\mid y] \\quad (\\tau \\text{ estimado},\\ \\mathbb{E}[\\tau \\mid y] = ${f1(fit.tauMean)})`
              : `\\hat{\\theta}_j = \\bar{y}_{\\text{pond}} = ${f1(pooled)} \\quad (\\tau = 0)`
        }
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <GroupChart
        label={description}
        rows={config.grupos.map((g, j) => ({
          name: g.nombre,
          y: g.y,
          s: g.s,
          marks: [{ value: position(j), color: DATA_COLORS.primary, label: 'actual' }],
        }))}
        range={range}
        xLabel={config.eje}
        references={[{ value: pooled, color: DATA_COLORS.highlight, label: 'pooled' }]}
      />
      <p className={styles.caption}>
        Círculo hueco: dato de cada grupo con ± 2 errores estándar. Punto azul: estimación en la
        etapa actual; viaja del dato a la estimación jerárquica y luego a la media agrupada (línea
        ámbar).
      </p>
    </VizFrame>
  );
}
