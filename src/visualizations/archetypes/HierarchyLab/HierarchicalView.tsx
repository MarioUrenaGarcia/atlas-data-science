import { useMemo } from 'react';
import { muGivenTau } from '../../../lib/bayes/hierarchical.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { f1 } from '../ConjugateLab/shared.ts';
import { GroupChart } from './GroupChart.tsx';
import styles from './HierarchyLab.module.css';
import type { HierarchyLabConfig } from './schema.ts';
import { fitHierarchy, thetaSummaries, valueRange } from './shared.ts';

const FIRST = 2;
const RATE = 1.2;

/**
 * A hierarchical model learns the spread between groups from the groups
 * themselves. Groups enter one at a time; with each one the posterior of
 * the between-group standard deviation tau sharpens and every group estimate
 * is pulled toward the common mean by an amount that depends on its own
 * standard error.
 */
export function HierarchicalView({ title, config }: { title: string; config: HierarchyLabConfig }) {
  const total = config.grupos.length;
  const { index, playback } = useStepTimeline({
    count: total - FIRST,
    rate: RATE,
    labels: Array.from(
      { length: total - FIRST + 1 },
      (_, i) => `${FIRST + i} grupos: entra ${config.grupos[FIRST + i - 1]?.nombre ?? ''}`,
    ),
    resetKey: JSON.stringify(config),
  });
  const count = FIRST + index;
  const fit = useMemo(() => fitHierarchy(config, count), [config, count]);
  const summaries = useMemo(() => thetaSummaries(fit.groups, fit.taus, fit.tauDensity), [fit]);
  const muMean = useMemo(() => {
    const h = (fit.taus[1] ?? 0) - (fit.taus[0] ?? 0);
    return fit.taus.reduce(
      (acc, t, i) => acc + muGivenTau(fit.groups, t).mean * (fit.tauDensity[i] ?? 0) * h,
      0,
    );
  }, [fit]);
  const range = useMemo(() => valueRange(config), [config]);
  const densTop = Math.max(...fit.tauDensity) * 1.15;
  const tauAt = (t: number) => {
    const i = Math.round((t / config.tauMax) * (fit.taus.length - 1));
    return fit.tauDensity[Math.max(0, Math.min(fit.taus.length - 1, i))] ?? 0;
  };
  const newest = config.grupos[count - 1];

  const description =
    `${count} grupos en el modelo. Media común estimada ${f1(muMean)}; media posterior de τ ${f1(fit.tauMean)}. ` +
    config.grupos
      .slice(0, count)
      .map(
        (g, j) =>
          `${g.nombre}: dato ${f1(g.y)}, estimación jerárquica ${f1(summaries[j]?.mean ?? 0)}`,
      )
      .join('; ') +
    '.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Grupos en el modelo', value: String(count) },
        {
          label: 'Último grupo',
          value: newest ? `${newest.nombre}: ${f1(newest.y)} ± ${f1(newest.s)}` : '',
        },
        { label: 'Media común μ', value: f1(muMean), color: DATA_COLORS.highlight },
        { label: 'E[τ | y]', value: f1(fit.tauMean), color: DATA_COLORS.secondary },
        {
          label: 'Media agrupada (τ = 0)',
          value: `${f1(fit.pooled.mean)} ± ${f1(fit.pooled.se)}`,
        },
      ]}
      legend={[
        {
          label: 'Estimación de cada grupo y ± 2 errores estándar',
          color: DATA_COLORS.neutral,
          shape: 'ring',
        },
        {
          label: 'Media posterior jerárquica de cada grupo',
          color: DATA_COLORS.primary,
          shape: 'circle',
        },
        { label: 'Media común μ', color: DATA_COLORS.highlight, shape: 'dashed' },
        { label: 'Posterior de τ', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Estimaciones por grupo',
        columns: ['grupo', 'dato yⱼ', 'error sⱼ', 'media posterior', 'desviación posterior'],
        rows: config.grupos
          .slice(0, count)
          .map((g, j) => [
            g.nombre,
            f1(g.y),
            f1(g.s),
            f1(summaries[j]?.mean ?? 0),
            f1(summaries[j]?.sd ?? 0),
          ]),
      }}
    >
      <FormulaLine
        tex={`y_j \\mid \\theta_j \\sim \\mathcal{N}(\\theta_j, s_j^2),\\quad \\theta_j \\sim \\mathcal{N}(\\mu, \\tau^2):\\quad \\mathbb{E}[\\mu \\mid y] = ${f1(muMean)},\\ \\mathbb{E}[\\tau \\mid y] = ${f1(fit.tauMean)}\\ (J = ${count})`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <GroupChart
        label={`Grupos. ${description}`}
        rows={config.grupos.slice(0, count).map((g, j) => ({
          name: g.nombre,
          y: g.y,
          s: g.s,
          marks: [
            { value: summaries[j]?.mean ?? g.y, color: DATA_COLORS.primary, label: 'jerárquica' },
          ],
        }))}
        range={range}
        xLabel={config.eje}
        references={[{ value: muMean, color: DATA_COLORS.highlight, label: 'mu' }]}
      />
      <FunctionPlot
        label={`Posterior de τ. ${description}`}
        xDomain={[0, config.tauMax]}
        yDomain={[0, densTop]}
        xLabel={`desviación entre grupos τ (${config.eje})`}
        minHeight={170}
        maxHeight={230}
        curves={[{ f: tauAt, color: DATA_COLORS.secondary, width: 3 }]}
      />
      <p className={styles.caption}>
        Arriba: círculo hueco, dato de cada grupo con su banda de ± 2 errores; punto azul,
        estimación jerárquica. Abajo: densidad posterior de τ (área 1). Un τ cercano a 0 significa
        grupos parecidos y mucha contracción.
      </p>
    </VizFrame>
  );
}
