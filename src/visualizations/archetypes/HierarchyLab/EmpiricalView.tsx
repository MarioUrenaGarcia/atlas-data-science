import { useMemo } from 'react';
import { muGivenTau, partialPooling } from '../../../lib/bayes/hierarchical.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { f1, f2 } from '../ConjugateLab/shared.ts';
import { GroupChart } from './GroupChart.tsx';
import styles from './HierarchyLab.module.css';
import type { HierarchyLabConfig } from './schema.ts';
import { fitHierarchy, profileLogLik, thetaSummaries, valueRange } from './shared.ts';

const STEPS = 40;
const RATE = 6;
const Z95 = 1.959963984540054;

/**
 * Empirical Bayes estimates tau by maximizing the marginal likelihood of
 * the group estimates and then treats it as known. A marker scans the tau
 * axis to find the maximum; the resulting estimates are compared with full
 * Bayes, whose intervals also carry the uncertainty about tau and mu.
 */
export function EmpiricalView({ title, config }: { title: string; config: HierarchyLabConfig }) {
  const fit = useMemo(() => fitHierarchy(config), [config]);
  const loglik = useMemo(() => fit.taus.map((t) => profileLogLik(fit.groups, t)), [fit]);
  const best = loglik.indexOf(Math.max(...loglik));
  const tauHat = fit.taus[best] ?? 0;
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: RATE,
    labels: Array.from({ length: STEPS + 1 }, (_, i) => `τ = ${f1((config.tauMax * i) / STEPS)}`),
    resetKey: JSON.stringify(config),
  });
  const scanTau = (config.tauMax * index) / STEPS;
  const scanned = fit.taus.filter((t) => t <= scanTau + 1e-9);
  const scannedBest = scanned.reduce(
    (b, t) => (profileLogLik(fit.groups, t) > profileLogLik(fit.groups, b) ? t : b),
    0,
  );
  const done = index === STEPS;
  const eb = useMemo(() => {
    const { mean: mu } = muGivenTau(fit.groups, tauHat);
    return { mu, estimates: partialPooling(fit.groups, mu, tauHat) };
  }, [fit, tauHat]);
  const full = useMemo(() => thetaSummaries(fit.groups, fit.taus, fit.tauDensity), [fit]);
  const range = useMemo(() => valueRange(config), [config]);
  const maxLog = Math.max(...loglik);
  const relLik = (t: number) => {
    const i = Math.round((t / config.tauMax) * (fit.taus.length - 1));
    return Math.exp((loglik[Math.max(0, Math.min(fit.taus.length - 1, i))] ?? maxLog) - maxLog);
  };
  const widest = full.reduce((b, s, j) => (s.sd > (full[b]?.sd ?? 0) ? j : b), 0);
  const wg = config.grupos[widest];

  const description =
    `Búsqueda hasta τ = ${f1(scanTau)}; mejor hasta ahora ${f1(scannedBest)}. ` +
    (done
      ? `Bayes empírico: τ̂ = ${f1(tauHat)} y μ̂ = ${f1(eb.mu)}. Bayes completo: E[τ | y] = ${f1(fit.tauMean)}. ` +
        `Para ${wg?.nombre ?? ''}, intervalo al 95 % de Bayes empírico ±${f1(Z95 * (eb.estimates[widest]?.sd ?? 0))} y de Bayes completo ±${f1(Z95 * (full[widest]?.sd ?? 0))}.`
      : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'τ explorado', value: f1(scanTau), color: DATA_COLORS.highlight },
        { label: 'Máximo hasta ahora', value: f1(scannedBest) },
        {
          label: 'τ̂ de Bayes empírico',
          value: done ? f1(tauHat) : 'buscando',
          color: DATA_COLORS.secondary,
        },
        {
          label: 'E[τ | y] con Bayes completo',
          value: f1(fit.tauMean),
          color: DATA_COLORS.primary,
        },
        {
          label: `${wg?.nombre ?? ''}: semiancho 95 % (empírico / completo)`,
          value: `${f1(Z95 * (eb.estimates[widest]?.sd ?? 0))} / ${f1(Z95 * (full[widest]?.sd ?? 0))}`,
        },
      ]}
      legend={[
        {
          label: 'Verosimilitud marginal relativa de τ',
          color: DATA_COLORS.neutral,
          shape: 'line',
        },
        { label: 'Estimación de Bayes empírico', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Estimación de Bayes completo', color: DATA_COLORS.primary, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Estimaciones por grupo',
        columns: [
          'grupo',
          'dato',
          'Bayes empírico',
          'desv. empírico',
          'Bayes completo',
          'desv. completo',
        ],
        rows: config.grupos.map((g, j) => [
          g.nombre,
          f1(g.y),
          f1(eb.estimates[j]?.mean ?? 0),
          f2(eb.estimates[j]?.sd ?? 0),
          f1(full[j]?.mean ?? 0),
          f2(full[j]?.sd ?? 0),
        ]),
      }}
    >
      <FormulaLine
        tex={`\\hat{\\tau} = \\arg\\max_\\tau\\, p(y \\mid \\hat{\\mu}(\\tau), \\tau)${done ? ` = ${f1(tauHat)}` : ''},\\qquad p(y \\mid \\mu, \\tau) = \\prod_j \\mathcal{N}(y_j;\\ \\mu,\\ s_j^2 + \\tau^2)`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>
            Búsqueda del τ que maximiza la verosimilitud marginal
          </figcaption>
          <FunctionPlot
            label={`Verosimilitud marginal. ${description}`}
            xDomain={[0, config.tauMax]}
            yDomain={[0, 1.1]}
            xLabel="desviación entre grupos τ"
            minHeight={220}
            maxHeight={300}
            curves={[
              {
                f: relLik,
                color: DATA_COLORS.neutral,
                width: 3,
                from: 0,
                to: Math.max(scanTau, 1e-6),
              },
            ]}
          >
            {({ x, y }) => (
              <g aria-hidden="true">
                <circle
                  cx={x(scanTau)}
                  cy={y(relLik(scanTau))}
                  r={5}
                  fill={DATA_COLORS.highlight}
                />
                <circle
                  cx={x(scannedBest)}
                  cy={y(relLik(scannedBest))}
                  r={6}
                  fill="none"
                  stroke={DATA_COLORS.secondary}
                  strokeWidth={2.5}
                />
              </g>
            )}
          </FunctionPlot>
        </figure>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>Estimaciones por grupo</figcaption>
          <GroupChart
            label={`Estimaciones. ${description}`}
            rows={config.grupos.map((g, j) => ({
              name: g.nombre,
              y: g.y,
              s: g.s,
              marks: done
                ? [
                    { value: full[j]?.mean ?? g.y, color: DATA_COLORS.primary, label: 'completo' },
                    {
                      value: eb.estimates[j]?.mean ?? g.y,
                      color: DATA_COLORS.secondary,
                      label: 'empírico',
                    },
                  ]
                : [],
            }))}
            range={range}
            xLabel={config.eje}
          />
        </figure>
      </div>
      <p className={styles.caption}>
        Izquierda: verosimilitud marginal de τ relativa a su máximo; el punto ámbar explora y el
        círculo marca el mejor valor encontrado. Derecha: al terminar, estimaciones de Bayes
        empírico y de Bayes completo.
      </p>
    </VizFrame>
  );
}
