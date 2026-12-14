import { useMemo } from 'react';
import { equalTailedInterval, highestDensityInterval } from '../../../lib/bayes/summaries.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { areaPoints, densityTop, f3 } from '../ConjugateLab/shared.ts';
import type { SummaryLabConfig } from './schema.ts';
import { familyTex, familyText, plotRange, posteriorOf } from './shared.ts';
import styles from './SummaryLab.module.css';

const STEPS = 30;
const RATE = 6;

/**
 * The highest density interval as a falling water line: a horizontal level
 * descends from the peak, and the region where the density lies above it
 * gathers more and more probability. It stops when that region holds the
 * chosen level. The result is compared with the equal-tailed interval.
 */
export function HdiView({ title, config }: { title: string; config: SummaryLabConfig }) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'nivel',
        label: 'Nivel de credibilidad',
        symbol: '1 - α',
        min: 0.5,
        max: 0.99,
        step: 0.01,
        digits: 2,
        default: config.nivel ?? 0.95,
      },
    ],
    [config.nivel],
  );
  const parameters = useParameters(definitions);
  const level = (parameters.values.nivel as number | undefined) ?? 0.95;
  const d = useMemo(() => posteriorOf(config), [config]);
  const range = useMemo(() => plotRange(config, d), [config, d]);
  const { index, playback } = useStepTimeline({
    count: STEPS,
    rate: RATE,
    labels: Array.from(
      { length: STEPS + 1 },
      (_, i) => `Probabilidad encerrada ${Math.round((100 * level * i) / STEPS)} %`,
    ),
    resetKey: `${JSON.stringify(config)}|${level}`,
  });
  const mass = (level * index) / STEPS;
  const current = useMemo<[number, number] | null>(
    () => (mass > 0 ? highestDensityInterval(d, mass) : null),
    [d, mass],
  );
  const hdi = useMemo(() => highestDensityInterval(d, level), [d, level]);
  const eti = useMemo(() => equalTailedInterval(d, level), [d, level]);
  const top = densityTop([(x) => d.pdf(x)], [range[0] + (range[1] - range[0]) * 0.002, range[1]]);
  const peak = top / 1.12;
  const waterline = current ? d.pdf(current[0]) : peak;
  const threshold = d.pdf(hdi[0]);

  const description =
    `Posterior ${familyText(config)}. Con la línea en densidad ${f3(waterline)}, la región por encima encierra ${f3(mass)} de probabilidad` +
    (current ? `, de ${f3(current[0])} a ${f3(current[1])}.` : '.') +
    ` Intervalo de máxima densidad al ${Math.round(level * 100)} %: de ${f3(hdi[0])} a ${f3(hdi[1])}, ancho ${f3(hdi[1] - hdi[0])}. ` +
    `Intervalo de colas iguales: de ${f3(eti[0])} a ${f3(eti[1])}, ancho ${f3(eti[1] - eti[0])}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: { nivel: level } }}
      readouts={[
        { label: 'Probabilidad encerrada', value: f3(mass), color: DATA_COLORS.primary },
        { label: 'Altura de la línea', value: f3(waterline), color: DATA_COLORS.highlight },
        {
          label: 'Intervalo HDI',
          value: `[${f3(hdi[0])}, ${f3(hdi[1])}] (ancho ${f3(hdi[1] - hdi[0])})`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'Colas iguales',
          value: `[${f3(eti[0])}, ${f3(eti[1])}] (ancho ${f3(eti[1] - eti[0])})`,
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Densidad en los extremos del HDI',
          value: `${f3(threshold)} y ${f3(d.pdf(hdi[1]))}`,
        },
      ]}
      legend={[
        { label: 'Densidad posterior', color: DATA_COLORS.neutral, shape: 'line' },
        { label: 'Región por encima de la línea', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Línea de densidad que baja', color: DATA_COLORS.highlight, shape: 'line' },
        { label: 'Intervalo de colas iguales', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Intervalos de máxima densidad para varios niveles',
        columns: ['nivel', 'desde', 'hasta', 'ancho', 'colas iguales: ancho'],
        rows: [0.5, 0.8, 0.9, 0.95, 0.99].map((lv) => {
          const h = highestDensityInterval(d, lv);
          const e = equalTailedInterval(d, lv);
          return [lv.toFixed(2), f3(h[0]), f3(h[1]), f3(h[1] - h[0]), f3(e[1] - e[0])];
        }),
      }}
    >
      <FormulaLine
        tex={`\\{\\theta : p(\\theta \\mid x) \\ge ${f3(waterline)}\\}\\ \\text{encierra}\\ ${f3(mass)};\\quad \\theta \\mid x \\sim ${familyTex(config)}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <FunctionPlot
        label={description}
        xDomain={range}
        yDomain={[0, top]}
        xLabel={config.eje}
        curves={[{ f: (x: number) => d.pdf(x), color: DATA_COLORS.neutral, width: 3 }]}
        background={({ x, y }) =>
          current ? (
            <polygon
              aria-hidden="true"
              points={areaPoints((v) => d.pdf(v), current[0], current[1])
                .map((p) => `${x(p.x)},${y(p.y)}`)
                .join(' ')}
              fill={DATA_COLORS.primary}
              opacity={0.3}
            />
          ) : null
        }
      >
        {({ x, y, box }) => (
          <g aria-hidden="true">
            <line
              x1={box.inner.left}
              x2={box.inner.left + box.inner.width}
              y1={y(waterline)}
              y2={y(waterline)}
              stroke={DATA_COLORS.highlight}
              strokeWidth={2}
            />
            {index === STEPS && (
              <line
                x1={x(eti[0])}
                x2={x(eti[1])}
                y1={y(0) - 8}
                y2={y(0) - 8}
                stroke={DATA_COLORS.secondary}
                strokeWidth={4}
                strokeLinecap="round"
              />
            )}
          </g>
        )}
      </FunctionPlot>
      <p className={styles.caption}>
        Densidad posterior; el área bajo la curva vale 1. La línea ámbar baja desde el pico y la
        zona azul es todo lo que queda por encima. Al final, la barra inferior es el intervalo de
        colas iguales con el mismo nivel.
      </p>
    </VizFrame>
  );
}
