import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  bayesPoint,
  lowerHull,
  minimaxOnHull,
  thresholdRiskPoints,
} from '../../../lib/inference/decision.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './DecisionRiskViz.module.css';

interface RandomizedViewProps {
  title: string;
  n: number;
  p0: number;
  p1: number;
  prior: number;
  seed: SeedState;
}

/**
 * Accept or reject a lot after inspecting n parts: the lot is good (defect
 * rate p0) or bad (p1). Each rule "reject when X >= c" is a point (risk if
 * good, risk if bad). Randomizing between two rules fills the segment between
 * them, so the risk set is the convex hull. The minimax rule sits where the
 * hull meets the diagonal and usually needs randomization.
 */
export function RandomizedView({
  title,
  n: n0,
  p0: a0,
  p1: b0,
  prior: q0,
  seed,
}: RandomizedViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Piezas inspeccionadas',
        symbol: 'n',
        min: 2,
        max: 30,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'p0',
        label: 'Tasa de defectos de un lote bueno',
        symbol: 'p₀',
        min: 0.01,
        max: 0.5,
        step: 0.01,
        default: a0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'p1',
        label: 'Tasa de defectos de un lote malo',
        symbol: 'p₁',
        min: 0.05,
        max: 0.9,
        step: 0.01,
        default: b0,
        digits: 2,
      },
      {
        type: 'number',
        key: 'prior',
        label: 'Probabilidad previa de lote bueno',
        symbol: 'π₀',
        min: 0,
        max: 1,
        step: 0.05,
        default: q0,
        digits: 2,
      },
    ],
    [n0, a0, b0, q0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const p0 = Number(parameters.values.p0);
  const p1 = Math.max(Number(parameters.values.p1), p0 + 0.01);
  const prior = Number(parameters.values.prior);
  const points = useMemo(() => thresholdRiskPoints(n, p0, p1), [n, p0, p1]);
  const hull = useMemo(() => lowerHull(points), [points]);
  const minimax = minimaxOnHull(hull);
  const bayes = bayesPoint(points, prior);
  const pureMinimax = Math.min(...points.map((p) => Math.max(p.r0, p.r1)));
  const count = points.length + 2;
  const { index: shown, playback } = useStepTimeline({
    count,
    rate: 2,
    resetKey: `${n}|${p0}|${p1}|${prior}`,
  });
  const visible = Math.min(shown, points.length);
  const hullShown = shown > points.length;
  const finished = shown >= count;
  const current = visible > 0 && !hullShown ? points[visible - 1] : undefined;

  const header = finished
    ? `\\text{minimax aleatorizada: } ${formatNumber(minimax.weight, 3)}\\,(${minimax.from.label.replace('≥', '\\ge')}) + ${formatNumber(1 - minimax.weight, 3)}\\,(${minimax.to.label.replace('≥', '\\ge')}),\\quad \\max R = ${formatNumber(minimax.value, 4)}`
    : hullShown
      ? `\\text{reglas aleatorizadas: } \\lambda\\,\\delta_a + (1 - \\lambda)\\,\\delta_b \\ \\Rightarrow\\ \\text{conjunto de riesgo convexo}`
      : current
        ? `\\text{rechazar si } ${current.label.replace('≥', '\\ge')}:\\ R(\\text{bueno}) = ${formatNumber(current.r0, 4)},\\ R(\\text{malo}) = ${formatNumber(current.r1, 4)}`
        : `R(\\text{bueno}) = P(\\text{rechazar} \\mid p_0),\\quad R(\\text{malo}) = P(\\text{aceptar} \\mid p_1)`;
  const description =
    `Inspección de ${n} piezas, lote bueno con ${formatNumber(p0, 2)} de defectos y malo con ${formatNumber(p1, 2)}. ${visible} reglas determinísticas mostradas. ` +
    `Mejor riesgo máximo sin aleatorizar ${formatNumber(pureMinimax, 4)}; con aleatorización ${formatNumber(minimax.value, 4)}. ` +
    `Regla de Bayes con previa ${formatNumber(prior, 2)}: ${bayes.point.label}, riesgo de Bayes ${formatNumber(bayes.value, 4)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Reglas determinísticas', value: `${visible} de ${points.length}` },
        {
          label: 'Mejor riesgo máximo sin aleatorizar',
          value: formatNumber(pureMinimax, 4),
          color: DATA_COLORS.negative,
        },
        {
          label: 'Riesgo máximo de la minimax aleatorizada',
          value: finished ? formatNumber(minimax.value, 4) : 'pendiente',
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'Mezcla minimax',
          value: finished
            ? `${formatNumber(100 * minimax.weight, 1)} % ${minimax.from.label} y ${formatNumber(100 * (1 - minimax.weight), 1)} % ${minimax.to.label}`
            : 'pendiente',
        },
        {
          label: `Regla de Bayes con π₀ = ${formatNumber(prior, 2)}`,
          value: finished ? bayes.point.label : 'pendiente',
          color: DATA_COLORS.quaternary,
        },
        { label: 'Riesgo de Bayes', value: finished ? formatNumber(bayes.value, 4) : 'pendiente' },
      ]}
      legend={[
        {
          label: 'Regla determinística "rechazar si X ≥ c"',
          color: DATA_COLORS.primary,
          shape: 'circle',
        },
        {
          label: 'Frontera inferior del conjunto de riesgo',
          color: DATA_COLORS.primary,
          shape: 'line',
        },
        { label: 'Diagonal R(bueno) = R(malo)', color: DATA_COLORS.muted, shape: 'dashed' },
        { label: 'Regla minimax aleatorizada', color: DATA_COLORS.tertiary, shape: 'circle' },
        { label: 'Recta de Bayes tangente', color: DATA_COLORS.quaternary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Riesgos de las reglas determinísticas',
        columns: [
          'Regla',
          'Riesgo si el lote es bueno',
          'Riesgo si el lote es malo',
          'Riesgo máximo',
        ],
        rows: points
          .slice(0, visible)
          .map((p) => [
            p.label,
            formatNumber(p.r0, 4),
            formatNumber(p.r1, 4),
            formatNumber(Math.max(p.r0, p.r1), 4),
          ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.85}
        minHeight={300}
        maxHeight={480}
        margins={{ top: 14, right: 18, bottom: 50, left: 64 }}
      >
        {(box) => {
          const side = Math.min(box.inner.width, box.inner.height);
          const left = box.inner.left;
          const bottom = box.inner.top + side;
          const x = scaleLinear()
            .domain([0, 1])
            .range([left, left + side]);
          const y = scaleLinear().domain([0, 1]).range([bottom, box.inner.top]);
          const mmPoint = [minimax.value, minimax.value];
          // Bayes line: pi0 r0 + (1 - pi0) r1 = value.
          const bayesLine = (): number[][] => {
            // Intersections of pi0 r0 + (1 - pi0) r1 = value with the borders of the unit square.
            const v = bayes.value;
            const candidates: number[][] = [];
            if (prior > 0) {
              candidates.push([v / prior, 0], [(v - (1 - prior)) / prior, 1]);
            }
            if (prior < 1) {
              candidates.push([0, v / (1 - prior)], [1, (v - prior) / (1 - prior)]);
            }
            const inside = candidates.filter(
              ([a = -1, b = -1]) => a >= -1e-9 && a <= 1 + 1e-9 && b >= -1e-9 && b <= 1 + 1e-9,
            );
            return inside.length >= 2
              ? inside.slice(0, 2)
              : [
                  [0, 0],
                  [0, 0],
                ];
          };
          const line = bayesLine();
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={left}
                gridLength={side}
                ticks={5}
                label="Riesgo si el lote es malo (aceptarlo)"
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={5}
                label="Riesgo si el lote es bueno (rechazarlo)"
              />
              <g aria-hidden="true">
                <line
                  x1={x(0)}
                  y1={y(0)}
                  x2={x(1)}
                  y2={y(1)}
                  stroke={DATA_COLORS.muted}
                  strokeDasharray="5 4"
                />
                {hullShown && (
                  <>
                    <polygon
                      points={[...hull.map((p) => `${x(p.r0)},${y(p.r1)}`), `${x(1)},${y(1)}`].join(
                        ' ',
                      )}
                      fill={DATA_COLORS.primary}
                      opacity={0.1}
                    />
                    <polyline
                      points={hull.map((p) => `${x(p.r0)},${y(p.r1)}`).join(' ')}
                      fill="none"
                      stroke={DATA_COLORS.primary}
                      strokeWidth={2.5}
                    />
                  </>
                )}
                {finished && (
                  <>
                    <line
                      x1={x(line[0]?.[0] as number)}
                      y1={y(line[0]?.[1] as number)}
                      x2={x(line[1]?.[0] as number)}
                      y2={y(line[1]?.[1] as number)}
                      stroke={DATA_COLORS.quaternary}
                      strokeWidth={2}
                    />
                    <circle
                      cx={x(mmPoint[0] as number)}
                      cy={y(mmPoint[1] as number)}
                      r={7}
                      fill={DATA_COLORS.tertiary}
                    />
                  </>
                )}
                {points.slice(0, visible).map((p, i) => (
                  <circle
                    key={i}
                    cx={x(p.r0)}
                    cy={y(p.r1)}
                    r={p === current ? 6.5 : 4.5}
                    fill={
                      finished && p === bayes.point ? DATA_COLORS.quaternary : DATA_COLORS.primary
                    }
                    stroke={p === current ? DATA_COLORS.highlight : 'none'}
                    strokeWidth={3}
                  >
                    <title>{`${p.label}: (${formatNumber(p.r0, 3)}, ${formatNumber(p.r1, 3)})`}</title>
                  </circle>
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Cada punto es una regla "rechazar el lote si hay al menos c piezas defectuosas": su abscisa
        es la probabilidad de rechazar un lote bueno y su ordenada la de aceptar uno malo. Mezclar
        dos reglas al azar da cualquier punto del segmento entre ellas. La regla minimax es el punto
        de la frontera sobre la diagonal; la regla de Bayes es donde la recta de pendiente -π₀/(1 -
        π₀) toca la frontera.
      </p>
    </VizFrame>
  );
}
