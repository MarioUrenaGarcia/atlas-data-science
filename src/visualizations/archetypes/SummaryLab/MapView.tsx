import { useMemo } from 'react';
import { betaOnLogit, logit, sigmoid } from '../../../lib/bayes/priors.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { densityTop, f2, f3 } from '../ConjugateLab/shared.ts';
import type { SummaryLabConfig } from './schema.ts';
import { closedMode, familyTex, familyText, posteriorOf } from './shared.ts';
import styles from './SummaryLab.module.css';

const GOLDEN = (Math.sqrt(5) - 1) / 2;
const ITERATIONS = 18;
const RATE = 3;
const THETA_PAD = 2.5;

interface Bracket {
  lo: number;
  hi: number;
}

/** Golden section search for the maximum of f, keeping every bracket. */
function goldenBrackets(f: (x: number) => number, lo: number, hi: number): Bracket[] {
  const brackets: Bracket[] = [{ lo, hi }];
  let a = lo;
  let b = hi;
  for (let i = 0; i < ITERATIONS; i += 1) {
    const x1 = b - GOLDEN * (b - a);
    const x2 = a + GOLDEN * (b - a);
    if (f(x1) > f(x2)) b = x2;
    else a = x1;
    brackets.push({ lo: a, hi: b });
  }
  return brackets;
}

/**
 * The MAP estimate is the peak of the posterior density, and the peak moves
 * when the parameter is rewritten: the mode of p and the mode of the log-odds
 * correspond to different proportions. The median, a quantile, is the same
 * point on both scales. A golden section search narrows in on each peak.
 */
