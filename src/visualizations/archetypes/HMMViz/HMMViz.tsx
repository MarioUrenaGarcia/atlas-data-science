import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { BaumWelchView } from './BaumWelchView.tsx';
import { ForwardBackwardView } from './ForwardBackwardView.tsx';
import { ModelView } from './ModelView.tsx';
import { ParticleView } from './ParticleView.tsx';
import type { HMMVizConfig } from './schema.ts';
import { ViterbiView } from './ViterbiView.tsx';

/**
 * Hidden Markov models: the generative mechanism, filtering and smoothing
 * with forward-backward, decoding with Viterbi, parameter estimation with
 * Baum-Welch and particle filtering for continuous hidden states.
 */
export default function HMMViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as HMMVizConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'modelo':
      return <ModelView config={config} title={title} seed={seed} />;
    case 'forward-backward':
      return <ForwardBackwardView config={config} title={title} seed={seed} />;
    case 'viterbi':
      return <ViterbiView config={config} title={title} seed={seed} />;
    case 'baum-welch':
      return <BaumWelchView config={config} title={title} seed={seed} />;
    case 'particulas':
      return <ParticleView config={config} title={title} seed={seed} />;
  }
}
