import { useMemo } from 'react';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { f1, f2 } from '../ConjugateLab/shared.ts';
import { GroupChart } from './GroupChart.tsx';
import styles from './HierarchyLab.module.css';
import type { HierarchyLabConfig } from './schema.ts';
import { estimatesAt, fitHierarchy, valueRange } from './shared.ts';

const STEPS = 40;
const RATE = 5;

/**
 * Shrinkage as a function of the between-group spread tau. The animation
 * lowers tau from a large value, where every group keeps its own estimate,
 * to zero, where every group equals the common mean; each group moves by the
 * factor B_j = s_j^2 / (s_j^2 + tau^2), so noisier groups move first.
 */
export function ShrinkageView({ title, config }: { title: string; config: HierarchyLabConfig }) {
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: RATE,
    labels: Array.from(
      { length: STEPS + 1 },
      (_, i) => `τ = ${f1(config.tauMax * (1 - i / STEPS))}`,
    ),
    resetKey: JSON.stringify(config),
  });
  const tau = config.tauMax * (1 - index / STEPS);
  const fit = useMemo(() => fitHierarchy(config), [config]);
  const current = estimatesAt(fit.groups, tau);
  const range = useMemo(() => valueRange(config), [config]);
  const traces = useMemo(
    () => fit.groups.map((_, j) => (t: number) => estimatesAt(fit.groups, t).thetas[j] ?? 0),
    [fit],
  );
  const densTop = Math.max(...fit.tauDensity);
  const scaledDensity = (t: number) => {
    const i = Math.round((t / config.tauMax) * (fit.taus.length - 1));
    const d = fit.tauDensity[Math.max(0, Math.min(fit.taus.length - 1, i))] ?? 0;
    return range[0] + ((range[1] - range[0]) * 0.25 * d) / densTop;
  };

  const description =
    `Con τ = ${f1(tau)}, la media común es ${f1(current.mu)}. ` +
    config.grupos
      .map(
        (g, j) =>
          `${g.nombre}: de ${f1(g.y)} a ${f1(current.thetas[j] ?? 0)} (factor ${f2(current.shrinkage[j] ?? 0)})`,
      )
      .join('; ') +
    `. Media posterior de τ: ${f1(fit.tauMean)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'τ actual', value: f1(tau), color: DATA_COLORS.text },
        { label: 'Media común μ dado τ', value: f1(current.mu) },
        {
          label: 'Factores de contracción Bⱼ',
          value: `${f2(Math.min(...current.shrinkage))} a ${f2(Math.max(...current.shrinkage))}`,
        },
        { label: 'E[τ | y]', value: f1(fit.tauMean), color: DATA_COLORS.neutral },
      ]}
      legend={[
        ...config.grupos.map((g, j) => ({
          label: g.nombre,
          color: seriesColor(j),
          shape: 'line' as const,
        })),
        {
          label: 'Posterior de τ (escala relativa)',
          color: DATA_COLORS.neutral,
          shape: 'dashed' as const,
        },
      ]}
      description={description}
      dataTable={{
        caption: `Estimaciones con τ = ${f1(tau)}`,
        columns: ['grupo', 'dato', 'error', 'factor Bⱼ', 'estimación contraída'],
        rows: config.grupos.map((g, j) => [
          g.nombre,
          f1(g.y),
          f1(g.s),
          f2(current.shrinkage[j] ?? 0),
          f1(current.thetas[j] ?? 0),
        ]),
      }}
    >
      <FormulaLine
        tex={`\\hat{\\theta}_j = (1 - B_j)\\,y_j + B_j\\,\\mu,\\quad B_j = \\frac{s_j^2}{s_j^2 + \\tau^2},\\quad \\tau = ${f1(tau)},\\ \\mu = ${f1(current.mu)}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>{`Estimaciones con τ = ${f1(tau)}`}</figcaption>
          <GroupChart
            label={`Estimaciones contraídas. ${description}`}
            rows={config.grupos.map((g, j) => ({
              name: g.nombre,
              y: g.y,
              s: g.s,
              marks: [
                { value: current.thetas[j] ?? g.y, color: seriesColor(j), label: 'contraída' },
              ],
            }))}
            range={range}
            xLabel={config.eje}
            references={[{ value: current.mu, color: DATA_COLORS.text, label: 'mu' }]}
          />
        </figure>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>Trayectorias de contracción</figcaption>
          <FunctionPlot
            label={`Trayectorias. ${description}`}
            xDomain={[0, config.tauMax]}
            yDomain={range}
            xLabel="desviación entre grupos τ"
            minHeight={230}
            maxHeight={320}
            curves={[
              { f: scaledDensity, color: DATA_COLORS.neutral, dashed: true, width: 1.5 },
              ...traces.map((f, j) => ({ f, color: seriesColor(j), width: 2.5 })),
            ]}
          >
            {({ x, box }) => (
              <line
                aria-hidden="true"
                x1={x(tau)}
                x2={x(tau)}
                y1={box.inner.top}
                y2={box.inner.top + box.inner.height}
                stroke={DATA_COLORS.text}
                strokeWidth={2}
              />
            )}
          </FunctionPlot>
        </figure>
      </div>
      <p className={styles.caption}>
        Izquierda: dato de cada grupo (círculo hueco) y su estimación contraída. Derecha: estimación
        de cada grupo según τ; la línea vertical oscura es el τ actual y la curva gris discontinua, la forma
        de la posterior de τ.
      </p>
    </VizFrame>
  );
}
