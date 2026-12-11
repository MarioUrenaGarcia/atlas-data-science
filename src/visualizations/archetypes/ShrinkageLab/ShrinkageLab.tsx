import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { ContractionView } from './ContractionView.tsx';
import { JamesSteinView } from './JamesSteinView.tsx';
import { RiskView } from './RiskView.tsx';
import type { ShrinkageLabConfig } from './schema.ts';

/** Shrinkage estimators: James-Stein for many means, Stein's risk comparison and simple shrinkage toward a target. */
export default function ShrinkageLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as ShrinkageLabConfig;
  const seed = useSeed(defaultSeed(conceptId, 'semilla' in config ? config.semilla : undefined));
  switch (config.modo) {
    case 'james-stein':
      return (
        <JamesSteinView
          title={title}
          p={config.p ?? 10}
          spread={config.dispersion ?? 1}
          center={config.centro ?? 0}
          target={config.objetivo ?? 'cero'}
          seed={seed}
        />
      );
    case 'riesgo':
      return <RiskView title={title} p={config.p ?? 5} seed={seed} />;
    case 'contraccion':
      return (
        <ContractionView
          title={title}
          c={config.c ?? 0.7}
          n={config.n ?? 10}
          sigma={config.sigma ?? 4}
          target={config.objetivo ?? 0}
        />
      );
  }
}
