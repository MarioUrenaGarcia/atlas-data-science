import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Matrix } from '../../../lib/linalg/index.ts';
import { Random } from '../../../lib/random/index.ts';
import { simulateVar } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';
import { RootPlane } from './RootPlane.tsx';
import {
  eigenvalues2,
  matrixFromValues,
  matrixParameters,
  maxModulus,
  var1Spec,
} from './varModels.ts';

const LENGTH = 200;
const CHUNKS = 20;
const NODE_R = 26;

/**
 * Two-variable VAR(1) with an editable matrix: the two series appear in
 * stretches, an arrow diagram shows who feeds whom and the eigenvalues of
 * the matrix sit on the complex plane, stable inside the unit circle.
 */
export function VarView({
  title,
  matrix,
  last,
  seed: seed0,
}: {
  title: string;
  matrix: Matrix;
  /** Current observation used to compute the one-step forecast A y_t. */
  last?: readonly number[];
  seed: number;
}) {
  const parameters = useParameters(matrixParameters(matrix));
  const a = matrixFromValues(parameters.values);
  const v = parameters.values;
  const key = [v.a11, v.a12, v.a21, v.a22].map(Number).join(',');
  const eig = eigenvalues2(a);
  const modulus = maxModulus(eig);
  const stable = modulus < 1;
  const seed = useSeed(seed0);
  const series = useMemo(() => {
    const m = key.split(',').map(Number);
    const matrix = [
      [m[0] ?? 0, m[1] ?? 0],
      [m[2] ?? 0, m[3] ?? 0],
    ];
    if (maxModulus(eigenvalues2(matrix)) >= 1) return [];
    return simulateVar(var1Spec(matrix), LENGTH, new Random(seed.seed));
  }, [key, seed.seed]);
  const { index, playback } = useStepTimeline({
    count: CHUNKS,
    rate: 4,
    resetKey: `${seed.seed}|${key}`,
  });
  const shown = series.slice(0, Math.round((index * LENGTH) / CHUNKS));
  const g = (v: number, d = 2) => formatNumber(v, d);
  const y0 = last ?? series[series.length - 1] ?? [0, 0];
  const forecast = [
    (a[0]?.[0] ?? 0) * (y0[0] ?? 0) + (a[0]?.[1] ?? 0) * (y0[1] ?? 0),
    (a[1]?.[0] ?? 0) * (y0[0] ?? 0) + (a[1]?.[1] ?? 0) * (y0[1] ?? 0),
  ];
  const matrixTex = `\\begin{pmatrix} ${g(a[0]?.[0] ?? 0)} & ${g(a[0]?.[1] ?? 0)} \\\\ ${g(a[1]?.[0] ?? 0)} & ${g(a[1]?.[1] ?? 0)} \\end{pmatrix}`;
  const done = index >= CHUNKS;
  const tex = done
    ? `\\hat{\\mathbf{y}}_{t+1} = ${matrixTex}\\begin{pmatrix} ${g(y0[0] ?? 0)} \\\\ ${g(y0[1] ?? 0)} \\end{pmatrix} = \\begin{pmatrix} ${g(forecast[0] ?? 0)} \\\\ ${g(forecast[1] ?? 0)} \\end{pmatrix}`
    : `\\mathbf{y}_t = ${matrixTex}\\,\\mathbf{y}_{t-1} + \\boldsymbol\\varepsilon_t`;
  const first = eig[0] ?? { re: 0, im: 0 };
  const eigText =
    Math.abs(first.im) > 1e-9
      ? `${g(first.re, 3)} ± ${g(Math.abs(first.im), 3)}i`
      : eig.map((z) => g(z.re, 3)).join(' y ');
  const description =
    `VAR(1) de dos series. Valores propios ${eigText}, con módulo máximo ${g(modulus, 3)}: ` +
    (stable ? 'el VAR es estacionario.' : 'el VAR no es estacionario y no se simula.') +
    ` Pronóstico a un paso desde (${g(y0[0] ?? 0)}, ${g(y0[1] ?? 0)}): (${g(forecast[0] ?? 0)}, ${g(forecast[1] ?? 0)}).`;
  const all = series.flat();
  const lo = Math.min(-1, ...all);
  const hi = Math.max(1, ...all);
  const arrows = [
    { from: 0, to: 1, value: a[1]?.[0] ?? 0 },
    { from: 1, to: 0, value: a[0]?.[1] ?? 0 },
  ];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Valores propios', value: eigText },
        {
          label: 'Módulo máximo',
          value: g(modulus, 3),
          color: stable ? DATA_COLORS.primary : DATA_COLORS.negative,
        },
        { label: 'Estacionario', value: stable ? 'sí' : 'no' },
        {
          label: last
            ? `Pronóstico desde (${g(y0[0] ?? 0)}, ${g(y0[1] ?? 0)})`
            : 'Pronóstico a un paso',
          value: done || last ? `(${g(forecast[0] ?? 0)}, ${g(forecast[1] ?? 0)})` : 'al terminar',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Serie y₁', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Serie y₂', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Valor propio', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Valor propio fuera del círculo', color: DATA_COLORS.negative, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Primeros valores simulados',
        columns: ['t', 'y₁', 'y₂'],
        rows: series.slice(0, 20).map((v, t) => [t + 1, g(v[0] ?? 0), g(v[1] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      {stable ? (
        <SeriesChart
          label="Las dos series del VAR"
          series={[
            {
              points: shown.map((v, t) => ({ x: t + 1, y: v[0] ?? 0 })),
              color: DATA_COLORS.primary,
              width: 1.2,
            },
            {
              points: shown.map((v, t) => ({ x: t + 1, y: v[1] ?? 0 })),
              color: DATA_COLORS.secondary,
              width: 1.2,
            },
          ]}
          xDomain={[1, LENGTH]}
          yDomain={[lo - 0.3, hi + 0.3]}
          xLabel="tiempo t"
          yLabel="valor"
          aspect={0.3}
        />
      ) : (
        <p className={styles.stage}>{description}</p>
      )}
      <div className={styles.pair}>
        <div>
          <p className={styles.panelTitle}>Quién influye en quién</p>
          <ChartSvg
            label="Diagrama de influencias del VAR"
            aspect={0.6}
            minHeight={180}
            maxHeight={260}
            margins={{ left: 8, right: 8, top: 8, bottom: 8 }}
          >
            {(box) => {
              const { left, top, width, height } = box.inner;
              const cy = top + height / 2;
              const xs = [left + width * 0.25, left + width * 0.75];
              return (
                <>
                  <defs>
                    <marker
                      id="var-arrow"
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto-start-reverse"
                    >
                      <path d="M0,0 L10,5 L0,10 z" fill={DATA_COLORS.text} />
                    </marker>
                  </defs>
                  {arrows.map((arr) => {
                    const offset = arr.from === 0 ? -14 : 14;
                    const x1 = (xs[arr.from] ?? 0) + (arr.from === 0 ? NODE_R : -NODE_R);
                    const x2 = (xs[arr.to] ?? 0) + (arr.to === 0 ? NODE_R : -NODE_R);
                    const active = Math.abs(arr.value) > 1e-9;
                    return (
                      <g key={`${arr.from}${arr.to}`} opacity={active ? 1 : 0.25}>
                        <line
                          x1={x1}
                          x2={x2}
                          y1={cy + offset}
                          y2={cy + offset}
                          stroke={DATA_COLORS.text}
                          strokeWidth={1 + 5 * Math.abs(arr.value)}
                          strokeDasharray={active ? undefined : '4 4'}
                          markerEnd="url(#var-arrow)"
                        />
                        <text
                          x={((xs[0] ?? 0) + (xs[1] ?? 0)) / 2}
                          y={cy + offset + (offset < 0 ? -8 : 18)}
                          textAnchor="middle"
                          fontSize={13}
                          fill={DATA_COLORS.text}
                        >
                          {g(arr.value)}
                        </text>
                      </g>
                    );
                  })}
                  {[0, 1].map((i) => (
                    <g key={i}>
                      <circle
                        cx={xs[i]}
                        cy={cy}
                        r={NODE_R}
                        fill={i === 0 ? DATA_COLORS.primary : DATA_COLORS.secondary}
                      />
                      <text
                        x={xs[i]}
                        y={cy + 5}
                        textAnchor="middle"
                        fontSize={15}
                        fill="var(--color-surface)"
                        fontWeight={600}
                      >
                        {i === 0 ? 'y₁' : 'y₂'}
                      </text>
                      <text
                        x={xs[i]}
                        y={cy - NODE_R - 8}
                        textAnchor="middle"
                        fontSize={12}
                        fill={DATA_COLORS.text}
                      >
                        {`propio ${g(a[i]?.[i] ?? 0)}`}
                      </text>
                    </g>
                  ))}
                </>
              );
            }}
          </ChartSvg>
        </div>
        <div>
          <p className={styles.panelTitle}>Valores propios de la matriz</p>
          <RootPlane
            arRoots={eig}
            maRoots={[]}
            label="Valores propios en el plano complejo"
            insideIsStable
          />
        </div>
      </div>
    </VizFrame>
  );
}
