import { useMemo } from 'react';
import { beta } from '../../../lib/distributions/index.ts';
import { seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { densityTop, f3, fHyper, stepRate } from '../ConjugateLab/shared.ts';
import styles from './PriorLab.module.css';
import type { PriorLabConfig } from './schema.ts';

type SensitivityConfig = Extract<PriorLabConfig, { modo: 'sensibilidad' }>;

const RANGE: [number, number] = [0, 1];
const PRIOR_CAP = 6;

/**
 * Sensitivity analysis: the same data under several reasonable priors. The
 * spread of the posterior means measures how much the conclusion depends on
 * the prior; it shrinks as data accumulate.
 */
export function SensitivityView({ title, config }: { title: string; config: SensitivityConfig }) {
  const n = config.ensayos;
  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: stepRate(n),
    resetKey: JSON.stringify(config),
  });
  const s = Math.round((k * config.exitos) / n);
  const posts = config.priors.map((p, j) => {
    const a = p.a + s;
    const b = p.b + k - s;
    const d = beta(a, b);
    return { ...p, pa: a, pb: b, d, mean: a / (a + b), color: seriesColor(j) };
  });
  const means = posts.map((p) => p.mean);
  const spread = Math.max(...means) - Math.min(...means);
  const yTop = useMemo(() => {
    const finals = config.priors.map((p) => beta(p.a + config.exitos, p.b + n - config.exitos));
    const priors = config.priors.map((p) => beta(p.a, p.b));
    return Math.max(
      densityTop(
        finals.map((d) => (x: number) => d.pdf(x)),
        [0.01, 0.99],
      ),
      Math.min(
        PRIOR_CAP,
        densityTop(
          priors.map((d) => (x: number) => d.pdf(x)),
          [0.02, 0.98],
        ),
      ),
    );
  }, [config.priors, config.exitos, n]);

  const description =
    `Datos: ${s} éxitos en ${k} ensayos. ` +
    posts
      .map(
        (p) =>
          `Con prior ${p.nombre} Beta(${fHyper(p.a)}, ${fHyper(p.b)}) la media posterior es ${f3(p.mean)}.`,
      )
      .join(' ') +
    ` Las medias posteriores difieren a lo más en ${f3(spread)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Datos', value: `${s} de ${k}` },
        ...posts.map((p) => ({
          label: `Media con prior ${p.nombre}`,
          value: f3(p.mean),
          color: p.color,
        })),
        { label: 'Diferencia máxima entre medias', value: f3(spread) },
      ]}
      legend={posts.map((p) => ({
        label: `Prior ${p.nombre} Beta(${fHyper(p.a)}, ${fHyper(p.b)}) y su posterior`,
        color: p.color,
        shape: 'line' as const,
      }))}
      description={description}
      dataTable={{
        caption: 'Posteriores bajo cada prior',
        columns: ['prior', 'media a priori', 'posterior', 'media posterior'],
        rows: posts.map((p) => [
          `${p.nombre} Beta(${fHyper(p.a)}, ${fHyper(p.b)})`,
          f3(p.a / (p.a + p.b)),
          `Beta(${fHyper(p.pa)}, ${fHyper(p.pb)})`,
          f3(p.mean),
        ]),
      }}
    >
      <FormulaLine
        tex={`\\max_j \\mathbb{E}[p \\mid x, \\text{prior}_j] - \\min_j \\mathbb{E}[p \\mid x, \\text{prior}_j] = ${f3(spread)}\\quad (${s} \\text{ de } ${k})`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <FunctionPlot
        label={description}
        xDomain={RANGE}
        yDomain={[0, yTop]}
        xLabel="proporción p"
        curves={posts.flatMap((p) => {
          const prior = beta(p.a, p.b);
          return [
            { f: (x: number) => prior.pdf(x), color: p.color, dashed: true, width: 1.5 },
            { f: (x: number) => p.d.pdf(x), color: p.color, width: 3 },
          ];
        })}
      >
        {({ x, y }) =>
          posts.map((p) => (
            <line
              key={p.nombre}
              aria-hidden="true"
              x1={x(p.mean)}
              x2={x(p.mean)}
              y1={y(0)}
              y2={y(p.d.pdf(p.mean))}
              stroke={p.color}
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
          ))
        }
      </FunctionPlot>
      <p className={styles.caption}>
        Densidad de p; el área bajo cada curva vale 1. Discontinuas: priors; continuas: posteriores
        con los mismos datos. Las líneas punteadas verticales marcan las medias posteriores.
      </p>
    </VizFrame>
  );
}
