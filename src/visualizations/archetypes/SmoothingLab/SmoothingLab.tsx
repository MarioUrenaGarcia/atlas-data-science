import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { BandwidthView } from './BandwidthView.tsx';
import { KdeView } from './KdeView.tsx';
import { LocalRegressionView } from './LocalRegressionView.tsx';
import type { SmoothingLabConfig } from './schema.ts';

/** Kernel smoothing: density estimates, bandwidth choice and local regression. */
export default function SmoothingLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as SmoothingLabConfig;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  switch (config.modo) {
    case 'kde':
      return (
        <KdeView
          title={title}
          n={config.n ?? 20}
          kernel={config.nucleo ?? 'gaussian'}
          factor={config.factor ?? 1}
          shape={config.forma ?? 'bimodal'}
          showTruth={config.verdadera ?? false}
          seed={seed}
        />
      );
    case 'ancho-de-banda':
      return (
        <BandwidthView
          title={title}
          n={config.n ?? 100}
          shape={config.forma ?? 'bimodal'}
          seed={seed}
        />
      );
    case 'nadaraya-watson':
    case 'loess':
      return (
        <LocalRegressionView
          title={title}
          method={config.modo}
          n={config.n ?? 60}
          h={config.modo === 'nadaraya-watson' ? (config.h ?? 3) : 3}
          kernel={config.modo === 'nadaraya-watson' ? (config.nucleo ?? 'gaussian') : 'gaussian'}
          span={config.modo === 'loess' ? (config.span ?? 0.4) : 0.4}
          compare={config.modo === 'loess' ? (config.comparar ?? false) : false}
          seed={seed}
        />
      );
  }
}
