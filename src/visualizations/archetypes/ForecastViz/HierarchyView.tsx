import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { simpleExponentialSmoothing } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';

const WEEKS = 60;
const TEST = 8;
const ALPHA = 0.3;
const STAGES = ['Pronósticos base', 'Pronósticos reconciliados'];

export type ReconcileMethod = 'abajo-arriba' | 'arriba-abajo' | 'ols' | 'mint';

/**
 * Weighted least squares reconciliation of a total and its children:
 * minimizes sum (x_i - base_i)^2 / w_i subject to the total being the sum of
 * the children. Equal weights give OLS; residual variances give MinT with a
 * diagonal covariance.
 */
function reconcile(
  total: number,
  children: readonly number[],
  wTotal: number,
  wChildren: readonly number[],
) {
  const gap = total - children.reduce((a, b) => a + b, 0);
  const denom = wTotal + wChildren.reduce((a, b) => a + b, 0);
  const kids = children.map((c, i) => c + ((wChildren[i] ?? 0) * gap) / denom);
  return { total: kids.reduce((a, b) => a + b, 0), children: kids };
}

/**
 * A total and three stores (or a total and two children with given base
 * forecasts). The base forecasts do not add up; the chosen method makes them
 * coherent: bottom-up, top-down with historical shares, OLS or MinT. A table
 * compares the test errors of each level.
 */
