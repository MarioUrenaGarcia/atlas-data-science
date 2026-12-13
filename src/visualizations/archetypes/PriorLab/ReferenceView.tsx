import { useMemo } from 'react';
import { sigmaPosterior } from '../../../lib/bayes/priors.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { densityTop, f1, f2, stepRate } from '../ConjugateLab/shared.ts';
import styles from './PriorLab.module.css';
import type { PriorLabConfig } from './schema.ts';

type ReferenceConfig = Extract<PriorLabConfig, { modo: 'referencia' }>;

const FIRST = 3;
const LEVEL = 0.95;
const RANGE_FACTOR = 4;

function sumOfSquares(xs: readonly number[]): { mean: number; ss: number } {
  const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
  return { mean, ss: xs.reduce((s, x) => s + (x - mean) ** 2, 0) };
}

/**
 * Posterior of a normal standard deviation with the mean unknown, under the
 * reference prior 1/sigma and the joint Jeffreys prior 1/sigma^2. The
 * reference prior reproduces the classical chi-square interval exactly; the
 * joint Jeffreys prior acts as one extra observation and narrows it.
 */
export function ReferenceView({ title, config }: { title: string; config: ReferenceConfig }) {
  const total = config.datos.length;
  const { index, playback } = useStepTimeline({
    count: total - FIRST,
    rate: stepRate(total),
    labels: Array.from({ length: total - FIRST + 1 }, (_, i) => `${FIRST + i} datos`),
    resetKey: JSON.stringify(config),
  });
  const n = FIRST + index;
  const seen = config.datos.slice(0, n);
  const { mean, ss } = sumOfSquares(seen);
  const s = Math.sqrt(ss / (n - 1));
  const reference = sigmaPosterior(ss, n, 1);
  const jeffreys = sigmaPosterior(ss, n, 2);
  const refInterval = reference.interval(LEVEL);
  const jefInterval = jeffreys.interval(LEVEL);

  const range = useMemo<[number, number]>(() => {
    const early = sumOfSquares(config.datos.slice(0, FIRST));
    const sd = Math.sqrt(early.ss / (FIRST - 1));
    return [0, Math.max(sd, Math.sqrt(sumOfSquares(config.datos).ss / (total - 1))) * RANGE_FACTOR];
  }, [config.datos, total]);
  const yTop = useMemo(() => {
    const final = sumOfSquares(config.datos);
    const d = sigmaPosterior(final.ss, total, 2);
    return densityTop([d.pdf], range);
  }, [config.datos, total, range]);

  const description =
    `Con ${n} datos (media ${f1(mean)} y desviación muestral ${f2(s)} ${config.unidad}), el prior de referencia 1/σ da un intervalo creíble al 95 % para σ de ` +
    `${f2(refInterval[0])} a ${f2(refInterval[1])} ${config.unidad}, igual al intervalo clásico con ${n - 1} grados de libertad. ` +
    `El prior de Jeffreys conjunto 1/σ² da de ${f2(jefInterval[0])} a ${f2(jefInterval[1])}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Datos', value: String(n) },
        { label: 'Desviación muestral s', value: `${f2(s)} ${config.unidad}` },
        {
          label: 'Referencia 1/σ: intervalo 95 %',
          value: `[${f2(refInterval[0])}, ${f2(refInterval[1])}]`,
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Intervalo clásico (χ² con n - 1)',
          value: `[${f2(refInterval[0])}, ${f2(refInterval[1])}]`,
        },
        {
          label: 'Jeffreys conjunto 1/σ²: intervalo 95 %',
          value: `[${f2(jefInterval[0])}, ${f2(jefInterval[1])}]`,
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        {
          label: 'Posterior de σ con prior de referencia 1/σ',
          color: DATA_COLORS.secondary,
          shape: 'line',
        },
        {
          label: 'Posterior de σ con prior de Jeffreys conjunto 1/σ²',
          color: DATA_COLORS.tertiary,
          shape: 'dashed',
        },
        { label: 'Intervalo clásico al 95 %', color: DATA_COLORS.secondary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Datos usados hasta ahora',
        columns: ['dato', `valor (${config.unidad})`],
        rows: seen.map((x, i) => [String(i + 1), f1(x)]),
      }}
    >
      <FormulaLine
        tex={`\\frac{S}{\\sigma^2} \\mid x \\sim \\chi^2_{${reference.degrees}}\\ (\\text{prior } 1/\\sigma),\\qquad \\chi^2_{${jeffreys.degrees}}\\ (\\text{prior } 1/\\sigma^2),\\qquad S = ${f1(ss)}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <FunctionPlot
        label={description}
        xDomain={range}
        yDomain={[0, yTop]}
        xLabel={`desviación estándar σ (${config.unidad})`}
        curves={[
          { f: reference.pdf, color: DATA_COLORS.secondary, width: 3 },
          { f: jeffreys.pdf, color: DATA_COLORS.tertiary, dashed: true, width: 2.5 },
        ]}
        background={({ x, y, box }) => (
          <rect
            aria-hidden="true"
            x={x(refInterval[0])}
            width={Math.max(
              0,
              Math.min(x(refInterval[1]), box.inner.left + box.inner.width) - x(refInterval[0]),
            )}
            y={box.inner.top}
            height={y(0) - box.inner.top}
            fill={DATA_COLORS.secondary}
            opacity={0.14}
          />
        )}
      />
      <p className={styles.caption}>
        Densidad posterior de σ; el área bajo cada curva vale 1. La franja es el intervalo clásico,
        que coincide con el creíble del prior de referencia.
      </p>
    </VizFrame>
  );
}
