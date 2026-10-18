import { useCallback, useMemo, useState } from 'react';
import { centralComposite, predictionVarianceFunction } from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ContourMap, type MapScales } from '../../core/plane/ContourMap.tsx';
import { EqualPlane } from '../../core/plane/EqualPlane.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './ResponseSurface.module.css';
import type { CcdConfig } from './schema.ts';

const STAGES = 4;
const STAGES_PER_SECOND = 0.7;
const DOMAIN: [[number, number], [number, number]] = [
  [-2.2, 2.2],
  [-2.2, 2.2],
];

const STAGE_TEXT = [
  'Cuatro puntos factoriales en las esquinas del cuadrado',
  'Cuatro puntos axiales sobre los ejes, a distancia α del centro',
  'Réplicas del punto central para estimar el error puro y la curvatura',
  'Varianza de predicción del modelo cuadrático en toda la región',
];

/** Central composite design for two factors and its scaled prediction variance. */
export function CcdView({ config, title }: { config: CcdConfig; title: string }) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'alfa',
        label: 'Distancia axial',
        symbol: 'α',
        min: 0.5,
        max: 2,
        step: 0.01,
        default: config.alfa,
        digits: 3,
      },
      {
        type: 'number',
        key: 'centros',
        label: 'Réplicas del centro',
        symbol: 'n_c',
        min: 1,
        max: 8,
        step: 1,
        default: config.centros,
      },
    ],
    [config.alfa, config.centros],
  );
  const parameters = useParameters(definitions);
  const alpha = Number(parameters.values.alfa);
  const centers = Number(parameters.values.centros);
  const { points, kind } = useMemo(() => centralComposite(alpha, centers), [alpha, centers]);
  const varianceAt = useMemo(() => predictionVarianceFunction('cuadratico', points), [points]);
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [stage, update] = useResettableState<number>(`${run}`, () =>
    reducedMotion ? STAGES - 1 : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(STAGES - 1, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STAGES_PER_SECOND,
    done: stage >= STAGES - 1,
  });
  const showVariance = stage >= 3 && (config.varianza ?? true);
  const visibleKinds = new Set([
    'factorial',
    ...(stage >= 1 ? ['axial'] : []),
    ...(stage >= 2 ? ['centro'] : []),
  ]);
  const N = points.length;
  const v = (x1: number, x2: number) => varianceAt({ x1, x2 });
  const logVariance = useCallback(
    (x1: number, x2: number) => Math.log(varianceAt({ x1, x2 })),
    [varianceAt],
  );
  const vCenter = v(0, 0);
  const vCorner = v(1, 1);
  const vAxis = v(Math.SQRT2, 0);
  const [n1, n2] = config.factores ?? ['x_1', 'x_2'];
  const headers = [
    `(\\pm 1,\\ \\pm 1):\\ 2^2 = 4\\ \\text{corridas}`,
    `(\\pm\\alpha,\\ 0),\\ (0,\\ \\pm\\alpha),\\quad \\alpha = ${formatNumber(alpha, 3)}`,
    `N = 2^2 + 2 \\cdot 2 + n_c = 4 + 4 + ${centers} = ${N}`,
    `N\\,\\operatorname{Var}(\\hat{y}(\\mathbf{x}))/\\sigma^2:\\ \\text{centro } ${formatNumber(vCenter, 2)},\\ \\text{radio } \\sqrt{2}:\\ ${formatNumber(vCorner, 2)}\\ \\text{(esquina)},\\ ${formatNumber(vAxis, 2)}\\ \\text{(eje)}`,
  ];
  const overlay = ({ x, y }: MapScales) => (
    <g>
      <rect
        x={x(-1)}
        y={y(1)}
        width={x(1) - x(-1)}
        height={y(-1) - y(1)}
        fill="none"
        stroke={DATA_COLORS.muted}
        strokeDasharray="4 3"
      />
      <circle
        cx={x(0)}
        cy={y(0)}
        r={x(Math.SQRT2) - x(0)}
        fill="none"
        stroke={DATA_COLORS.muted}
        strokeDasharray="2 3"
      />
      {points.map((p, i) => {
        const k = kind[i] ?? 'factorial';
        if (!visibleKinds.has(k)) return null;
        const color =
          k === 'factorial'
            ? DATA_COLORS.primary
            : k === 'axial'
              ? DATA_COLORS.tertiary
              : DATA_COLORS.negative;
        const offset = k === 'centro' ? (i - points.length + centers) * 4 : 0;
        return (
          <circle
            key={i}
            cx={x(p.x1) + offset}
            cy={y(p.x2)}
            r={7}
            fill={color}
            stroke={DATA_COLORS.text}
          />
        );
      })}
    </g>
  );
  const description =
    `Diseño compuesto central con α = ${formatNumber(alpha, 3)} y ${centers} centros: ${N} corridas. ` +
    `Varianza de predicción escalada ${formatNumber(vCorner, 2)} en una esquina y ${formatNumber(vAxis, 2)} sobre un eje a la misma distancia.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Corridas totales', value: String(N) },
        { label: 'Distancia axial α', value: formatNumber(alpha, 3) },
        { label: 'α rotable para dos factores', value: formatNumber(Math.SQRT2, 3) },
        { label: 'Varianza escalada en el centro', value: formatNumber(vCenter, 2) },
        {
          label: 'Varianza escalada en (1, 1)',
          value: formatNumber(vCorner, 2),
          color: DATA_COLORS.primary,
        },
        {
          label: 'Varianza escalada en (√2, 0)',
          value: formatNumber(vAxis, 2),
          color: DATA_COLORS.tertiary,
        },
      ]}
      legend={[
        { label: 'Puntos factoriales', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Puntos axiales', color: DATA_COLORS.tertiary, shape: 'circle' },
        { label: 'Punto central', color: DATA_COLORS.negative, shape: 'circle' },
      ]}
      description={description}
      dataTable={{
        caption: 'Corridas del diseño compuesto central',
        columns: ['Corrida', 'Tipo', n1, n2],
        rows: points.map((p, i) => [
          String(i + 1),
          kind[i] ?? '',
          formatNumber(p.x1, 3),
          formatNumber(p.x2, 3),
        ]),
      }}
    >
      <FormulaLine tex={headers[stage] ?? ''} />
      <p className={styles.caption}>{STAGE_TEXT[stage]}</p>
      {showVariance ? (
        <ContourMap f={logVariance} domain={DOMAIN} label={description} xLabel={n1} yLabel={n2}>
          {overlay}
        </ContourMap>
      ) : (
        <EqualPlane domain={DOMAIN} label={description} xLabel={n1} yLabel={n2}>
          {overlay}
        </EqualPlane>
      )}
    </VizFrame>
  );
}
