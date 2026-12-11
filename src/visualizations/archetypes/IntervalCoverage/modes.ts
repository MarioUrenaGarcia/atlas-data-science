import { normal } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import {
  meanDifferenceInterval,
  predictionInterval,
  proportionInterval,
  tCritical,
  toleranceFactor,
  varianceInterval,
  varianceRatioInterval,
  zCritical,
  type ProportionMethod,
} from '../../../lib/inference/intervals.ts';
import type { Random } from '../../../lib/random/index.ts';
import { mean, standardDeviation, variance } from '../../../lib/stats/index.ts';
import type { ParameterDefinition } from '../../core/parameters.ts';
import type { IntervalCoverageConfig } from './schema.ts';

export type Population = 'normal' | 'colas-pesadas' | 'asimetrica';

/** One simulated interval and whether it captured its target. */
export interface Replicate {
  lower: number;
  upper: number;
  center: number;
  covered: boolean;
  /** Point drawn as the target of this replicate (the parameter or a new observation). */
  target: number;
  tex: string;
}

export type Values = Record<string, number | string | boolean>;

export interface ModeSpec {
  definitions: ParameterDefinition[];
  replicate: (v: Values, g: Random) => Replicate;
  /** Fixed parameter value marked on the axis, or undefined when the target changes. */
  truth: (v: Values) => number | undefined;
  domain: (v: Values) => [number, number];
  axisLabel: string;
  nominal: (v: Values) => number;
  describe: (v: Values) => string;
}

const T3_SCALE = Math.sqrt(3);
/** Content of the tolerance interval: proportion of the population it should contain. */
export const TOLERANCE_CONTENT = 0.9;

/** One draw with mean mu and standard deviation sigma from the chosen population shape. */
export function drawPopulation(
  g: Random,
  population: Population,
  mu: number,
  sigma: number,
): number {
  switch (population) {
    case 'normal':
      return g.normal(mu, sigma);
    case 'colas-pesadas': {
      // A t with 3 degrees of freedom has variance 3, so dividing by sqrt(3) gives unit variance.
      const t = g.normal(0, 1) / Math.sqrt(g.gamma(1.5, 0.5) / 3);
      return mu + (sigma * t) / T3_SCALE;
    }
    case 'asimetrica':
      return mu + sigma * (g.exponential(1) - 1);
  }
}

const level = (v: Values) => Number(v.level);
const f = (x: number, d = 2) => formatNumber(x, d);
const ivTex = (lo: number, hi: number) => `(${f(lo)},\\ ${f(hi)})`;

function levelDefinition(def: number): ParameterDefinition {
  return {
    type: 'number',
    key: 'level',
    label: 'Nivel de confianza',
    symbol: '1 - α',
    min: 0.5,
    max: 0.99,
    step: 0.01,
    default: def,
    digits: 2,
  };
}

function nDefinition(
  key: string,
  label: string,
  def: number,
  min: number,
  max: number,
): ParameterDefinition {
  return {
    type: 'number',
    key,
    label,
    symbol: key === 'n' ? 'n' : key.replace('n', 'n_'),
    min,
    max,
    step: 1,
    default: def,
  };
}

const POPULATION_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'colas-pesadas', label: 'Colas pesadas (t con 3 grados)' },
  { value: 'asimetrica', label: 'Asimétrica (exponencial)' },
];

const PROPORTION_LABELS: Record<ProportionMethod, string> = {
  wald: 'Wald',
  wilson: 'Wilson',
  'clopper-pearson': 'Clopper-Pearson',
  'agresti-coull': 'Agresti-Coull',
  verosimilitud: 'Razón de verosimilitudes',
};

export type IntervalModeConfig = Exclude<IntervalCoverageConfig, { modo: 'region' | 'banda' }>;

