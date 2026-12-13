import { useMemo, useState } from 'react';
import { steepestAscent, type Point2 } from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ContourMap, type MapScales } from '../../core/plane/ContourMap.tsx';
import { EqualPlane } from '../../core/plane/EqualPlane.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { LABEL_HALO } from '../../shared/labelHalo.ts';
import type { ScaleLinear } from 'd3-scale';
import styles from './ResponseSurface.module.css';
import type { AscentConfig } from './schema.ts';

/** Labels of points in the right part of the map go to their left, so they stay inside it. */
function labelOnLeft(x: ScaleLinear<number, number>, value: number): boolean {
  const [r0 = 0, r1 = 1] = x.range();
  return x(value) > r0 + (r1 - r0) * 0.6;
}

const STAGES_PER_SECOND = 1.2;

const KIND_COLORS = {
  factorial: DATA_COLORS.primary,
  camino: DATA_COLORS.highlight,
  axial: DATA_COLORS.tertiary,
  optimo: DATA_COLORS.negative,
} as const;

/** Box-Wilson sequential experimentation on an unknown response surface. */
export function AscentView({
  config,
  title,
  conceptId,
}: {
  config: AscentConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'toggle',
        key: 'superficie',
        label: 'Mostrar la superficie real (desconocida en la práctica)',
        default: true,
      },
    ],
    [],
  );
  const parameters = useParameters(definitions);
  const showSurface = Boolean(parameters.values.superficie);
  const [fx, fy] = config.factores;
  const [ox, oy] = config.optimo;
  const [sx, sy] = config.escala;
  const truth = useMemo(
    () => (p: Point2) =>
      config.maximo -
      config.curvatura *
        (((p.x1 - ox) / sx) ** 2 +
          ((p.x2 - oy) / sy) ** 2 +
          0.6 * ((p.x1 - ox) / sx) * ((p.x2 - oy) / sy)),
    [config.maximo, config.curvatura, ox, oy, sx, sy],
  );
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const runs = useMemo(() => {
    const random = new Random(seed.seed);
    return steepestAscent({
      f: truth,
      start: { x1: config.inicio[0], x2: config.inicio[1] },
      halfWidth: { x1: config.paso[0], x2: config.paso[1] },
      noise: config.ruido ?? 0,
      cycles: config.ciclos ?? 3,
      normal: () => random.normal(),
    });
  }, [seed.seed, truth, config.inicio, config.paso, config.ruido, config.ciclos]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [shown, update] = useResettableState<number>(`${seed.seed}|${run}`, () =>
    reducedMotion ? runs.length : 1,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(runs.length, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STAGES_PER_SECOND,
    done: shown >= runs.length,
  });
  const visible = runs.slice(0, shown);
  const current = visible[visible.length - 1];
  const observed = visible.flatMap((r) => r.points.map((p) => ({ ...p, kind: r.kind })));
  const best = observed.reduce(
    (a, p) => (p.y > a.y ? p : a),
    observed[0] ?? { x1: 0, x2: 0, y: Number.NaN, kind: 'factorial' as const },
  );
  const f = (v: number, d = 2) => formatNumber(v, d);
  const ux = fx.unidad ? ` ${fx.unidad}` : '';
  const uy = fy.unidad ? ` ${fy.unidad}` : '';
  let header = '';
  let caption = '';
  if (current?.kind === 'factorial' && current.plane) {
    const [b0, b1, b2] = current.plane;
    header = `\\hat{y} = ${f(b0)} ${b1 >= 0 ? '+' : '-'} ${f(Math.abs(b1))}\\,x_1 ${b2 >= 0 ? '+' : '-'} ${f(Math.abs(b2))}\\,x_2,\\quad \\text{dirección de ascenso} \\propto (${f(b1)},\\ ${f(b2)})`;
    caption = `Ciclo ${current.cycle}: diseño 2² con punto central alrededor de (${f(current.center.x1, 1)}${ux}, ${f(current.center.x2, 1)}${uy})`;
  } else if (current?.kind === 'camino') {
    const p = current.points[0];
    header = `\\text{paso sobre la trayectoria: } (${f(p?.x1 ?? 0, 1)},\\ ${f(p?.x2 ?? 0, 1)}) \\Rightarrow y = ${f(p?.y ?? 0)}`;
    caption = 'Se avanza en la dirección del gradiente mientras la respuesta mejora';
  } else if (current?.kind === 'axial') {
    header = `\\text{puntos axiales en } \\pm\\sqrt{2}\\text{ y réplicas del centro para estimar la curvatura}`;
    caption = 'La curvatura domina: se completa un diseño compuesto central';
  } else if (current?.kind === 'optimo' && current.quadratic) {
    const q = current.quadratic;
    header =
      `\\hat{y} = ${f(q[0])} + ${f(q[1])}x_1 + ${f(q[2])}x_2 ${f(q[3])}x_1^2 ${f(q[4])}x_2^2 + ${f(q[5])}x_1x_2,\\quad x^* = (${f(current.optimum?.x1 ?? 0, 1)},\\ ${f(current.optimum?.x2 ?? 0, 1)})`.replace(
        /\+ -/g,
        '- ',
      );
    caption = 'El modelo cuadrático localiza el punto estacionario: el óptimo estimado';
  }
  const domain: [[number, number], [number, number]] = [
    [fx.min, fx.max],
    [fy.min, fy.max],
  ];
  const description =
    `Experimentación secuencial sobre ${config.variable}. ${observed.length} corridas hasta ahora; ` +
    `mejor respuesta observada ${f(best.y)} en (${f(best.x1, 1)}, ${f(best.x2, 1)}). Óptimo real en (${ox}, ${oy}).`;
  const final = runs[runs.length - 1];
  const overlay = ({ x, y }: MapScales) => (
    <g>
      {visible
        .filter((r) => r.kind === 'factorial')
        .map((r, i) => {
          const xs = r.points.map((p) => x(p.x1));
          const ys = r.points.map((p) => y(p.x2));
          return (
            <rect
              key={i}
              x={Math.min(...xs)}
              y={Math.min(...ys)}
              width={Math.max(...xs) - Math.min(...xs)}
              height={Math.max(...ys) - Math.min(...ys)}
              fill="none"
              stroke={KIND_COLORS.factorial}
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
          );
        })}
      {observed.length > 0 && (
        <polyline
          points={observed
            .filter((p) => p.kind === 'camino')
            .map((p) => `${x(p.x1)},${y(p.x2)}`)
            .join(' ')}
          fill="none"
          stroke={KIND_COLORS.camino}
          strokeWidth={2}
        />
      )}
      {observed.map((p, i) => (
        <circle
          key={i}
          cx={x(p.x1)}
          cy={y(p.x2)}
          r={5}
          fill={KIND_COLORS[p.kind]}
          stroke={DATA_COLORS.text}
          strokeWidth={1}
        />
      ))}
      {current?.kind === 'optimo' && final?.optimum && (
        <g>
          <circle
            cx={x(final.optimum.x1)}
            cy={y(final.optimum.x2)}
            r={9}
            fill="none"
            stroke={KIND_COLORS.optimo}
            strokeWidth={3}
          />
          <text
            x={x(final.optimum.x1) + (labelOnLeft(x, final.optimum.x1) ? -12 : 12)}
            y={y(final.optimum.x2) - 8}
            textAnchor={labelOnLeft(x, final.optimum.x1) ? 'end' : 'start'}
            className={styles.label}
            style={LABEL_HALO}
          >
            óptimo estimado
          </text>
        </g>
      )}
    </g>
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Corridas realizadas', value: String(observed.length) },
        {
          label: 'Mejor respuesta observada',
          value: `${f(best.y)}${config.unidad ? ` ${config.unidad}` : ''}`,
          color: DATA_COLORS.highlight,
        },
        { label: `Mejor ${fx.nombre}`, value: `${f(best.x1, 1)}${ux}` },
        { label: `Mejor ${fy.nombre}`, value: `${f(best.x2, 1)}${uy}` },
        ...(current?.kind === 'optimo' && final?.optimum
          ? [
              {
                label: 'Óptimo estimado',
                value: `(${f(final.optimum.x1, 1)}, ${f(final.optimum.x2, 1)})`,
                color: DATA_COLORS.negative,
              },
            ]
          : []),
        { label: 'Óptimo real', value: `(${ox}, ${oy})`, color: DATA_COLORS.muted },
      ]}
      legend={[
        { label: 'Diseño factorial con centro', color: KIND_COLORS.factorial, shape: 'circle' },
        { label: 'Pasos de ascenso', color: KIND_COLORS.camino, shape: 'circle' },
        { label: 'Puntos axiales y centrales', color: KIND_COLORS.axial, shape: 'circle' },
        { label: 'Óptimo estimado', color: KIND_COLORS.optimo, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Corridas realizadas',
        columns: ['Corrida', fx.nombre, fy.nombre, config.variable],
        rows: observed.map((p, i) => [String(i + 1), f(p.x1, 1), f(p.x2, 1), f(p.y)]),
      }}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>{caption}</p>
      {showSurface ? (
        <ContourMap
          f={(x1, x2) => truth({ x1, x2 })}
          domain={domain}
          label={description}
          xLabel={fx.nombre}
          yLabel={fy.nombre}
        >
          {overlay}
        </ContourMap>
      ) : (
        <EqualPlane domain={domain} label={description} xLabel={fx.nombre} yLabel={fy.nombre}>
          {overlay}
        </EqualPlane>
      )}
    </VizFrame>
  );
}