export function MapView({ title, config }: { title: string; config: SummaryLabConfig }) {
  const d = useMemo(() => posteriorOf(config), [config]);
  const thetaPdf = useMemo(() => betaOnLogit(config.a, config.b), [config.a, config.b]);
  const pRange = useMemo<[number, number]>(() => [0, Math.min(1, d.quantile(0.999) * 1.05)], [d]);
  const thetaRange = useMemo<[number, number]>(
    () => [logit(d.quantile(0.001)) - THETA_PAD / 2, logit(d.quantile(0.999)) + THETA_PAD / 2],
    [d],
  );
  const pBrackets = useMemo(() => goldenBrackets((x) => d.pdf(x), 1e-6, 1 - 1e-6), [d]);
  const thetaBrackets = useMemo(
    () => goldenBrackets(thetaPdf, thetaRange[0], thetaRange[1]),
    [thetaPdf, thetaRange],
  );
  const { index, playback } = useStepTimeline({
    count: ITERATIONS,
    rate: RATE,
    labels: Array.from({ length: ITERATIONS + 1 }, (_, i) =>
      i === 0 ? 'Intervalo de búsqueda inicial' : `Iteración ${i} de la sección dorada`,
    ),
    resetKey: JSON.stringify(config),
  });
  const pb = pBrackets[index] ?? { lo: 0, hi: 1 };
  const tb = thetaBrackets[index] ?? { lo: thetaRange[0], hi: thetaRange[1] };
  const pGuess = (pb.lo + pb.hi) / 2;
  const tGuess = (tb.lo + tb.hi) / 2;
  const mapP = closedMode(config);
  const mapTheta = config.a / (config.a + config.b);
  const median = d.quantile(0.5);

  const pTop = densityTop([(x) => d.pdf(x)], [0.002, 0.998]);
  const tTop = densityTop([thetaPdf], thetaRange);
  const description =
    `Posterior ${familyText(config)}. Búsqueda en la iteración ${index}: el máximo en la escala de p está entre ` +
    `${f3(pb.lo)} y ${f3(pb.hi)}; en la escala logit, entre ${f2(tb.lo)} y ${f2(tb.hi)} (p entre ${f3(sigmoid(tb.lo))} y ${f3(sigmoid(tb.hi))}). ` +
    `MAP en p: ${f3(mapP)}. MAP en log-momios, devuelto a p: ${f3(mapTheta)}. La mediana, ${f3(median)}, es la misma en las dos escalas.`;

  const bracketBand =
    (lo: number, hi: number) =>
    ({
      x,
      y,
      box,
    }: {
      x: (v: number) => number;
      y: (v: number) => number;
      box: { inner: { top: number } };
    }) => (
      <rect
        aria-hidden="true"
        x={x(lo)}
        width={Math.max(1, x(hi) - x(lo))}
        y={box.inner.top}
        height={y(0) - box.inner.top}
        fill={DATA_COLORS.highlight}
        opacity={0.18}
      />
    );
  const marker =
    (at: number, f: (v: number) => number, color: string) =>
    ({ x, y }: { x: (v: number) => number; y: (v: number) => number }) => (
      <line
        aria-hidden="true"
        x1={x(at)}
        x2={x(at)}
        y1={y(0)}
        y2={y(f(at))}
        stroke={color}
        strokeWidth={2}
        strokeDasharray="4 3"
      />
    );

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Posterior', value: familyText(config) },
        { label: 'Búsqueda en p (centro)', value: f3(pGuess), color: DATA_COLORS.highlight },
        { label: 'MAP en la escala de p', value: f3(mapP), color: DATA_COLORS.secondary },
        {
          label: 'Búsqueda en θ, devuelta a p',
          value: f3(sigmoid(tGuess)),
          color: DATA_COLORS.highlight,
        },
        {
          label: 'MAP en log-momios, devuelto a p',
          value: f3(mapTheta),
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'Mediana (igual en ambas escalas)',
          value: f3(median),
          color: DATA_COLORS.primary,
        },
      ]}
      legend={[
        { label: 'Densidad posterior', color: DATA_COLORS.secondary, shape: 'line' },
        {
          label: 'Intervalo que aún contiene el máximo',
          color: DATA_COLORS.highlight,
          shape: 'square',
        },
        { label: 'MAP en cada escala', color: DATA_COLORS.tertiary, shape: 'dashed' },
        { label: 'Mediana', color: DATA_COLORS.primary, shape: 'dashed' },
      ]}
      description={description}
      dataTable={{
        caption: 'Intervalos de la búsqueda del máximo',
        columns: ['iteración', 'p: desde', 'p: hasta', 'θ: desde', 'θ: hasta'],
        rows: pBrackets.map((b, i) => [
          String(i),
          f3(b.lo),
          f3(b.hi),
          f2(thetaBrackets[i]?.lo ?? 0),
          f2(thetaBrackets[i]?.hi ?? 0),
        ]),
      }}
    >
      <FormulaLine
        tex={`${familyTex(config)}:\\ \\hat{p}_{\\text{MAP}} = \\tfrac{a - 1}{a + b - 2} = ${f3(mapP)},\\qquad \\sigma(\\hat{\\theta}_{\\text{MAP}}) = \\tfrac{a}{a + b} = ${f3(mapTheta)}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>{`Escala de p: MAP = ${f3(mapP)}`}</figcaption>
          <FunctionPlot
            label={`Escala de p. ${description}`}
            xDomain={pRange}
            yDomain={[0, pTop]}
            xLabel={config.eje}
            minHeight={210}
            maxHeight={300}
            curves={[{ f: (x: number) => d.pdf(x), color: DATA_COLORS.secondary, width: 3 }]}
            background={bracketBand(pb.lo, pb.hi)}
          >
            {(scales) => (
              <>
                {marker(median, (x) => d.pdf(x), DATA_COLORS.primary)(scales)}
                {index === ITERATIONS &&
                  marker(mapP, (x) => d.pdf(x), DATA_COLORS.tertiary)(scales)}
              </>
            )}
          </FunctionPlot>
        </figure>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>
            {`Escala de los log-momios: MAP en p = ${f3(mapTheta)}`}
          </figcaption>
          <FunctionPlot
            label={`Escala logit. ${description}`}
            xDomain={thetaRange}
            yDomain={[0, tTop]}
            xLabel="log-momios θ = log(p/(1-p))"
            minHeight={210}
            maxHeight={300}
            curves={[{ f: thetaPdf, color: DATA_COLORS.secondary, width: 3 }]}
            background={bracketBand(tb.lo, tb.hi)}
          >
            {(scales) => (
              <>
                {marker(logit(median), thetaPdf, DATA_COLORS.primary)(scales)}
                {index === ITERATIONS &&
                  marker(logit(mapTheta), thetaPdf, DATA_COLORS.tertiary)(scales)}
              </>
            )}
          </FunctionPlot>
        </figure>
      </div>
      <p className={styles.caption}>
        Densidad posterior en cada escala; el área bajo cada curva vale 1. La franja ámbar se encoge
        hacia el máximo; al final se marca el MAP. La mediana queda en el mismo punto de p.
      </p>
    </VizFrame>
  );
}