export function modeSpec(config: IntervalModeConfig): ModeSpec {
  const lv = config.nivel ?? 0.95;
  switch (config.modo) {
    case 'media': {
      const mu = config.mu ?? 50;
      const sigma = config.sigma ?? 10;
      return {
        definitions: [
          {
            type: 'select',
            key: 'method',
            label: 'Método',
            options: [
              { value: 'z', label: 'z con σ conocida' },
              { value: 't', label: 't con s' },
              { value: 'z-con-s', label: 'z con s (incorrecto con n pequeña)' },
            ],
            default: config.metodo ?? 't',
          },
          nDefinition('n', 'Tamaño de muestra', config.n ?? 10, 2, 200),
          levelDefinition(lv),
          {
            type: 'select',
            key: 'population',
            label: 'Población',
            options: POPULATION_OPTIONS,
            default: config.poblacion ?? 'normal',
          },
        ],
        replicate: (v, g) => {
          const n = Number(v.n);
          const data = Array.from({ length: n }, () =>
            drawPopulation(g, v.population as Population, mu, sigma),
          );
          const m = mean(data);
          const s = standardDeviation(data);
          const method = String(v.method);
          const crit = method === 't' ? tCritical(level(v), n - 1) : zCritical(level(v));
          const spread = method === 'z' ? sigma : s;
          const half = (crit * spread) / Math.sqrt(n);
          const sym = method === 't' ? `t_{${n - 1}}` : 'z';
          const sd = method === 'z' ? '\\sigma' : 's';
          return {
            lower: m - half,
            upper: m + half,
            center: m,
            covered: Math.abs(m - mu) <= half,
            target: mu,
            tex: `\\bar{x} \\pm ${sym}\\,\\frac{${sd}}{\\sqrt{n}} = ${f(m)} \\pm ${f(crit, 3)} \\cdot \\frac{${f(spread)}}{\\sqrt{${n}}} = ${ivTex(m - half, m + half)}`,
          };
        },
        truth: () => mu,
        domain: (v) => {
          const w = (4 * sigma) / Math.sqrt(Math.max(2, Number(v.n))) + sigma * 0.3;
          return [mu - w, mu + w];
        },
        axisLabel: 'Media',
        nominal: level,
        describe: (v) =>
          `intervalos para la media ${mu} con n = ${v.n} y método ${String(v.method)}`,
      };
    }
    case 'proporcion': {
      return {
        definitions: [
          {
            type: 'select',
            key: 'method',
            label: 'Método',
            options: (Object.keys(PROPORTION_LABELS) as ProportionMethod[]).map((value) => ({
              value,
              label: PROPORTION_LABELS[value],
            })),
            default: config.metodo ?? 'wald',
          },
          nDefinition('n', 'Número de ensayos', config.n ?? 30, 5, 500),
          {
            type: 'number',
            key: 'p',
            label: 'Proporción verdadera',
            symbol: 'p',
            min: 0.01,
            max: 0.99,
            step: 0.01,
            default: config.p ?? 0.1,
            digits: 2,
          },
          levelDefinition(lv),
        ],
        replicate: (v, g) => {
          const n = Number(v.n);
          const p = Number(v.p);
          const x = g.binomial(n, p);
          const iv = proportionInterval(x, n, level(v), v.method as ProportionMethod);
          return {
            lower: iv.lower,
            upper: iv.upper,
            center: x / n,
            covered: iv.lower <= p && p <= iv.upper,
            target: p,
            tex: `x = ${x},\\ n = ${n}:\\ \\hat{p} = ${f(x / n, 3)},\\quad \\text{${PROPORTION_LABELS[v.method as ProportionMethod]}}: ${ivTex(iv.lower, iv.upper)}`,
          };
        },
        truth: (v) => Number(v.p),
        domain: (v) => {
          const p = Number(v.p);
          const w =
            4 * Math.sqrt((Math.max(p, 0.05) * (1 - Math.min(p, 0.95))) / Number(v.n)) + 0.05;
          return [Math.max(-0.1, p - w), Math.min(1.1, p + w)];
        },
        axisLabel: 'Proporción',
        nominal: level,
        describe: (v) =>
          `intervalos de ${PROPORTION_LABELS[v.method as ProportionMethod]} para la proporción ${v.p} con n = ${v.n}`,
      };
    }
    case 'varianza': {
      const sigma = config.sigma ?? 2;
      return {
        definitions: [
          nDefinition('n', 'Tamaño de muestra', config.n ?? 10, 3, 200),
          levelDefinition(lv),
          {
            type: 'select',
            key: 'population',
            label: 'Población',
            options: POPULATION_OPTIONS,
            default: config.poblacion ?? 'normal',
          },
        ],
        replicate: (v, g) => {
          const n = Number(v.n);
          const data = Array.from({ length: n }, () =>
            drawPopulation(g, v.population as Population, 0, sigma),
          );
          const iv = varianceInterval(data, level(v));
          const s2 = variance(data);
          return {
            lower: iv.lower,
            upper: iv.upper,
            center: s2,
            covered: iv.lower <= sigma * sigma && sigma * sigma <= iv.upper,
            target: sigma * sigma,
            tex: `\\Big(\\frac{(n-1)s^2}{\\chi^2_{n-1,\\,1-\\alpha/2}},\\ \\frac{(n-1)s^2}{\\chi^2_{n-1,\\,\\alpha/2}}\\Big),\\quad s^2 = ${f(s2)}:\\ ${ivTex(iv.lower, iv.upper)}`,
          };
        },
        truth: () => sigma * sigma,
        domain: (v) => [0, sigma * sigma * (1 + 8 / Math.sqrt(Number(v.n)))],
        axisLabel: 'Varianza',
        nominal: level,
        describe: (v) => `intervalos para la varianza ${f(sigma * sigma)} con n = ${v.n}`,
      };
    }
    case 'diferencia': {
      const delta = config.diferencia ?? 2;
      return {
        definitions: [
          {
            type: 'toggle',
            key: 'pooled',
            label: 'Varianza combinada (supone varianzas iguales)',
            default: config.combinada ?? true,
          },
          nDefinition('n1', 'Tamaño del grupo 1', config.n1 ?? 8, 2, 200),
          nDefinition('n2', 'Tamaño del grupo 2', config.n2 ?? 24, 2, 200),
          {
            type: 'number',
            key: 'sigma1',
            label: 'Desviación del grupo 1',
            symbol: 'σ₁',
            min: 0.5,
            max: 10,
            step: 0.5,
            default: config.sigma1 ?? 4,
            digits: 1,
          },
          {
            type: 'number',
            key: 'sigma2',
            label: 'Desviación del grupo 2',
            symbol: 'σ₂',
            min: 0.5,
            max: 10,
            step: 0.5,
            default: config.sigma2 ?? 1,
            digits: 1,
          },
          levelDefinition(lv),
        ],
        replicate: (v, g) => {
          const x = Array.from({ length: Number(v.n1) }, () => g.normal(delta, Number(v.sigma1)));
          const y = Array.from({ length: Number(v.n2) }, () => g.normal(0, Number(v.sigma2)));
          const iv = meanDifferenceInterval(x, y, level(v), Boolean(v.pooled));
          const d = mean(x) - mean(y);
          return {
            lower: iv.lower,
            upper: iv.upper,
            center: d,
            covered: iv.lower <= delta && delta <= iv.upper,
            target: delta,
            tex: `\\bar{x}_1 - \\bar{x}_2 = ${f(d)},\\quad ${v.pooled ? 'g.l. = n_1 + n_2 - 2' : '\\text{g.l. de Welch}'} = ${f(iv.degrees, 1)}:\\ ${ivTex(iv.lower, iv.upper)}`,
          };
        },
        truth: () => delta,
        domain: (v) => {
          const se = Math.sqrt(
            Number(v.sigma1) ** 2 / Number(v.n1) + Number(v.sigma2) ** 2 / Number(v.n2),
          );
          return [delta - 5 * se, delta + 5 * se];
        },
        axisLabel: 'Diferencia de medias',
        nominal: level,
        describe: (v) =>
          `intervalos para la diferencia de medias ${delta} con grupos de ${v.n1} y ${v.n2} y desviaciones ${v.sigma1} y ${v.sigma2}, ${v.pooled ? 'con varianza combinada' : 'con la corrección de Welch'}`,
      };
    }
    case 'razon': {
      const ratio = config.razon ?? 2;
      return {
        definitions: [
          nDefinition('n1', 'Tamaño del grupo 1', config.n1 ?? 10, 3, 200),
          nDefinition('n2', 'Tamaño del grupo 2', config.n2 ?? 10, 3, 200),
          levelDefinition(lv),
        ],
        replicate: (v, g) => {
          const x = Array.from({ length: Number(v.n1) }, () => g.normal(0, Math.sqrt(ratio)));
          const y = Array.from({ length: Number(v.n2) }, () => g.normal(0, 1));
          const iv = varianceRatioInterval(x, y, level(v));
          const r = variance(x) / variance(y);
          return {
            lower: iv.lower,
            upper: iv.upper,
            center: r,
            covered: iv.lower <= ratio && ratio <= iv.upper,
            target: ratio,
            tex: `\\frac{s_1^2}{s_2^2} = ${f(r)},\\quad \\Big(\\frac{s_1^2/s_2^2}{F_{1-\\alpha/2}},\\ \\frac{s_1^2/s_2^2}{F_{\\alpha/2}}\\Big) = ${ivTex(iv.lower, iv.upper)}`,
          };
        },
        truth: () => ratio,
        domain: (v) => [0, ratio * (1 + 12 / Math.sqrt(Math.min(Number(v.n1), Number(v.n2))))],
        axisLabel: 'Razón de varianzas',
        nominal: level,
        describe: (v) =>
          `intervalos para la razón de varianzas ${ratio} con grupos de ${v.n1} y ${v.n2}`,
      };
    }
    case 'prediccion': {
      const mu = config.mu ?? 100;
      const sigma = config.sigma ?? 15;
      const standard = normal(mu, sigma);
      return {
        definitions: [
          {
            type: 'select',
            key: 'kind',
            label: 'Tipo de intervalo',
            options: [
              { value: 'confianza', label: 'Confianza para la media' },
              { value: 'prediccion', label: 'Predicción de una observación nueva' },
              { value: 'tolerancia', label: 'Tolerancia (90 % de la población)' },
            ],
            default: config.tipo ?? 'prediccion',
          },
          nDefinition('n', 'Tamaño de muestra', config.n ?? 10, 3, 200),
          levelDefinition(lv),
        ],
        replicate: (v, g) => {
          const n = Number(v.n);
          const data = Array.from({ length: n }, () => g.normal(mu, sigma));
          const fresh = g.normal(mu, sigma);
          const m = mean(data);
          const s = standardDeviation(data);
          const kind = String(v.kind);
          if (kind === 'tolerancia') {
            const k = toleranceFactor(n, TOLERANCE_CONTENT, level(v));
            const lower = m - k * s;
            const upper = m + k * s;
            const content = standard.cdf(upper) - standard.cdf(lower);
            return {
              lower,
              upper,
              center: m,
              covered: content >= TOLERANCE_CONTENT,
              target: mu,
              tex: `\\bar{x} \\pm k\\,s = ${f(m)} \\pm ${f(k, 3)} \\cdot ${f(s)} = ${ivTex(lower, upper)},\\quad \\text{contiene el } ${f(100 * content, 1)}\\ \\%\\ \\text{de la población}`,
            };
          }
          if (kind === 'prediccion') {
            const iv = predictionInterval(data, level(v));
            return {
              lower: iv.lower,
              upper: iv.upper,
              center: m,
              covered: iv.lower <= fresh && fresh <= iv.upper,
              target: fresh,
              tex: `\\bar{x} \\pm t_{${n - 1}}\\,s\\sqrt{1 + 1/n} = ${ivTex(iv.lower, iv.upper)},\\quad x_{\\text{nueva}} = ${f(fresh)}`,
            };
          }
          const half = (tCritical(level(v), n - 1) * s) / Math.sqrt(n);
          return {
            lower: m - half,
            upper: m + half,
            center: m,
            covered: Math.abs(m - mu) <= half,
            target: mu,
            tex: `\\bar{x} \\pm t_{${n - 1}}\\,s/\\sqrt{n} = ${ivTex(m - half, m + half)}`,
          };
        },
        truth: (v) => (String(v.kind) === 'prediccion' ? undefined : mu),
        domain: () => [mu - 4.5 * sigma, mu + 4.5 * sigma],
        axisLabel: 'Valor',
        nominal: level,
        describe: (v) =>
          String(v.kind) === 'tolerancia'
            ? `intervalos de tolerancia que deben contener el 90 % de una población normal con media ${mu} y desviación ${sigma}, n = ${v.n}`
            : String(v.kind) === 'prediccion'
              ? `intervalos de predicción para una observación nueva de una normal con media ${mu} y desviación ${sigma}, n = ${v.n}`
              : `intervalos de confianza para la media ${mu}, n = ${v.n}`,
      };
    }
  }
}
