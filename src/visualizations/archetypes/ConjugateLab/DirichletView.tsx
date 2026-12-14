import { useMemo } from 'react';
import { beta } from '../../../lib/distributions/index.ts';
import { seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { Scene, sceneFont, Shirt } from '../../core/illustrations/index.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ConjugateLab.module.css';
import type { ConjugateLabConfig } from './schema.ts';
import { centralInterval, densityTop, f3, fHyper, stepRate } from './shared.ts';

type DirichletConfig = Extract<ConjugateLabConfig, { modo: 'dirichlet' }>;

const WIDTH = 640;
const HEIGHT = 116;
const FLOOR = 96;
const VISIBLE = 10;
const SLOT = 56;
const FIRST_X = 50;
const RANGE: [number, number] = [0, 1];

function countsAfter(data: readonly number[], k: number, categories: number): number[] {
  const counts = Array.from({ length: categories }, () => 0);
  for (const value of data.slice(0, k)) counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}

/**
 * Dirichlet-multinomial updating: each observed category adds 1 to its
 * concentration. The chart draws the marginal posterior of every category
 * probability, a Beta(alpha_j, alpha_0 - alpha_j), in the category color.
 */
export function DirichletView({ title, config }: { title: string; config: DirichletConfig }) {
  const n = config.datos.length;
  const m = config.alphas.length;
  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: stepRate(n),
    labels: config.datos.map((c, i) => `Venta ${i + 1}: ${config.categorias[c] ?? ''}`),
    resetKey: JSON.stringify(config),
  });

  const yMax = useMemo(() => {
    const functions: ((x: number) => number)[] = [];
    for (let step = 0; step <= n; step += 1) {
      const counts = countsAfter(config.datos, step, m);
      const alphas = config.alphas.map((a, j) => a + (counts[j] ?? 0));
      const total = alphas.reduce((s, a) => s + a, 0);
      for (const a of alphas) {
        const d = beta(a, total - a);
        functions.push((x) => d.pdf(x));
      }
    }
    return densityTop(functions, RANGE);
  }, [config, n, m]);

  const counts = countsAfter(config.datos, k, m);
  const alphas = config.alphas.map((a, j) => a + (counts[j] ?? 0));
  const total = alphas.reduce((s, a) => s + a, 0);
  const marginals = alphas.map((a) => beta(a, total - a));
  const means = alphas.map((a) => a / total);
  const intervals = marginals.map((d) => centralInterval(d));
  const latest = k > 0 ? config.datos[k - 1] : undefined;

  const alphaText = alphas.map(fHyper).join(', ');
  const description =
    `Prior Dirichlet(${config.alphas.map(fHyper).join(', ')}). Ventas observadas: ${k}, con conteos ` +
    config.categorias.map((c, j) => `${c} ${counts[j] ?? 0}`).join(', ') +
    `. Posterior Dirichlet(${alphaText}); medias ` +
    config.categorias.map((c, j) => `${c} ${f3(means[j] ?? 0)}`).join(', ') +
    '.';

  const first = Math.max(0, k - VISIBLE);
  const shown = config.datos.slice(first, k);
  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Ventas observadas', value: String(k) },
        { label: 'Posterior', value: `Dirichlet(${alphaText})` },
        ...config.categorias.map((c, j) => ({
          label: `P(${c}): media e intervalo 95 %`,
          value: `${f3(means[j] ?? 0)} [${f3(intervals[j]?.[0] ?? 0)}, ${f3(intervals[j]?.[1] ?? 0)}]`,
          color: seriesColor(j),
        })),
      ]}
      legend={config.categorias.map((c, j) => ({
        label: `Marginal posterior de la proporción de ${c}`,
        color: seriesColor(j),
        shape: 'line' as const,
      }))}
      description={description}
      dataTable={{
        caption: 'Concentraciones y conteos por categoría',
        columns: ['categoría', 'α a priori', 'conteo', 'α posterior', 'media posterior'],
        rows: config.categorias.map((c, j) => [
          c,
          fHyper(config.alphas[j] ?? 0),
          String(counts[j] ?? 0),
          fHyper(alphas[j] ?? 0),
          f3(means[j] ?? 0),
        ]),
      }}
    >
      <FormulaLine
        tex={`\\boldsymbol{\\alpha} + \\mathbf{n} = (${config.alphas.map(fHyper).join(', ')}) + (${counts.join(', ')}) = (${alphaText})`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <Scene
        width={WIDTH}
        height={HEIGHT}
        floor={FLOOR}
        label={
          latest === undefined
            ? 'Todavía no hay ventas'
            : `Venta ${k}: talla ${config.categorias[latest] ?? ''}`
        }
      >
        <text
          x={WIDTH / 2}
          y={20}
          textAnchor="middle"
          style={{ fontSize: sceneFont(13) }}
          fontWeight={600}
          fill="var(--color-text)"
        >
          {latest === undefined
            ? 'Antes de vender: solo el prior'
            : `Venta ${k}: talla ${config.categorias[latest] ?? ''}`}
        </text>
        {shown.map((c, i) => (
          <Shirt
            key={first + i}
            x={FIRST_X + i * SLOT}
            y={FLOOR}
            sizeLabel={config.categorias[c]}
            tone={c}
            highlighted={first + i === k - 1}
            animate
            title={`Venta ${first + i + 1}, talla ${config.categorias[c] ?? ''}`}
          />
        ))}
      </Scene>
      <FunctionPlot
        label={description}
        xDomain={RANGE}
        yDomain={[0, yMax]}
        xLabel="proporción de ventas de cada talla"
        curves={marginals.map((d, j) => ({
          f: (x: number) => d.pdf(x),
          color: seriesColor(j),
          width: j === latest ? 3.5 : 2.5,
        }))}
      >
        {({ x, y }) =>
          means.map((mean, j) => (
            <line
              key={j}
              aria-hidden="true"
              x1={x(mean)}
              x2={x(mean)}
              y1={y(0)}
              y2={y(marginals[j]?.pdf(mean) ?? 0)}
              stroke={seriesColor(j)}
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
          ))
        }
      </FunctionPlot>
      <p className={styles.caption}>
        densidad de cada proporción; el área bajo cada curva vale 1. Las proporciones suman 1, así
        que si una curva se mueve a la derecha otra se mueve a la izquierda.
      </p>
    </VizFrame>
  );
}
