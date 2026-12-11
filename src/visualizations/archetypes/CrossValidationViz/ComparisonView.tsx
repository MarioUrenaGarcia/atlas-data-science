import { useMemo, useState } from 'react';
import { kFoldAssignment, pairedT } from '../../../lib/ml/validation.ts';
import { studentT } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import { foldErrors, meanAndSd, sineData } from './cvCore.ts';
import type { CrossValidationConfig } from './schema.ts';

const FOLDS_PER_SECOND = 2;
const SPLIT_SALT = 0x5d3c;
const f3 = (x: number) => formatNumber(x, 3);

interface ComparisonViewProps {
  config: CrossValidationConfig;
  conceptId: string;
  title: string;
}

/**
 * Comparing two models on the same folds. Each fold gives a pair of
 * errors, and the pairs are joined by a line: if most lines slope the
 * same way, one model is consistently better. The paired t test on the
 * fold differences gives a p-value, with the caveat that folds share
 * training data, so the differences are not independent and the test
 * tends to be overconfident.
 */
export function ComparisonView({ config, conceptId, title }: ComparisonViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('gradoA', 'Grado del modelo A', 'd_A', 1, 9, 1, initial.gradoA ?? 3, 0),
      num('gradoB', 'Grado del modelo B', 'd_B', 1, 9, 1, initial.gradoB ?? 5, 0),
      num('k', 'Número de pliegues', 'k', 3, 20, 1, initial.k ?? 10, 0),
      num('n', 'Tamaño de la muestra', 'n', 30, 300, 10, initial.n ?? 80, 0),
      num('ruido', 'Desviación del ruido', 'σ', 0.1, 1, 0.05, initial.ruido ?? 0.3, 2),
    ],
    [initial.gradoA, initial.gradoB, initial.k, initial.n, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const k = Number(v.k);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => sineData(seed.seed, n, sigma), [seed.seed, n, sigma]);
  const folds = useMemo(() => kFoldAssignment(n, k, new Random((seed.seed ^ SPLIT_SALT) >>> 0)), [n, k, seed.seed]);
  const errorsA = useMemo(() => foldErrors(data, folds, k, { kind: 'polinomio', degree: Number(v.gradoA) }), [data, folds, k, v.gradoA]);
  const errorsB = useMemo(() => foldErrors(data, folds, k, { kind: 'polinomio', degree: Number(v.gradoB) }), [data, folds, k, v.gradoB]);
  const diffs = errorsA.map((a, i) => a - (errorsB[i] ?? 0));
  const test = pairedT(diffs);
  const pValue = test.sd === 0 ? 1 : 2 * (1 - studentT(test.df).cdf(Math.abs(test.t)));
  const winsB = diffs.filter((d) => d > 0).length;
  const [active, setActive] = useState(0);
  const playback = usePlayback({
    step: () => setActive((a) => Math.min(k - 1, a + 1)),
    reset: () => setActive(0),
    rate: FOLDS_PER_SECOND,
    done: active >= k - 1,
    autoplay: false,
  });
  const meanA = meanAndSd(errorsA).mean;
  const meanB = meanAndSd(errorsB).mean;
  const description =
    `Modelo A, grado ${v.gradoA}: error medio ${f3(meanA)}. Modelo B, grado ${v.gradoB}: ${f3(meanB)}. B es mejor en ${winsB} de ${k} pliegues. ` +
    `Diferencia media ${f3(test.mean)}, t = ${formatNumber(test.t, 2)} con ${test.df} grados de libertad y valor p ${f3(pValue)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Error medio de A', value: f3(meanA), color: DATA_COLORS.primary },
        { label: 'Error medio de B', value: f3(meanB), color: DATA_COLORS.secondary },
        { label: 'Pliegues en que B gana', value: `${winsB} de ${k}` },
        { label: 'Diferencia media (A - B)', value: f3(test.mean) },
        { label: 'Estadístico t pareado', value: formatNumber(test.t, 2) },
        { label: 'Valor p (bilateral)', value: f3(pValue) },
      ]}
      legend={[
        { label: 'Pliegue donde gana B', color: DATA_COLORS.secondary, shape: 'line' as const },
        { label: 'Pliegue donde gana A', color: DATA_COLORS.primary, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`t = \\frac{\\bar d}{s_d / \\sqrt{${k}}} = \\frac{${f3(test.mean)}}{${f3(test.sd)} / \\sqrt{${k}}} = ${formatNumber(test.t, 2)},\\quad p = ${f3(pValue)}`}
      />
      <ChartSvg label={description} aspect={0.55} minHeight={240} maxHeight={380} margins={{ left: 60, right: 60 }}>
        {(box) => {
          const all = [...errorsA, ...errorsB];
          const lo = Math.min(...all);
          const hi = Math.max(...all);
          const y = (e: number) => box.inner.top + box.inner.height * (1 - (e - lo) / (hi - lo || 1));
          const xa = box.inner.left + box.inner.width * 0.25;
          const xb = box.inner.left + box.inner.width * 0.75;
          return (
            <g aria-hidden="true">
              <text x={xa} y={box.inner.top + box.inner.height + 18} textAnchor="middle" fontSize={13} fill="var(--color-text)">{`A (grado ${v.gradoA})`}</text>
              <text x={xb} y={box.inner.top + box.inner.height + 18} textAnchor="middle" fontSize={13} fill="var(--color-text)">{`B (grado ${v.gradoB})`}</text>
              {errorsA.map((a, i) => {
                const b = errorsB[i] ?? 0;
                const color = b < a ? DATA_COLORS.secondary : DATA_COLORS.primary;
                return (
                  <g key={i} opacity={i === active ? 1 : 0.55}>
                    <line x1={xa} y1={y(a)} x2={xb} y2={y(b)} stroke={color} strokeWidth={i === active ? 3 : 1.5} />
                    <circle cx={xa} cy={y(a)} r={4} fill={DATA_COLORS.primary} />
                    <circle cx={xb} cy={y(b)} r={4} fill={DATA_COLORS.secondary} />
                  </g>
                );
              })}
              <text x={box.inner.left - 8} y={y(hi) + 4} textAnchor="end" fontSize={11} fill="var(--color-text-muted)">{f3(hi)}</text>
              <text x={box.inner.left - 8} y={y(lo) + 4} textAnchor="end" fontSize={11} fill="var(--color-text-muted)">{f3(lo)}</text>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
