import { useCallback, useMemo } from 'react';
import { twoProportionTest } from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { EstimateHistogram } from '../../shared/EstimateHistogram.tsx';
import { useRepeatedTrials } from '../TrialSimulator/useRepeatedTrials.ts';
import { pct } from './format.ts';
import type { AaConfig } from './schema.ts';

const ALPHA = 0.05;

/**
 * Many A/A tests: both groups receive the same experience. With a correct
 * analysis the p-values are uniform and 5 % fall below 0.05. Counting page
 * views instead of users (several correlated views per user) breaks that.
 */
export function AaView({
  config,
  title,
  conceptId,
}: {
  config: AaConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'unidad',
        label: 'Unidad de análisis',
        options: [
          { value: 'usuarios', label: 'Usuarios (la unidad que se aleatoriza)' },
          { value: 'visitas', label: 'Visitas (varias por usuario)' },
        ],
        default: (config.duplicados ?? 0) > 0 ? 'visitas' : 'usuarios',
      },
      {
        type: 'number',
        key: 'visitas',
        label: 'Visitas adicionales promedio por usuario',
        min: 0,
        max: 5,
        step: 0.5,
        default: config.duplicados ?? 2,
        digits: 1,
        shownWhen: { key: 'unidad', values: ['visitas'] },
      },
    ],
    [config.duplicados],
  );
  const parameters = useParameters(definitions);
  const byViews = parameters.values.unidad === 'visitas';
  const extra = Number(parameters.values.visitas);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const simulate = useCallback(
    (random: Random) => {
      const arm = () => {
        if (!byViews) {
          const n = config.usuariosPorVariante;
          return { units: n, successes: random.binomial(n, config.tasa) };
        }
        let units = 0;
        let successes = 0;
        for (let u = 0; u < config.usuariosPorVariante; u += 1) {
          const converts = random.next() < config.tasa;
          // Every view of a converting user counts as a conversion: the views are perfectly correlated.
          const views = 1 + random.poisson(extra);
          units += views;
          if (converts) successes += views;
        }
        return { units, successes };
      };
      const a = arm();
      const b = arm();
      return twoProportionTest(a.successes, a.units, b.successes, b.units).pValue;
    },
    [config.usuariosPorVariante, config.tasa, byViews, extra],
  );
  const measure = useCallback((p: number) => [p], []);
  const trials = useRepeatedTrials({
    key: `${byViews}|${extra}`,
    seed: seed.seed,
    repetitions: config.experimentos,
    simulate,
    measure,
    rate: 40,
  });
  const ps = trials.series[0] ?? [];
  const significant = ps.filter((p) => p < ALPHA).length;
  const header = `\\text{falsos positivos} = \\frac{\\#\\{p < 0.05\\}}{\\text{pruebas}} = \\frac{${significant}}{${ps.length}} = ${formatNumber(significant / Math.max(1, ps.length), 3)}\\quad (\\text{esperado } 0.05)`;
  const description = `${ps.length} pruebas A/A analizadas por ${byViews ? 'visitas' : 'usuarios'}. ${significant} dieron p menor que 0.05 (${pct(significant / Math.max(1, ps.length), 1)}).`;

  return (
    <VizFrame
      title={title}
      playback={trials.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Pruebas A/A', value: String(ps.length) },
        { label: 'Usuarios por variante', value: String(config.usuariosPorVariante) },
        {
          label: 'Último valor p',
          value: formatNumber(ps[ps.length - 1] ?? Number.NaN, 3),
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Proporción con p < 0.05',
          value: pct(significant / Math.max(1, ps.length), 1),
          color: DATA_COLORS.negative,
        },
      ]}
      legend={[
        { label: 'Valores p de las pruebas A/A', color: DATA_COLORS.secondary },
        { label: 'Región p < 0.05', color: DATA_COLORS.negative },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <EstimateHistogram
        values={ps}
        domain={[0, 1]}
        bins={20}
        band={{ from: 0, to: ALPHA, color: DATA_COLORS.negative }}
        markers={[{ value: ALPHA, label: 'p = 0.05', color: DATA_COLORS.negative }]}
        label={description}
        axisLabel="Valor p (con un análisis correcto, cada barra mide alrededor de 5 %)"
      />
    </VizFrame>
  );
}
