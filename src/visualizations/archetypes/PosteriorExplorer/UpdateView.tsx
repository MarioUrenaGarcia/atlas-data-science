import { useMemo } from 'react';
import { beta } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import svgStyles from '../../core/svg/svg.module.css';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DensityChart, type DensityCurve, type Marker } from './DensityChart.tsx';
import styles from './PosteriorExplorer.module.css';
import { MAX_TRIALS, type PosteriorExplorerConfig } from './schema.ts';
import {
  betaMean,
  betaSd,
  betaTex,
  betaText,
  binomialLikelihood,
  centralInterval,
  densityLimit,
  densityPoints,
  f2,
  f3,
  fShape,
  GRID,
  stepRate,
  successesAfter,
  TABLE_POINTS,
  Z_95,
  type BetaState,
} from './shared.ts';

type UpdateMode = 'paradigmas' | 'prior' | 'verosimilitud' | 'posterior';

interface UpdateViewProps {
  title: string;
  mode: UpdateMode;
  config: PosteriorExplorerConfig;
}

const SHAPE_MAX = 200;
const STRIP_BAND = 64;
const DEFAULT_THRESHOLD: Record<UpdateMode, number> = {
  paradigmas: 0.5,
  prior: 0.1,
  verosimilitud: 0.5,
  posterior: 0.5,
};

const CAPTIONS: Record<UpdateMode, string> = {
  paradigmas:
    'Arriba, el intervalo de Wald (frecuentista) y el intervalo creíble central al 95 % (bayesiano). Abajo, la posterior con el intervalo creíble sombreado. Los datos llegan uno a uno.',
  prior:
    'El prior (relleno) expresa lo que se sabía antes de los datos; la posterior es el resultado de combinarlo con los datos, que llegan uno a uno.',
  verosimilitud:
    'La verosimilitud se dibuja reescalada para que su área sea 1 y pueda compararse con las densidades; el marcador lee su valor sin reescalar.',
  posterior:
    'La posterior (relleno) queda entre el prior y la verosimilitud reescalada, más cerca de la que tenga más información. Sombreado: intervalo creíble central al 95 %.',
};

/**
 * Beta-binomial updating as the data arrive one trial at a time. The four
 * modes share the computation and differ in what they emphasize: the two
 * interval philosophies, the role of the prior, the likelihood as a function
 * of p, or the posterior and its summaries.
 */
