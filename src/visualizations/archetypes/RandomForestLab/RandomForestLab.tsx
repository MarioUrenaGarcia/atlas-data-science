import type { VisualizationProps } from '../../types.ts';
import { AlgorithmView } from './AlgorithmView.tsx';
import { CompareView } from './CompareView.tsx';
import { HyperView } from './HyperView.tsx';
import { IdeaView } from './IdeaView.tsx';
import { ImportanceView } from './ImportanceView.tsx';
import { OobView } from './OobView.tsx';
import type { RandomForestConfig } from './schema.ts';
import { VarianceView } from './VarianceView.tsx';

/**
 * Random forests on two-class data in the plane: why averaging trees lowers
 * variance, the algorithm step by step (bootstrap, random variables at each
 * split, vote), its hyperparameters, the out-of-bag error, variable
 * importance and a comparison with a single tree and with boosting.
 */
export default function RandomForestLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as RandomForestConfig;
  const props = { title, conceptId, config };
  switch (config.modo) {
    case 'idea':
      return <IdeaView {...props} />;
    case 'varianza':
      return <VarianceView {...props} />;
    case 'algoritmo':
      return <AlgorithmView {...props} />;
    case 'hiperparametros':
      return <HyperView {...props} />;
    case 'oob':
      return <OobView {...props} />;
    case 'importancia':
      return <ImportanceView {...props} />;
    case 'comparacion':
      return <CompareView {...props} />;
  }
}
