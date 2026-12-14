import { formatNumber } from '../../../lib/format/number.ts';
import type { Matrix } from '../../../lib/linalg/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';
import { eigenvalues2, matrixFromValues, maxModulus } from './varModels.ts';
import { orderedResponses, shockParameters, type Ordering } from './varShocks.ts';

const HORIZON = 12;

/**
 * Orthogonalized impulse responses of a two-variable VAR(1): a shock of one
 * standard deviation hits the chosen variable at period 0 and the responses
 * of both variables are drawn period by period.
 */
export function ImpulseView({
  title,
  matrix,
  rho: rho0,
  shock: shock0,
  ordering: ordering0,
}: {
  title: string;
  matrix: Matrix;
  rho: number;
  shock: 1 | 2;
  ordering: Ordering;
}) {
  const parameters = useParameters([
    ...shockParameters(matrix, rho0, ordering0),
    {
      type: 'select',
      key: 'choque',
      label: 'Variable que recibe el choque',
      options: [
        { value: '1', label: 'y₁' },
        { value: '2', label: 'y₂' },
      ],
      default: String(shock0),
    },
  ]);
  const a = matrixFromValues(parameters.values);
  const rho = Number(parameters.values.rho);
  const ordering = parameters.values.orden as Ordering;
  const shock = Number(parameters.values.choque) - 1;
  const stable = maxModulus(eigenvalues2(a)) < 1;
  const theta = orderedResponses(a, rho, ordering, HORIZON);
  const r1 = theta.map((m) => m[0]?.[shock] ?? 0);
  const r2 = theta.map((m) => m[1]?.[shock] ?? 0);
  const { index, playback } = useStepTimeline({
    count: HORIZON,
    labels: Array.from({ length: HORIZON + 1 }, (_, h) => `Periodo ${h}`),
    rate: 1.5,
    resetKey: `${a.flat().join(',')}|${rho}|${ordering}|${shock}`,
  });
  const g = (v: number, d = 3) => formatNumber(v, d);
  const name = shock === 0 ? 'y₁' : 'y₂';
  const tex = `h = ${index}:\\quad \\boldsymbol\\Theta_{${index}}\\,\\mathbf{e}_{${shock + 1}} = (${g(r1[index] ?? 0)},\\ ${g(r2[index] ?? 0)})`;
  const peak = r2.reduce((best, v, h) => (Math.abs(v) > Math.abs(r2[best] ?? 0) ? h : best), 0);
  const peak1 = r1.reduce((best, v, h) => (Math.abs(v) > Math.abs(r1[best] ?? 0) ? h : best), 0);
  const description =
    `Choque de una desviación estándar en ${name} con orden ${ordering === '12' ? 'y₁, y₂' : 'y₂, y₁'} y correlación ${g(rho, 2)}. ` +
    `Respuestas en el periodo 0: (${g(r1[0] ?? 0)}, ${g(r2[0] ?? 0)}); en el 1: (${g(r1[1] ?? 0)}, ${g(r2[1] ?? 0)}); en el 2: (${g(r1[2] ?? 0)}, ${g(r2[2] ?? 0)}). ` +
    `La respuesta de y₂ es máxima en el periodo ${peak} y la de y₁ en el ${peak1}.` +
    (stable ? '' : ' El VAR no es estacionario: las respuestas no se apagan.');
  const all = [...r1, ...r2];
  const lo = Math.min(-0.1, ...all);
  const hi = Math.max(0.1, ...all);
  const acc = (r: number[]) => r.slice(0, index + 1).reduce((s, v) => s + v, 0);

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        {
          label: `Respuesta de y₁ en el periodo ${index}`,
          value: g(r1[index] ?? 0),
          color: DATA_COLORS.primary,
        },
        {
          label: `Respuesta de y₂ en el periodo ${index}`,
          value: g(r2[index] ?? 0),
          color: DATA_COLORS.secondary,
        },
        { label: 'Respuesta acumulada de y₁', value: g(acc(r1)) },
        { label: 'Respuesta acumulada de y₂', value: g(acc(r2)) },
      ]}
      legend={[
        { label: 'Respuesta de y₁', color: DATA_COLORS.primary, shape: 'line' },
        { label: 'Respuesta de y₂', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: `Respuestas a un choque en ${name}`,
        columns: ['periodo', 'y₁', 'y₂'],
        rows: r1.map((v, h) => [h, g(v), g(r2[h] ?? 0)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label={description}
        series={[
          {
            points: r1.slice(0, index + 1).map((v, h) => ({ x: h, y: v })),
            color: DATA_COLORS.primary,
            width: 2.4,
          },
          {
            points: r2.slice(0, index + 1).map((v, h) => ({ x: h, y: v })),
            color: DATA_COLORS.secondary,
            width: 2.4,
          },
        ]}
        xDomain={[0, HORIZON]}
        yDomain={[lo * 1.1, hi * 1.1]}
        xLabel="periodos después del choque h"
        yLabel="respuesta"
        aspect={0.45}
      >
        {({ x, y }) => (
          <g>
            <line x1={x(0)} x2={x(HORIZON)} y1={y(0)} y2={y(0)} stroke={DATA_COLORS.muted} />
            <circle cx={x(index)} cy={y(r1[index] ?? 0)} r={5} fill={DATA_COLORS.primary} />
            <circle cx={x(index)} cy={y(r2[index] ?? 0)} r={5} fill={DATA_COLORS.secondary} />
          </g>
        )}
      </SeriesChart>
      <p className={styles.caption}>
        Con el orden elegido, la variable que va primero no responde en el periodo 0 al choque de la
        segunda.
      </p>
    </VizFrame>
  );
}