export function UpdateView({ title, mode, config }: UpdateViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(() => {
    const list: ParameterDefinition[] = [
      {
        type: 'number',
        key: 'a',
        label: 'Parámetro a del prior',
        symbol: 'a',
        min: 0.5,
        max: SHAPE_MAX,
        step: 0.5,
        digits: 1,
        default: config.a,
      },
      {
        type: 'number',
        key: 'b',
        label: 'Parámetro b del prior',
        symbol: 'b',
        min: 0.5,
        max: SHAPE_MAX,
        step: 0.5,
        digits: 1,
        default: config.b,
      },
      {
        type: 'number',
        key: 'ensayos',
        label: 'Ensayos',
        symbol: 'n',
        min: 0,
        max: MAX_TRIALS,
        step: 1,
        digits: 0,
        default: config.ensayos ?? 10,
      },
      {
        type: 'number',
        key: 'exitos',
        label: 'Éxitos',
        symbol: 'x',
        min: 0,
        max: MAX_TRIALS,
        step: 1,
        digits: 0,
        default: config.exitos ?? 0,
      },
    ];
    if (mode === 'verosimilitud') {
      list.push({
        type: 'number',
        key: 'marcador',
        label: 'Valor de p en el marcador',
        symbol: 'p',
        min: 0.01,
        max: 0.99,
        step: 0.01,
        digits: 2,
        default: config.marcador ?? 0.5,
      });
    }
    return list;
  }, [config.a, config.b, config.ensayos, config.exitos, config.marcador, mode]);
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const prior: BetaState = { a: values.a ?? config.a, b: values.b ?? config.b };
  const n = Math.round(values.ensayos ?? 0);
  // The success slider shares the trial range; extra successes are capped at n.
  const x = Math.min(Math.round(values.exitos ?? 0), n);
  const markerP = values.marcador ?? 0.5;
  const threshold = config.umbral ?? DEFAULT_THRESHOLD[mode];

  const { index: k, playback } = useStepTimeline({
    count: n,
    rate: stepRate(n),
    resetKey: `${mode}|${prior.a}|${prior.b}|${n}|${x}`,
  });
  const s = successesAfter(k, n, x);
  const post: BetaState = { a: prior.a + s, b: prior.b + k - s };
  const uniformPost: BetaState = { a: 1 + s, b: 1 + k - s };

  const priorPoints = useMemo(() => densityPoints({ a: prior.a, b: prior.b }), [prior.a, prior.b]);
  const postPoints = useMemo(() => densityPoints({ a: post.a, b: post.b }), [post.a, post.b]);
  const likePoints = useMemo(
    () => (k === 0 ? GRID.map((p) => ({ x: p, y: 1 })) : densityPoints({ a: s + 1, b: k - s + 1 })),
    [k, s],
  );
  const uniformPoints = useMemo(() => densityPoints({ a: 1 + s, b: 1 + k - s }), [k, s]);

  const [lo, hi] = centralInterval(post);
  const mean = betaMean(post);
  const sd = betaSd(post);
  const exceed = 1 - beta(post.a, post.b).cdf(threshold);
  const priorExceed = 1 - beta(prior.a, prior.b).cdf(threshold);
  const pHat = k > 0 ? s / k : 0;
  const waldHalf = k > 0 ? Z_95 * Math.sqrt((pHat * (1 - pHat)) / k) : 0;
  const wald: [number, number] = [pHat - waldHalf, pHat + waldHalf];
  const mode0 = post.a > 1 && post.b > 1 ? (post.a - 1) / (post.a + post.b - 2) : null;
  const likeAtMarker = binomialLikelihood(markerP, s, k);

  const priorCurve: DensityCurve = {
    key: 'prior',
    points: priorPoints,
    color: DATA_COLORS.neutral,
    dashed: true,
  };
  const postCurve: DensityCurve = {
    key: 'posterior',
    points: postPoints,
    color: DATA_COLORS.secondary,
    fill: mode !== 'prior',
  };
  const likeCurve: DensityCurve = {
    key: 'verosimilitud',
    points: likePoints,
    color: DATA_COLORS.highlight,
    dashed: mode !== 'verosimilitud',
    width: mode === 'verosimilitud' ? 3 : 2,
  };

  let curves: DensityCurve[];
  let markers: Marker[] = [];
  switch (mode) {
    case 'prior':
      curves = [
        { ...priorCurve, color: DATA_COLORS.primary, dashed: false, fill: true },
        postCurve,
        ...(config.comparar
          ? [{ key: 'uniforme', points: uniformPoints, color: DATA_COLORS.tertiary, dashed: true }]
          : []),
      ];
      markers = [{ x: threshold, color: DATA_COLORS.muted, label: `u = ${f2(threshold)}` }];
      break;
    case 'verosimilitud':
      curves = [priorCurve, likeCurve, postCurve];
      markers = [{ x: markerP, color: DATA_COLORS.text, label: `p = ${f2(markerP)}` }];
      break;
    case 'posterior':
      curves = [priorCurve, likeCurve, postCurve];
      markers = [{ x: mean, color: DATA_COLORS.secondary, label: 'media' }];
      break;
    case 'paradigmas':
      curves = [postCurve];
      break;
  }
  const yMax = densityLimit(curves.map((curve) => curve.points));
  const shading =
    mode === 'posterior' || mode === 'paradigmas'
      ? { points: postPoints, from: lo, to: hi, color: DATA_COLORS.secondary }
      : null;

  const dataText = `${s} éxitos en ${k} ensayos`;
  const header = (() => {
    switch (mode) {
      case 'paradigmas':
        return k === 0
          ? `\\text{sin datos: no hay intervalo de Wald;}\\quad ${betaTex(post)}`
          : `\\hat{p} \\pm 1.96\\sqrt{\\tfrac{\\hat{p}(1-\\hat{p})}{${k}}} = [${f3(wald[0])},\\ ${f3(wald[1])}] \\qquad p \\mid x \\sim ${betaTex(post)}:\\ [${f3(lo)},\\ ${f3(hi)}]`;
      case 'prior':
        return `p \\sim ${betaTex(prior)}:\\ \\mathbb{E}[p] = ${f3(betaMean(prior))},\\ P(p > ${f2(threshold)}) = ${f3(priorExceed)} \\;\\longrightarrow\\; ${betaTex(post)}`;
      case 'verosimilitud':
        return `L(p) = \\tbinom{${k}}{${s}}\\, p^{${s}} (1-p)^{${k - s}},\\quad L(${f2(markerP)}) = ${formatNumber(likeAtMarker, 4)}`;
      case 'posterior':
        return `${betaTex(prior)} \\text{ y } ${s} \\text{ de } ${k} \\;\\longrightarrow\\; ${betaTex(post)},\\quad \\mathbb{E}[p \\mid x] = \\tfrac{${fShape(post.a)}}{${fShape(post.a + post.b)}} = ${f3(mean)}`;
    }
  })();

  const readouts = (() => {
    const data = { label: 'Datos', value: `${s} de ${k}` };
    const posterior = { label: 'Posterior', value: betaText(post), color: DATA_COLORS.secondary };
    const interval = { label: 'Intervalo creíble 95 %', value: `[${f3(lo)}, ${f3(hi)}]` };
    switch (mode) {
      case 'paradigmas':
        return [
          data,
          { label: 'Proporción observada', value: k > 0 ? f3(pHat) : 'sin datos' },
          {
            label: 'Intervalo de Wald',
            value: k > 0 ? `[${f3(wald[0])}, ${f3(wald[1])}]` : 'sin datos',
            color: DATA_COLORS.primary,
          },
          { label: 'Media posterior', value: f3(mean), color: DATA_COLORS.secondary },
          interval,
          { label: `P(p > ${f2(threshold)} | datos)`, value: f3(exceed) },
        ];
      case 'prior':
        return [
          data,
          { label: 'Media a priori', value: f3(betaMean(prior)), color: DATA_COLORS.primary },
          { label: 'Desviación a priori', value: f3(betaSd(prior)) },
          { label: `P(p > ${f2(threshold)}) a priori`, value: f3(priorExceed) },
          posterior,
          { label: 'Media posterior', value: f3(mean) },
          ...(config.comparar
            ? [
                {
                  label: 'Media con prior uniforme',
                  value: f3(betaMean(uniformPost)),
                  color: DATA_COLORS.tertiary,
                },
              ]
            : []),
        ];
      case 'verosimilitud':
        return [
          data,
          { label: `L(${f2(markerP)})`, value: formatNumber(likeAtMarker, 4) },
          {
            label: 'Máximo de L',
            value: k > 0 ? `p = ${f3(pHat)}` : 'constante',
            color: DATA_COLORS.highlight,
          },
          { label: 'Área bajo L', value: `1/${k + 1} = ${formatNumber(1 / (k + 1), 4)}` },
          posterior,
        ];
      case 'posterior':
        return [
          data,
          posterior,
          { label: 'Media posterior', value: f3(mean) },
          { label: 'Moda posterior', value: mode0 === null ? 'en un extremo' : f3(mode0) },
          { label: 'Desviación posterior', value: f3(sd) },
          interval,
        ];
    }
  })();

  const legend = curves.map((curve) => ({
    label:
      curve.key === 'prior'
        ? `Prior ${betaText(prior)}`
        : curve.key === 'posterior'
          ? 'Posterior'
          : curve.key === 'uniforme'
            ? 'Posterior con prior uniforme'
            : 'Verosimilitud reescalada',
    color: curve.color,
    shape: curve.dashed ? ('dashed' as const) : ('line' as const),
  }));
  const description =
    `Prior ${betaText(prior)}; datos ${dataText} de ${n}; posterior ${betaText(post)} con media ${f3(mean)} ` +
    `e intervalo creíble al 95 % de ${f3(lo)} a ${f3(hi)}.` +
    (mode === 'paradigmas' && k > 0
      ? ` Intervalo de Wald de ${f3(wald[0])} a ${f3(wald[1])}.`
      : '') +
    (mode === 'verosimilitud'
      ? ` Verosimilitud en p = ${f2(markerP)}: ${formatNumber(likeAtMarker, 4)}.`
      : '');

  const priorDensity = beta(prior.a, prior.b);
  const postDensity = beta(post.a, post.b);
  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values }}
      readouts={readouts}
      legend={legend}
      description={description}
      dataTable={{
        caption: 'Densidades a priori y posterior en algunos valores de p',
        columns: ['p', 'prior', 'posterior'],
        rows: TABLE_POINTS.map((p) => [f2(p), f3(priorDensity.pdf(p)), f3(postDensity.pdf(p))]),
      }}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <DensityChart
        label={description}
        curves={curves}
        yMax={yMax}
        shading={shading}
        markers={markers}
        topBand={mode === 'paradigmas' ? STRIP_BAND : 0}
        extra={
          mode === 'paradigmas'
            ? (scales) => {
                const rows = [
                  {
                    label: 'Wald',
                    color: DATA_COLORS.primary,
                    range: k > 0 ? [Math.max(0, wald[0]), Math.min(1, wald[1])] : null,
                  },
                  { label: 'Creíble', color: DATA_COLORS.secondary, range: [lo, hi] },
                ];
                return (
                  <g aria-hidden="true">
                    {rows.map((row, i) => {
                      const yRow = scales.top + 22 + i * 30;
                      return (
                        <g key={row.label}>
                          <text
                            x={scales.x(row.range?.[0] ?? 0)}
                            y={yRow - 8}
                            className={svgStyles.label}
                            fill={DATA_COLORS.text}
                          >
                            {row.label}
                          </text>
                          {row.range && (
                            <>
                              <line
                                x1={scales.x(row.range[0] ?? 0)}
                                x2={scales.x(row.range[1] ?? 0)}
                                y1={yRow}
                                y2={yRow}
                                stroke={row.color}
                                strokeWidth={4}
                                strokeLinecap="round"
                              />
                              <circle
                                cx={scales.x(i === 0 ? pHat : mean)}
                                cy={yRow}
                                r={5}
                                fill={row.color}
                              />
                            </>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              }
            : undefined
        }
      />
      <p className={styles.caption}>{CAPTIONS[mode]}</p>
    </VizFrame>
  );
}
