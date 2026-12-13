import { useMemo } from 'react';
import { elicitBeta } from '../../../lib/bayes/priors.ts';
import { beta } from '../../../lib/distributions/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import svgStyles from '../../core/svg/svg.module.css';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { areaPoints, f2, f3 } from '../ConjugateLab/shared.ts';
import styles from './PriorLab.module.css';
import type { PriorLabConfig } from './schema.ts';

type ElicitConfig = Extract<PriorLabConfig, { modo: 'elicitacion' }>;

const UPPER_PROBABILITY = 0.9;
const RANGE: [number, number] = [0, 1];
const RATE = 4;
const Y_CAP = 12;

/**
 * Turning two statements of an expert, "the median is m" and "I am 90 % sure
 * it does not exceed q", into a Beta prior. The search is shown step by step:
 * each step keeps the median and changes the concentration until the 90th
 * percentile lands on q.
 */
export function ElicitView({ title, config }: { title: string; config: ElicitConfig }) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'mediana',
        label: 'Mediana declarada',
        symbol: 'm',
        min: 0.05,
        max: 0.9,
        step: 0.01,
        digits: 2,
        default: config.mediana,
      },
      {
        type: 'number',
        key: 'p90',
        label: 'Percentil 90 declarado',
        symbol: 'q',
        min: 0.1,
        max: 0.98,
        step: 0.01,
        digits: 2,
        default: config.p90,
      },
    ],
    [config.mediana, config.p90],
  );
  const parameters = useParameters(definitions);
  const median = (parameters.values.mediana as number | undefined) ?? config.mediana;
  const rawUpper = (parameters.values.p90 as number | undefined) ?? config.p90;
  // The 90th percentile must stay above the median; the slider is clamped instead of rejected.
  const upper = Math.max(rawUpper, Math.min(0.99, median + 0.02));
  const steps = useMemo(() => elicitBeta(median, upper, UPPER_PROBABILITY), [median, upper]);
  const { index, playback } = useStepTimeline({
    count: steps.length - 1,
    rate: RATE,
    labels: steps.map((s, i) => `Intento ${i + 1}: a + b = ${f2(s.a + s.b)}`),
    resetKey: `${median}|${upper}`,
  });
  const step = steps[index] ?? steps[0] ?? { a: 1, b: 1, upper: 0.9 };
  const d = beta(step.a, step.b);
  const pdf = (x: number) => d.pdf(x);
  const yTop = Math.min(
    Y_CAP,
    Math.max(2, ...Array.from({ length: 99 }, (_, i) => d.pdf((i + 1) / 100))) * 1.15,
  );
  const mean = step.a / (step.a + step.b);
  const reachedMedian = d.quantile(0.5);

  const description =
    `Mediana declarada ${f2(median)} y percentil 90 declarado ${f2(upper)}. Intento ${index + 1} de ${steps.length}: ` +
    `Beta(${f2(step.a)}, ${f2(step.b)}), con mediana ${f3(reachedMedian)} y percentil 90 en ${f3(step.upper)}. ` +
    `Equivale a ${f2(step.a + step.b)} observaciones previas.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: { mediana: median, p90: rawUpper } }}
      readouts={[
        {
          label: 'Prior en este intento',
          value: `Beta(${f2(step.a)}, ${f2(step.b)})`,
          color: DATA_COLORS.secondary,
        },
        { label: 'Mediana obtenida', value: f3(reachedMedian) },
        {
          label: 'Percentil 90 obtenido',
          value: `${f3(step.upper)} (objetivo ${f2(upper)})`,
          color: DATA_COLORS.highlight,
        },
        { label: 'Media del prior', value: f3(mean) },
        { label: 'Tamaño de muestra equivalente a + b', value: f2(step.a + step.b) },
      ]}
      legend={[
        { label: 'Prior beta del intento actual', color: DATA_COLORS.secondary, shape: 'line' },
        {
          label: '50 % de probabilidad bajo la mediana',
          color: DATA_COLORS.primary,
          shape: 'square',
        },
        { label: 'Percentil 90 declarado', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Intentos de la búsqueda',
        columns: ['intento', 'a', 'b', 'a + b', 'percentil 90'],
        rows: steps.map((s, i) => [String(i + 1), f2(s.a), f2(s.b), f2(s.a + s.b), f3(s.upper)]),
      }}
    >
      <FormulaLine
        tex={`\\operatorname{Beta}(${f2(step.a)},\\ ${f2(step.b)}):\\quad P(p \\le ${f2(median)}) = 0.5,\\quad P(p \\le ${f2(upper)}) = ${f3(d.cdf(upper))}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <FunctionPlot
        label={description}
        xDomain={RANGE}
        yDomain={[0, yTop]}
        xLabel="proporción p"
        curves={[{ f: pdf, color: DATA_COLORS.secondary, width: 3 }]}
        background={({ x, y }) => (
          <polygon
            aria-hidden="true"
            points={areaPoints(pdf, 0.001, median)
              .map((p) => `${x(p.x)},${y(Math.min(p.y, yTop))}`)
              .join(' ')}
            fill={DATA_COLORS.primary}
            opacity={0.18}
          />
        )}
        overlay={({ x, y, box }) => (
          <g aria-hidden="true">
            <line
              x1={x(upper)}
              x2={x(upper)}
              y1={box.inner.top}
              y2={y(0)}
              stroke={DATA_COLORS.highlight}
              strokeWidth={2}
            />
            <text
              x={x(upper) + 4}
              y={box.inner.top + 14}
              className={svgStyles.label}
              fill={DATA_COLORS.text}
            >
              {`q = ${f2(upper)}`}
            </text>
            <line
              x1={x(step.upper)}
              x2={x(step.upper)}
              y1={y(0)}
              y2={y(0) - 14}
              stroke={DATA_COLORS.secondary}
              strokeWidth={3}
            />
          </g>
        )}
      />
      <p className={styles.caption}>
        Densidad del prior; el área bajo la curva vale 1. El área sombreada es la mitad de la
        probabilidad; la marca corta sobre el eje es el percentil 90 del intento actual, que se
        acerca a la línea ámbar.
      </p>
    </VizFrame>
  );
}