export function HierarchyView({
  title,
  method: method0,
  noise: noise0,
  base,
  seed: seed0,
}: {
  title: string;
  method: ReconcileMethod;
  noise: number;
  base?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'metodo',
      label: 'Reconciliación',
      options: [
        { value: 'abajo-arriba', label: 'de abajo hacia arriba' },
        { value: 'arriba-abajo', label: 'de arriba hacia abajo' },
        { value: 'ols', label: 'OLS' },
        { value: 'mint', label: 'MinT diagonal' },
      ],
      default: method0,
    },
    {
      type: 'number',
      key: 'ruido',
      label: 'Ruido de la tienda C',
      min: 1,
      max: 20,
      step: 1,
      default: noise0,
      symbol: 'σ_C',
    },
  ];
  const parameters = useParameters(definitions);
  const method = parameters.values.metodo as ReconcileMethod;
  const noise = Number(parameters.values.ruido);
  const seed = useSeed(seed0);
  const given = Boolean(base);
  const sim = useMemo(() => {
    const random = new Random(seed.seed);
    const levels = [60, 40, 30];
    const sds = [3, 3, noise];
    const stores = levels.map((l, i) =>
      Array.from({ length: WEEKS }, (_, t) => l + 0.1 * t + (sds[i] ?? 1) * random.normal()),
    );
    const total = Array.from({ length: WEEKS }, (_, t) =>
      stores.reduce((a, s) => a + (s[t] ?? 0), 0),
    );
    const fitOne = (s: readonly number[]) => {
      const train = s.slice(0, WEEKS - TEST);
      const r = simpleExponentialSmoothing(train, ALPHA);
      const resid = train.map((v, t) => v - (r.fitted[t] ?? 0));
      return {
        forecast: r.level[r.level.length - 1] ?? 0,
        variance: resid.reduce((a, e) => a + e * e, 0) / resid.length,
        test: s.slice(WEEKS - TEST),
      };
    };
    return {
      stores: stores.map(fitOne),
      total: fitOne(total),
      shares: stores.map(
        (s) =>
          s.slice(0, WEEKS - TEST).reduce((a, b) => a + b, 0) /
          total.slice(0, WEEKS - TEST).reduce((a, b) => a + b, 0),
      ),
    };
  }, [seed.seed, noise]);
  const baseTotal = given ? (base?.[0] ?? 0) : sim.total.forecast;
  const baseKids = given ? (base ?? []).slice(1) : sim.stores.map((s) => s.forecast);
  const names = given ? ['A', 'B'] : ['A', 'B', 'C'];
  const result =
    method === 'abajo-arriba'
      ? { total: baseKids.reduce((a, b) => a + b, 0), children: [...baseKids] }
      : method === 'arriba-abajo'
        ? {
            total: baseTotal,
            children: baseKids.map(
              (_, i) =>
                baseTotal *
                (given
                  ? (baseKids[i] ?? 0) / baseKids.reduce((a, b) => a + b, 0)
                  : (sim.shares[i] ?? 0)),
            ),
          }
        : method === 'ols'
          ? reconcile(
              baseTotal,
              baseKids,
              1,
              baseKids.map(() => 1),
            )
          : reconcile(
              baseTotal,
              baseKids,
              given ? 1 : sim.total.variance,
              given ? baseKids.map(() => 1) : sim.stores.map((s) => s.variance),
            );
  const { index, playback } = useStepTimeline({
    count: STAGES.length - 1,
    labels: STAGES,
    rate: 0.6,
    resetKey: `${method}|${noise}|${seed.seed}|${given}`,
  });
  const g = (v: number, d = 2) => formatNumber(v, d);
  const mae = (f: number, test: readonly number[]) =>
    test.reduce((a, v) => a + Math.abs(v - f), 0) / Math.max(1, test.length);
  const gap = baseTotal - baseKids.reduce((a, b) => a + b, 0);
  const tex =
    index === 0
      ? `\\hat{T} = ${g(baseTotal)},\\quad ${names.map((n, i) => `\\hat{${n}} = ${g(baseKids[i] ?? 0)}`).join(',\\ ')},\\quad \\text{incoherencia} = ${g(gap)}`
      : `\\tilde{T} = ${g(result.total)} = ${result.children.map((c) => g(c)).join(' + ')}`;
  const methodName = {
    'abajo-arriba': 'de abajo hacia arriba',
    'arriba-abajo': 'de arriba hacia abajo',
    ols: 'OLS',
    mint: 'MinT diagonal',
  }[method];
  const description =
    `Pronósticos base: total ${g(baseTotal)} y ${names.map((n, i) => `${n} ${g(baseKids[i] ?? 0)}`).join(', ')}, que suman ${g(baseKids.reduce((a, b) => a + b, 0))}. ` +
    `Reconciliados ${methodName}: total ${g(result.total)} y ${names.map((n, i) => `${n} ${g(result.children[i] ?? 0)}`).join(', ')}.`;
  const nodes = [
    { name: 'Total', base: baseTotal, rec: result.total },
    ...names.map((n, i) => ({
      name: `Tienda ${n}`,
      base: baseKids[i] ?? 0,
      rec: result.children[i] ?? 0,
    })),
  ];

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={given ? undefined : seed}
      parameters={given ? undefined : parameters}
      readouts={[
        { label: 'Incoherencia de los pronósticos base', value: g(gap) },
        {
          label: 'Total reconciliado',
          value: index >= 1 ? g(result.total) : 'en el paso 2',
          color: DATA_COLORS.primary,
        },
        ...(given
          ? []
          : [
              {
                label: 'MAE del total (base y reconciliado)',
                value: `${g(mae(baseTotal, sim.total.test))} y ${g(mae(result.total, sim.total.test))}`,
              },
              {
                label: 'MAE de la tienda C (base y reconciliado)',
                value: `${g(mae(baseKids[2] ?? 0, sim.stores[2]?.test ?? []))} y ${g(mae(result.children[2] ?? 0, sim.stores[2]?.test ?? []))}`,
                color: DATA_COLORS.secondary,
              },
            ]),
      ]}
      legend={[
        { label: 'Pronóstico base', color: DATA_COLORS.muted, shape: 'square' },
        { label: 'Pronóstico reconciliado', color: DATA_COLORS.primary, shape: 'square' },
      ]}
      description={description}
      dataTable={{
        caption: 'Pronósticos por nivel',
        columns: [
          'serie',
          'base',
          'reconciliado',
          ...(given ? [] : ['MAE base', 'MAE reconciliado']),
        ],
        rows: nodes.map((nd, i) => [
          nd.name,
          g(nd.base),
          g(nd.rec),
          ...(given
            ? []
            : [
                g(mae(nd.base, i === 0 ? sim.total.test : (sim.stores[i - 1]?.test ?? []))),
                g(mae(nd.rec, i === 0 ? sim.total.test : (sim.stores[i - 1]?.test ?? []))),
              ]),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={220}
        maxHeight={340}
        margins={{ left: 8, right: 8, top: 8, bottom: 8 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const root = { x: left + width / 2, y: top + 40 };
          const kids = nodes.slice(1).map((_, i) => ({
            x: left + ((i + 0.5) * width) / (nodes.length - 1),
            y: top + height - 50,
          }));
          const card = (nd: (typeof nodes)[number], pos: { x: number; y: number }) => (
            <g key={nd.name}>
              <rect
                x={pos.x - 58}
                y={pos.y - 32}
                width={116}
                height={64}
                rx={8}
                fill="var(--color-surface)"
                stroke={DATA_COLORS.muted}
              />
              <text
                x={pos.x}
                y={pos.y - 12}
                textAnchor="middle"
                fontSize={13}
                fontWeight={600}
                fill={DATA_COLORS.text}
              >
                {nd.name}
              </text>
              <text
                x={pos.x}
                y={pos.y + 6}
                textAnchor="middle"
                fontSize={12}
                fill={DATA_COLORS.muted}
              >
                {`base ${g(nd.base)}`}
              </text>
              {index >= 1 && (
                <text
                  x={pos.x}
                  y={pos.y + 23}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  fill={DATA_COLORS.primary}
                >
                  {`rec. ${g(nd.rec)}`}
                </text>
              )}
            </g>
          );
          return (
            <>
              {kids.map((k, i) => (
                <line
                  key={i}
                  x1={root.x}
                  y1={root.y + 32}
                  x2={k.x}
                  y2={k.y - 32}
                  stroke={DATA_COLORS.muted}
                />
              ))}
              {card(nodes[0] ?? { name: 'Total', base: 0, rec: 0 }, root)}
              {nodes.slice(1).map((nd, i) => card(nd, kids[i] ?? root))}
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
