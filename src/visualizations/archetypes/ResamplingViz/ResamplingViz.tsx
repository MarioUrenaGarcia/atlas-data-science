import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { BlockView } from './BlockView.tsx';
import { BootstrapView } from './BootstrapView.tsx';
import { CoverageView } from './CoverageView.tsx';
import { IntervalsView } from './IntervalsView.tsx';
import { JackknifeView } from './JackknifeView.tsx';
import { PermutationView } from './PermutationView.tsx';
import type { ResamplingVizConfig } from './schema.ts';
import { SubsamplingView } from './SubsamplingView.tsx';

/** Resampling methods: bootstrap, its intervals, jackknife, blocks, subsampling and permutations. */
export default function ResamplingViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as ResamplingVizConfig;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  switch (config.modo) {
    case 'bootstrap':
    case 'parametrico':
      return (
        <BootstrapView
          title={title}
          parametric={config.modo === 'parametrico'}
          n={config.n ?? 12}
          statistic={config.estadistico ?? 'media'}
          model={config.modo === 'parametrico' ? (config.modelo ?? 'exponencial') : 'exponencial'}
          B={config.replicas ?? 200}
          showInterval={config.modo === 'bootstrap' ? (config.intervalo ?? false) : false}
          compare={config.modo === 'bootstrap' ? (config.comparar ?? false) : true}
          seed={seed}
        />
      );
    case 'intervalos':
      return (
        <IntervalsView
          title={title}
          n={config.n ?? 15}
          statistic={config.estadistico ?? 'media'}
          method={config.metodo ?? 'percentil'}
          B={config.replicas ?? 1000}
          seed={seed}
        />
      );
    case 'cobertura':
      return (
        <CoverageView
          title={title}
          n={config.n ?? 12}
          statistic={config.estadistico ?? 'media'}
          method={config.metodo ?? 'percentil'}
          seed={seed}
        />
      );
    case 'jackknife':
      return (
        <JackknifeView
          title={title}
          n={config.n ?? 10}
          statistic={config.estadistico ?? 'media'}
          outlier={config.atipico ?? false}
          seed={seed}
        />
      );
    case 'bloques':
      return (
        <BlockView
          title={title}
          blockLength={config.longitud ?? 6}
          phi={config.phi ?? 0.7}
          seed={seed}
        />
      );
    case 'submuestreo':
      return (
        <SubsamplingView
          title={title}
          n={config.n ?? 100}
          b={config.b ?? 15}
          statistic={config.estadistico ?? 'maximo'}
          seed={seed}
        />
      );
    case 'permutacion':
      return (
        <PermutationView
          title={title}
          n={config.n ?? 8}
          effect={config.efecto ?? 1}
          statistic={config.estadistico ?? 'media'}
          seed={seed}
        />
      );
  }
}
