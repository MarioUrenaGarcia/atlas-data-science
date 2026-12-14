import { useMemo } from 'react';
import { gridPosterior } from '../../../lib/bayes/summaries.ts';
import { beta, normal } from '../../../lib/distributions/index.ts';
import { logChoose } from '../../../lib/distributions/special.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ConjugateLab.module.css';
import type { ConjugateLabConfig } from './schema.ts';
import { densityTop, f2, f3, fHyper, stepRate } from './shared.ts';

type ConjugacyConfig = Extract<ConjugateLabConfig, { modo: 'conjugados' }>;

const GRID_SIZE = 801;
const EDGE = 1e-4;
const GRID = Array.from(
  { length: GRID_SIZE },
  (_, i) => EDGE + ((1 - 2 * EDGE) * i) / (GRID_SIZE - 1),
);
const RANGE: [number, number] = [0, 1];

/** Mean and variance of logit(p) under Beta(a, b), by numerical integration on the grid. */
function logitMoments(a: number, b: number): { mean: number; sd: number } {
  const d = beta(a, b);
  const h = (GRID[1] ?? 0) - (GRID[0] ?? 0);
  let m0 = 0;
  let m1 = 0;
  let m2 = 0;
  for (const p of GRID) {
    const w = d.pdf(p) * h;
    const z = Math.log(p / (1 - p));
    m0 += w;
    m1 += w * z;
    m2 += w * z * z;
  }
  const mean = m1 / m0;
  return { mean, sd: Math.sqrt(Math.max(1e-12, m2 / m0 - mean * mean)) };
}

/** Logit-normal density: logit(p) ~ N(mean, sd^2). */
function logitNormalPdf(mean: number, sd: number): (p: number) => number {
  const z = normal(mean, sd);
  return (p) => (p <= 0 || p >= 1 ? 0 : z.pdf(Math.log(p / (1 - p))) / (p * (1 - p)));
}

/** Interpolates a grid density at p. */
function onGrid(values: readonly number[], p: number): number {
  const t = ((p - EDGE) / (1 - 2 * EDGE)) * (GRID_SIZE - 1);
  if (t < 0 || t > GRID_SIZE - 1) return 0;
  const i = Math.min(GRID_SIZE - 2, Math.floor(t));
  const u = t - i;
  return (values[i] ?? 0) * (1 - u) + (values[i + 1] ?? 0) * u;
}

/** Beta with the same mean and variance as a grid density. */
function momentBeta(values: readonly number[]): { a: number; b: number } {
  const h = (GRID[1] ?? 0) - (GRID[0] ?? 0);
  let m1 = 0;
  let m2 = 0;
  GRID.forEach((p, i) => {
    const w = (values[i] ?? 0) * h;
    m1 += w * p;
    m2 += w * p * p;
  });
  const variance = m2 - m1 * m1;
  const common = (m1 * (1 - m1)) / variance - 1;
  return { a: m1 * common, b: (1 - m1) * common };
}

function maxGap(values: readonly number[], f: (p: number) => number): number {
  let gap = 0;
  GRID.forEach((p, i) => {
    gap = Math.max(gap, Math.abs((values[i] ?? 0) - f(p)));
  });
  return gap;
}

/**
 * Why conjugacy matters: with a beta prior, the posterior computed point by
 * point on a grid coincides with the beta given by the update formula; with a
 * logit-normal prior of the same center and spread, the grid posterior is not
 * in any named family and the closest beta only approximates it.
 */
