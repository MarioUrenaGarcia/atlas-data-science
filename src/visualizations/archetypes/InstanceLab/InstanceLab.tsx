import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { ChoiceView } from './ChoiceView.tsx';
import { GaussianView } from './GaussianView.tsx';
import { KdTreeView } from './KdTreeView.tsx';
import { KnnView } from './KnnView.tsx';
import { LshView } from './LshView.tsx';
import type { InstanceLabConfig } from './schema.ts';
import { TextView } from './TextView.tsx';

/**
 * Instance-based and probabilistic classifiers: k nearest neighbors with its
 * metrics, the choice of k and the search structures (KD trees and hashing),
 * Gaussian generative classifiers from the Bayes optimal rule to LDA, QDA and
 * naive Bayes, and naive Bayes for text with Laplace smoothing.
 */
export default function InstanceLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as InstanceLabConfig;
  const seed = defaultSeed(conceptId, 'semilla' in config ? config.semilla : undefined);
  switch (config.modo) {
    case 'knn':
    case 'metricas':
      return <KnnView config={config} title={title} seed={seed} />;
    case 'eleccion-k':
      return <ChoiceView config={config} title={title} seed={seed} />;
    case 'kd-tree':
      return <KdTreeView config={config} title={title} seed={seed} />;
    case 'lsh':
      return <LshView config={config} title={title} seed={seed} />;
    case 'gaussiano':
      return <GaussianView config={config} title={title} seed={seed} />;
    case 'texto':
      return <TextView config={config} title={title} seed={seed} />;
  }
}
