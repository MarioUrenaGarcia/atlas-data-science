import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { BayesRiskView } from './BayesRiskView.tsx';
import { LossChoiceView } from './LossChoiceView.tsx';
import { RandomizedView } from './RandomizedView.tsx';
import { RiskView } from './RiskView.tsx';
import type { DecisionRiskVizConfig } from './schema.ts';

/** Statistical decision theory: losses, risk functions, minimax and Bayes rules, randomization. */
export default function DecisionRiskViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as DecisionRiskVizConfig;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  switch (config.modo) {
    case 'perdidas':
      return (
        <LossChoiceView
          title={title}
          loss={config.perdida ?? 'cuadratica'}
          a={config.a ?? 3}
          b={config.b ?? 7}
          seed={seed}
        />
      );
    case 'riesgo':
      return (
        <RiskView
          title={title}
          n={config.n ?? 10}
          loss={config.perdida ?? 'cuadratica'}
          a={config.a ?? 2}
          b={config.b ?? 2}
          highlight={config.destacar ?? 'ninguno'}
          seed={seed}
        />
      );
    case 'bayes':
      return (
        <BayesRiskView
          title={title}
          n={config.n ?? 10}
          a={config.a ?? 2}
          b={config.b ?? 6}
          seed={seed}
        />
      );
    case 'aleatorizadas':
      return (
        <RandomizedView
          title={title}
          n={config.n ?? 10}
          p0={config.p0 ?? 0.1}
          p1={config.p1 ?? 0.3}
          prior={config.previa ?? 0.5}
          seed={seed}
        />
      );
  }
}
