import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { FrontierView } from './FrontierView.tsx';
import { GradientView } from './GradientView.tsx';
import { LogisticView } from './LogisticView.tsx';
import { MulticlassView } from './MulticlassView.tsx';
import { PerceptronView } from './PerceptronView.tsx';
import type { LinearClassifierLabConfig } from './schema.ts';
import { SoftmaxView } from './SoftmaxView.tsx';

/**
 * Linear classifiers on two-dimensional data: the perceptron rule, logistic
 * regression and its gradient descent, the geometry of a linear boundary, the
 * softmax for several classes and the one against the rest and one against
 * one strategies.
 */
export default function LinearClassifierLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as LinearClassifierLabConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'perceptron':
      return <PerceptronView config={config} title={title} seed={seed} />;
    case 'logistica':
      return <LogisticView config={config} title={title} seed={seed} />;
    case 'gradiente':
      return <GradientView config={config} title={title} seed={seed} />;
    case 'frontera':
      return <FrontierView config={config} title={title} seed={seed} />;
    case 'softmax':
      return <SoftmaxView config={config} title={title} seed={seed} />;
    case 'multiclase':
      return <MulticlassView config={config} title={title} seed={seed} />;
  }
}
