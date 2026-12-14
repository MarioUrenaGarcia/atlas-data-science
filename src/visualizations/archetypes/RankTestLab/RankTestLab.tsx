import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { FriedmanView } from './FriedmanView.tsx';
import { HodgesLehmannView } from './HodgesLehmannView.tsx';
import { PairedView } from './PairedView.tsx';
import { PowerCompareView } from './PowerCompareView.tsx';
import { RankingView } from './RankingView.tsx';
import { RunsView } from './RunsView.tsx';
import type { RankTestLabConfig } from './schema.ts';
import { UStatisticView } from './UStatisticView.tsx';

/** Rank-based tests and estimators: data turned into ranks, signs, runs and pair averages. */
export default function RankTestLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as RankTestLabConfig;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  switch (config.modo) {
    case 'rangos':
      return (
        <RankingView
          title={title}
          k={config.grupos ?? 2}
          n={config.n ?? 8}
          effect={config.efecto ?? 1}
          shape={config.forma ?? 'normal'}
          outlier={config.atipico ?? false}
          seed={seed}
        />
      );
    case 'pareadas':
      return (
        <PairedView
          title={title}
          test={config.prueba ?? 'wilcoxon'}
          n={config.n ?? 10}
          effect={config.efecto ?? -1}
          shape={config.forma ?? 'normal'}
          seed={seed}
        />
      );
    case 'friedman':
      return (
        <FriedmanView
          title={title}
          b={config.bloques ?? 6}
          k={config.tratamientos ?? 3}
          effect={config.efecto ?? 1.5}
          blockSpread={config.bloque ?? 3}
          seed={seed}
        />
      );
    case 'rachas':
      return (
        <RunsView
          title={title}
          n={config.n ?? 30}
          persistence={config.persistencia ?? 0.5}
          seed={seed}
        />
      );
    case 'hodges-lehmann':
      return (
        <HodgesLehmannView
          title={title}
          samples={config.muestras ?? 1}
          n={config.n ?? 8}
          effect={config.efecto ?? 1}
          outliers={config.atipicos ?? 0}
          seed={seed}
        />
      );
    case 'estadistico-u':
      return (
        <UStatisticView
          title={title}
          n={config.n ?? 10}
          kernel={config.nucleo ?? 'varianza'}
          shape={config.forma ?? 'normal'}
          seed={seed}
        />
      );
    case 'comparacion':
      return (
        <PowerCompareView
          title={title}
          n={config.n ?? 15}
          effect={config.efecto ?? 1}
          shape={config.forma ?? 'normal'}
          seed={seed}
        />
      );
  }
}
