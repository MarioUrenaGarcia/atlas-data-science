import { useMemo } from 'react';
import { flatLogitArea, logitLogLikelihood } from '../../../lib/bayes/priors.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { f2, f3 } from '../ConjugateLab/shared.ts';
import styles from './PriorLab.module.css';
import type { PriorLabConfig } from './schema.ts';

type ImproperConfig = Extract<PriorLabConfig, { modo: 'impropio' }>;

/** Half widths L of the window [-L, L], one per step. */
const STEP = 0.5;
const LIMITS = Array.from({ length: 25 }, (_, i) => STEP * (i + 1));
const MAX_LIMIT = LIMITS.at(-1) ?? 12.5;
const THETA_RANGE: [number, number] = [-MAX_LIMIT, MAX_LIMIT];
const RATE = 3;
const COLORS = [DATA_COLORS.highlight, DATA_COLORS.secondary];

/**
 * An improper prior (flat on the log-odds) gives a proper posterior only if
 * the unnormalized posterior has finite area. The window [-L, L] widens step
 * by step: for one data set the enclosed area levels off, for the other it
 * keeps growing in proportion to L.
 */
export function ImproperView({ title, config }: { title: string; config: ImproperConfig }) {
  const { index, playback } = useStepTimeline({
    count: LIMITS.length - 1,
    rate: RATE,
    labels: LIMITS.map((l) => `L = ${f2(l)}`),
    resetKey: JSON.stringify(config),
  });
  const limit = LIMITS[index] ?? STEP;
  const n = config.ensayos;
  const sets = config.exitos.map((x, j) => ({
    x,
    color: COLORS[j] ?? DATA_COLORS.primary,
    proper: x > 0 && x < n,
    kernel: (t: number) => Math.exp(logitLogLikelihood(t, x, n)),
  }));
  const areas = useMemo(
    () => config.exitos.map((x) => LIMITS.map((l) => flatLogitArea(x, n, l))),
    [config.exitos, n],
  );
  const areaTop = Math.max(...areas.flat()) * 1.1;
  const current = areas.map((a) => a[index] ?? 0);
  const kernelTop =
    Math.max(
      ...sets.map((set) =>
        Math.max(
          set.kernel(-MAX_LIMIT),
          set.kernel(MAX_LIMIT),
          set.kernel(Math.log(Math.max(set.x, 0.5) / Math.max(n - set.x, 0.5))),
        ),
      ),
    ) * 1.15;

  const areaCurve = (j: number) => (l: number) => {
    const list = areas[j] ?? [];
    const t = l / STEP - 1;
    const i = Math.max(0, Math.min(list.length - 2, Math.floor(t)));
    const u = Math.max(0, Math.min(1, t - i));
    return (list[i] ?? 0) * (1 - u) + (list[i + 1] ?? 0) * u;
  };

  const description =
    `Ventana de -${f2(limit)} a ${f2(limit)} en los log-momios. ` +
    sets
      .map(
        (set, j) =>
          `Con ${set.x} de ${n}, el área de la posterior sin normalizar es ${f3(current[j] ?? 0)}` +
          (set.proper
            ? ' y se estabiliza: la posterior existe.'
            : ' y sigue creciendo: la posterior no existe.'),
      )
      .join(' ');

  return (
    <VizFrame
      title={title}
      playback={playback}
      readouts={[
        { label: 'Ventana L', value: f2(limit) },
        ...sets.map((set, j) => ({
          label: `Área con ${set.x} de ${n}`,
          value: `${f3(current[j] ?? 0)} (${set.proper ? 'converge' : 'crece sin cota'})`,
          color: set.color,
        })),
      ]}
      legend={sets.map((set) => ({
        label: `${set.x} éxitos de ${n}: p^${set.x}(1 - p)^${n - set.x} con prior plano en θ`,
        color: set.color,
        shape: 'line' as const,
      }))}
      description={description}
      dataTable={{
        caption: 'Área encerrada según el ancho de la ventana',
        columns: ['L', ...sets.map((set) => `${set.x} de ${n}`)],
        rows: LIMITS.filter((_, i) => i % 2 === 1).map((l) => [
          f2(l),
          ...sets.map((_, j) => f3(areaCurve(j)(l))),
        ]),
      }}
    >
      <FormulaLine
        tex={`\\int_{-${f2(limit)}}^{${f2(limit)}} \\sigma(\\theta)^{x}(1 - \\sigma(\\theta))^{${n} - x}\\,d\\theta:\\quad ${sets
          .map((set, j) => `x = ${set.x} \\to ${f3(current[j] ?? 0)}`)
          .join(',\\quad ')}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>Posterior sin normalizar y ventana</figcaption>
          <FunctionPlot
            label={`Posterior sin normalizar. ${description}`}
            xDomain={THETA_RANGE}
            yDomain={[0, kernelTop]}
            xLabel="log-momios θ"
            minHeight={210}
            maxHeight={300}
            curves={sets.map((set) => ({ f: set.kernel, color: set.color, width: 3 }))}
            background={({ x, y, box }) => (
              <rect
                aria-hidden="true"
                x={x(-limit)}
                width={x(limit) - x(-limit)}
                y={box.inner.top}
                height={y(0) - box.inner.top}
                fill={DATA_COLORS.primary}
                opacity={0.12}
              />
            )}
          />
        </figure>
        <figure className={styles.panel}>
          <figcaption className={styles.panelTitle}>Área encerrada contra el ancho L</figcaption>
          <FunctionPlot
            label={`Área contra L. ${description}`}
            xDomain={[0, MAX_LIMIT]}
            yDomain={[0, areaTop]}
            xLabel="ancho de la ventana L"
            minHeight={210}
            maxHeight={300}
            curves={sets.map((set, j) => ({
              f: areaCurve(j),
              color: set.color,
              width: 3,
              from: STEP,
              to: limit,
            }))}
          >
            {({ x, y }) =>
              sets.map((set, j) => (
                <circle
                  key={set.x}
                  aria-hidden="true"
                  cx={x(limit)}
                  cy={y(current[j] ?? 0)}
                  r={5}
                  fill={set.color}
                />
              ))
            }
          </FunctionPlot>
        </figure>
      </div>
      <p className={styles.caption}>
        Izquierda: verosimilitud por un prior plano en θ, que no integra a 1; la franja azul es la
        ventana. Derecha: área bajo cada curva dentro de la ventana. Solo la curva que se aplana
        define una posterior.
      </p>
    </VizFrame>
  );
}
