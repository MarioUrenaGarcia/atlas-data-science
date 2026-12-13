import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { ExtinctionView } from './ExtinctionView.tsx';
import type { GaltonWatsonConfig } from './schema.ts';
import { TreeView } from './TreeView.tsx';

/** Galton-Watson branching: family trees and the extinction probability as a fixed point. */
export default function GaltonWatson({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as GaltonWatsonConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  const law = config.ley ?? 'poisson';
  const mean = config.media ?? 1.3;
  if (config.modo === 'arbol') {
    return (
      <TreeView
        title={title}
        law={law}
        mean={mean}
        generations={config.generaciones ?? 8}
        seed={seed}
      />
    );
  }
  return (
    <ExtinctionView
      title={title}
      law={law}
      mean={mean}
      generations={config.generaciones ?? 25}
      families={config.familias ?? 800}
      seed={seed}
    />
  );
}
