import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  locationEstimate,
  sensitivityCurve,
  type LocationEstimator,
} from '../../../lib/inference/robustness.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './RobustnessLab.module.css';
import { drawPackages, LOCATION_ESTIMATORS, PACKAGE_MEAN } from './shared.ts';

const POSITIONS = 60;
const REACH = 10;
const SHOWN: LocationEstimator[] = ['media', 'mediana', 'huber', 'tukey'];

interface InfluenceViewProps {
  title: string;
  n: number;
  seed: SeedState;
}

/**
 * One extra package of weight z is added to a fixed sample and moved from
 * very light to very heavy. The sensitivity curve (n + 1)(T(x, z) - T(x)) is
 * the empirical version of the influence function: a straight line for the
 * mean, a step for the median, a clipped line for Huber and a redescending
 * curve for the bisquare.
 */
export function InfluenceView({ title, n: n0, seed }: InfluenceViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Paquetes en la muestra',
        symbol: 'n',
        min: 5,
        max: 60,
        step: 1,
        default: n0,
      },
    ],
    [n0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const data = useMemo(() => drawPackages(new Random(seed.seed), n), [seed.seed, n]);
  const estimators = LOCATION_ESTIMATORS.filter((e) => SHOWN.includes(e.id));
  const grid = useMemo(
    () =>
      Array.from(
        { length: POSITIONS + 1 },
        (_, i) => PACKAGE_MEAN - REACH + (2 * REACH * i) / POSITIONS,
      ),
    [],
  );
  const curves = useMemo(
    () =>
      estimators.map((e) =>
        grid.map((z) => sensitivityCurve(data, (x) => locationEstimate(e.id, x), z)),
      ),
    [estimators, grid, data],
  );
  const base = estimators.map((e) => locationEstimate(e.id, data));
  const { index: shown, playback } = useStepTimeline({
    count: POSITIONS,
    rate: 6,
    resetKey: `${seed.seed}|${n}`,
  });
  const z = grid[shown] as number;
  const current = curves.map((c) => c[shown] as number);
  const header =
    `z = ${formatNumber(z, 2)}\\ \\text{kg}:\\quad \\text{SC}(z) = (n+1)\\big(T(x_1, \\dots, x_n, z) - T(x_1, \\dots, x_n)\\big);\\ ` +
    estimators
      .map((e, k) => `\\text{SC}_{${e.tex}} = ${formatNumber(current[k] as number, 2)}`)
      .join(',\\ ');
  const description =
    `Muestra de ${n} paquetes y un paquete extra de ${formatNumber(z, 2)} kg. Curva de sensibilidad: ` +
    estimators.map((e, k) => `${e.label} ${formatNumber(current[k] as number, 2)}`).join('; ') +
    '.';
  const all = curves.flat();
  const yAbs = Math.max(2, ...all.map(Math.abs)) * 1.08;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Peso del paquete extra z',
          value: `${formatNumber(z, 2)} kg`,
          color: DATA_COLORS.highlight,
        },
        ...estimators.map((e, k) => ({
          label: `Sensibilidad de ${e.label.toLowerCase()}`,
          value: formatNumber(current[k] as number, 3),
          color: e.color,
        })),
        ...estimators.map((e, k) => ({
          label: `${e.label} sin el paquete extra`,
          value: `${formatNumber(base[k] as number, 3)} kg`,
        })),
      ]}
      legend={[
        { label: 'Paquetes de la muestra', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Paquete extra de peso z', color: DATA_COLORS.highlight, shape: 'circle' },
        ...estimators.map((e) => ({ label: e.label, color: e.color, shape: 'line' as const })),
      ]}
      description={description}
      dataTable={{
        caption: 'Curvas de sensibilidad',
        columns: ['z (kg)', ...estimators.map((e) => e.label)],
        rows: grid
          .filter((_, i) => i % 5 === 0)
          .map((zz) => [
            formatNumber(zz, 1),
            ...curves.map((c) => formatNumber(c[grid.indexOf(zz)] as number, 3)),
          ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label="Paquetes y paquete extra"
        aspect={0.14}
        minHeight={80}
        maxHeight={110}
        margins={{ top: 10, right: 16, bottom: 40, left: 60 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([grid[0] as number, grid[POSITIONS] as number])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const bottom = box.inner.top + box.inner.height;
          return (
            <g>
              <Axis scale={x} orientation="bottom" position={bottom} ticks={6} label="Peso (kg)" />
              <g aria-hidden="true">
                {data.map((v, i) => (
                  <circle
                    key={i}
                    cx={x(v)}
                    cy={bottom - 9 - (i % 3) * 6}
                    r={4}
                    fill={DATA_COLORS.neutral}
                    opacity={0.75}
                  />
                ))}
                <circle cx={x(z)} cy={bottom - 12} r={7} fill={DATA_COLORS.highlight} />
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <ChartSvg
        label="Curvas de sensibilidad"
        aspect={0.55}
        minHeight={240}
        maxHeight={380}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([grid[0] as number, grid[POSITIONS] as number])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear().domain([-yAbs, yAbs]).range([bottom, box.inner.top]);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={6}
                label="Sensibilidad SC(z) (kg)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={6}
                label="Peso del paquete extra z (kg)"
              />
              <g aria-hidden="true">
                {curves.map((c, k) => (
                  <polyline
                    key={k}
                    points={c
                      .slice(0, shown + 1)
                      .map((v, i) => `${x(grid[i] as number)},${y(v)}`)
                      .join(' ')}
                    fill="none"
                    stroke={estimators[k]?.color}
                    strokeWidth={2.5}
                  />
                ))}
                <line
                  x1={x(z)}
                  x2={x(z)}
                  y1={box.inner.top}
                  y2={bottom}
                  stroke={DATA_COLORS.highlight}
                  strokeDasharray="3 3"
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Arriba, los pesos de la muestra y el paquete extra (ámbar), que recorre de{' '}
        {PACKAGE_MEAN - REACH} a {PACKAGE_MEAN + REACH} kg. Abajo, cuánto mueve ese paquete a cada
        estimador, multiplicado por n + 1: una curva acotada indica que ningún dato aislado puede
        arrastrar al estimador.
      </p>
    </VizFrame>
  );
}