export function ConjugacyView({ title, config }: { title: string; config: ConjugacyConfig }) {
  const n = config.ensayos;
  const x = config.exitos;
  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: stepRate(n),
    resetKey: JSON.stringify(config),
  });
  const s = n === 0 ? 0 : Math.round((k * x) / n);

  const logit = useMemo(() => logitMoments(config.a, config.b), [config.a, config.b]);
  const betaPrior = useMemo(() => beta(config.a, config.b), [config.a, config.b]);
  const logitPrior = useMemo(() => logitNormalPdf(logit.mean, logit.sd), [logit]);

  const likelihood = (p: number) =>
    Math.exp(logChoose(k, s) + s * Math.log(p) + (k - s) * Math.log(1 - p));
  const conjugateGrid = gridPosterior(GRID, (p) => betaPrior.pdf(p), likelihood).posterior;
  const otherGrid = gridPosterior(GRID, logitPrior, likelihood).posterior;
  const formula = beta(config.a + s, config.b + k - s);
  const closest = momentBeta(otherGrid);
  const closestDist = beta(closest.a, closest.b);
  const conjugateGap = maxGap(conjugateGrid, (p) => formula.pdf(p));
  const otherGap = maxGap(otherGrid, (p) => closestDist.pdf(p));

  const yMax = useMemo(() => {
    const finalFormula = beta(config.a + x, config.b + n - x);
    return (
      densityTop([(p) => finalFormula.pdf(p), (p) => betaPrior.pdf(p), logitPrior], RANGE) * 1.15
    );
  }, [config.a, config.b, x, n, betaPrior, logitPrior]);

  const formulaText = `Beta(${fHyper(config.a + s)}, ${fHyper(config.b + k - s)})`;
  const description =
    `Datos: ${s} éxitos en ${k} ensayos. Con prior Beta(${fHyper(config.a)}, ${fHyper(config.b)}) la posterior ` +
    `calculada en una rejilla coincide con ${formulaText} (diferencia máxima ${conjugateGap.toFixed(3)}). ` +
    `Con prior logit-normal de centro ${f2(logit.mean)} y escala ${f2(logit.sd)} en la escala logit, la mejor beta ` +
    `por momentos, Beta(${f2(closest.a)}, ${f2(closest.b)}), difiere de la posterior hasta en ${otherGap.toFixed(3)}.`;

  const panel = (
    key: string,
    heading: string,
    prior: (p: number) => number,
    grid: readonly number[],
    closed: (p: number) => number,
  ) => (
    <figure key={key} className={styles.panel}>
      <figcaption className={styles.panelTitle}>{heading}</figcaption>
      <FunctionPlot
        label={`${heading}. ${description}`}
        xDomain={RANGE}
        yDomain={[0, yMax]}
        xLabel="proporción p"
        minHeight={200}
        maxHeight={300}
        curves={[
          { f: prior, color: DATA_COLORS.neutral, dashed: true },
          { f: (p: number) => onGrid(grid, p), color: DATA_COLORS.secondary, width: 5 },
          { f: closed, color: DATA_COLORS.highlight, dashed: true, width: 2 },
        ]}
      />
    </figure>
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Datos', value: `${s} de ${k}` },
        { label: 'Posterior conjugada', value: formulaText, color: DATA_COLORS.highlight },
        { label: 'Diferencia máxima con la rejilla (conjugado)', value: conjugateGap.toFixed(3) },
        {
          label: 'Beta más cercana (no conjugado)',
          value: `Beta(${f2(closest.a)}, ${f2(closest.b)})`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Diferencia máxima con la rejilla (no conjugado)', value: otherGap.toFixed(3) },
      ]}
      legend={[
        { label: 'Prior', color: DATA_COLORS.neutral, shape: 'dashed' },
        {
          label: 'Posterior exacta calculada en rejilla',
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
        {
          label: 'Beta de la fórmula o más cercana',
          color: DATA_COLORS.highlight,
          shape: 'dashed',
        },
      ]}
      description={description}
      dataTable={{
        caption: 'Posterior en rejilla y forma cerrada en algunos valores de p',
        columns: [
          'p',
          'rejilla (beta)',
          'fórmula beta',
          'rejilla (logit-normal)',
          'beta más cercana',
        ],
        rows: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((p) => [
          f2(p),
          f3(onGrid(conjugateGrid, p)),
          f3(formula.pdf(p)),
          f3(onGrid(otherGrid, p)),
          f3(closestDist.pdf(p)),
        ]),
      }}
    >
      <FormulaLine
        tex={`\\operatorname{Beta}(${fHyper(config.a)}, ${fHyper(config.b)}) \\times p^{${s}}(1-p)^{${k - s}} \\;\\propto\\; \\operatorname{Beta}(${fHyper(config.a + s)}, ${fHyper(config.b + k - s)})`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        {panel(
          'conjugado',
          `Prior beta (conjugado): diferencia ${conjugateGap.toFixed(3)}`,
          (p) => betaPrior.pdf(p),
          conjugateGrid,
          (p) => formula.pdf(p),
        )}
        {panel(
          'otro',
          `Prior logit-normal (no conjugado): diferencia ${otherGap.toFixed(3)}`,
          logitPrior,
          otherGrid,
          (p) => closestDist.pdf(p),
        )}
      </div>
      <p className={styles.caption}>
        densidad de p; el área bajo cada curva vale 1. Con el prior conjugado la línea gruesa y la
        punteada son la misma curva; con el otro prior solo se parecen.
      </p>
    </VizFrame>
  );
}
