import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { simpleRegression } from '../../../lib/regression/linear.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const N = 60;
const X_RANGE: [number, number] = [1, 20];
const MORPH_STEPS = 20;
const STEPS_PER_SECOND = 8;
const f3 = (x: number) => formatNumber(x, 3);

type Transform = 'ninguna' | 'log-y' | 'log-x' | 'log-log';

const TRANSFORM_LABELS: Record<Transform, string> = {
  ninguna: 'sin transformar',
  'log-y': 'logaritmo de y',
  'log-x': 'logaritmo de x',
  'log-log': 'logaritmo de x y de y',
};

const apply = (t: Transform, x: number, y: number): [number, number] => [
  t === 'log-x' || t === 'log-log' ? Math.log(x) : x,
  t === 'log-y' || t === 'log-log' ? Math.log(y) : y,
];

interface TransformViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * Transforming variables so a straight line fits. The data follow a power
 * law y = a x^b with multiplicative noise, curved and with a spread that
 * grows with x. Taking logarithms of both variables turns the curve into a
 * line with slope b and makes the spread even. The reproduction morphs the
 * points from the original scale to the transformed one.
 */
export function TransformView({ config, conceptId, title }: TransformViewProps) {
  const names = { x: config.nombres?.x ?? 'x', y: config.nombres?.y ?? 'y' };
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'transformacion',
        label: 'Transformación',
        options: (Object.keys(TRANSFORM_LABELS) as Transform[]).map((value) => ({ value, label: TRANSFORM_LABELS[value] })),
        default: config.transformacion ?? 'log-log',
      },
      num('exponente', 'Exponente verdadero', 'b', 0.2, 2.5, 0.05, initial.exponente ?? 1.5, 2),
      num('ruido', 'Desviación del ruido en escala logarítmica', 'σ', 0.05, 0.8, 0.05, initial.ruido ?? 0.25, 2),
    ],
    [config.transformacion, initial.exponente, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const transform = v.transformacion as Transform;
  const exponent = Number(v.exponente);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const raw = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: N }, () => {
      const x = random.uniform(...X_RANGE);
      return { x, y: 2 * x ** exponent * Math.exp(random.normal(0, sigma)) };
    });
  }, [seed.seed, exponent, sigma]);
  const { index, playback } = useStepTimeline({
    count: MORPH_STEPS,
    rate: STEPS_PER_SECOND,
    resetKey: `${transform}|${seed.seed}|${exponent}|${sigma}`,
    autoplay: false,
    startAtEnd: true,
  });
  const t = index / MORPH_STEPS;
  const transformed = raw.map((p) => apply(transform, p.x, p.y));
  const fit = simpleRegression(transformed.map((p) => p[0]), transformed.map((p) => p[1]));
  const residuals = fit?.residuals ?? [];
  const tx = transformed.map((p) => p[0]);
  const ty = transformed.map((p) => p[1]);
  const rx = raw.map((p) => p.x);
  const ry = raw.map((p) => p.y);
  // Each axis is drawn on its own range, so the morph blends ranges as well as points.
  const range = (values: number[]): [number, number] => {
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = (hi - lo) * 0.08 || 1;
    return [lo - pad, hi + pad];
  };
  const [ax0, ax1] = range(rx);
  const [bx0, bx1] = range(tx);
  const [ay0, ay1] = range(ry);
  const [by0, by1] = range(ty);
  // Points are placed in unit coordinates of each scale and blended, which keeps both ends exact.
  const unit = (value: number, lo: number, hi: number) => (value - lo) / (hi - lo);
  const shown = raw.map((p, i) => ({
    u: (1 - t) * unit(p.x, ax0, ax1) + t * unit(tx[i] ?? 0, bx0, bx1),
    w: (1 - t) * unit(p.y, ay0, ay1) + t * unit(ty[i] ?? 0, by0, by1),
  }));
  // The axes blend from the original ranges to the transformed ones, so both ends carry real numbers.
  const xDomain: [number, number] = [(1 - t) * ax0 + t * bx0, (1 - t) * ax1 + t * bx1];
  const yDomain: [number, number] = [(1 - t) * ay0 + t * by0, (1 - t) * ay1 + t * by1];
  const toX = (u: number) => xDomain[0] + u * (xDomain[1] - xDomain[0]);
  const toY = (w: number) => yDomain[0] + w * (yDomain[1] - yDomain[0]);
  const half = Math.floor(N / 2);
  const order = tx.map((x, i) => ({ x, r: residuals[i] ?? 0 })).sort((a, b) => a.x - b.x);
  const spread = (list: { r: number }[]) => Math.sqrt(list.reduce((s, p) => s + p.r * p.r, 0) / Math.max(1, list.length));
  const ratio = spread(order.slice(half)) / Math.max(1e-12, spread(order.slice(0, half)));
  const xLabel = transform === 'log-x' || transform === 'log-log' ? `log de ${names.x}` : names.x;
  const yLabel = transform === 'log-y' || transform === 'log-log' ? `log de ${names.y}` : names.y;
  const description = fit
    ? `Con ${TRANSFORM_LABELS[transform]}, la recta ajustada tiene pendiente ${f3(fit.slope)} y R cuadrada ${f3(fit.r2)}. ` +
      `La dispersión de los residuos en la mitad derecha es ${f3(ratio)} veces la de la mitad izquierda.`
    : 'Sin ajuste.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Transformación', value: TRANSFORM_LABELS[transform] },
        { label: 'Pendiente ajustada', value: fit ? f3(fit.slope) : 'no definida', color: DATA_COLORS.secondary },
        { label: 'R cuadrada en la escala transformada', value: fit ? f3(fit.r2) : 'no definida' },
        { label: 'Dispersión de residuos, derecha entre izquierda', value: f3(ratio), color: DATA_COLORS.tertiary },
      ]}
      legend={[
        { label: 'Observaciones', color: DATA_COLORS.primary, shape: 'circle' as const },
        { label: 'Recta ajustada en la escala transformada', color: DATA_COLORS.secondary, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          transform === 'log-log'
            ? `\\log y = \\log a + b \\log x:\\quad \\hat{b} = ${fit ? f3(fit.slope) : ''},\\ \\hat{a} = e^{${fit ? f3(fit.intercept) : ''}} = ${fit ? f3(Math.exp(fit.intercept)) : ''}`
            : `\\hat{y}^{*} = ${fit ? f3(fit.intercept) : ''} + ${fit ? f3(fit.slope) : ''}\\,x^{*}`
        }
      />
      <FunctionPlot
        xDomain={xDomain}
        yDomain={yDomain}
        aspect={0.65}
        xLabel={index === MORPH_STEPS ? xLabel : `de ${names.x} a ${xLabel}`}
        label={description}
        curves={
          fit && index === MORPH_STEPS
            ? [{ f: (value: number) => fit.intercept + fit.slope * value, color: DATA_COLORS.secondary, width: 2.5 }]
            : []
        }
        overlay={(scales) => <YAxisTitle box={scales.box} text={index === MORPH_STEPS ? yLabel : names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {shown.map((p, i) => (
              <circle key={i} cx={x(toX(p.u))} cy={y(toY(p.w))} r={3.5} fill={DATA_COLORS.primary} fillOpacity={0.8} />
            ))}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
