import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { EkfView } from './EkfView.tsx';
import type { KalmanTrackerConfig } from './schema.ts';
import { SquareTransformView } from './SquareTransformView.tsx';
import { StateSpaceView } from './StateSpaceView.tsx';
import { UkfView } from './UkfView.tsx';

/** Tracking in the plane with linear and nonlinear state-space filters. */
export default function KalmanTracker({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as KalmanTrackerConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'espacio-de-estados':
      return (
        <StateSpaceView
          title={title}
          processNoise={config.q ?? 0.02}
          measurementNoise={config.r ?? 2}
          seed={seed}
        />
      );
    case 'extendido':
      return (
        <EkfView
          title={title}
          angleNoise={config.ruidoAngulo ?? 3}
          initialSd={config.incertidumbre ?? 1}
          initialError={config.error ?? 0}
          start={config.inicio}
          seed={seed}
        />
      );
    case 'unscented':
      return (
        <UkfView
          title={title}
          angleSd={config.angulo ?? 30}
          rangeSd={config.distancia ?? 0.02}
          seed={seed}
        />
      );
    case 'unscented-escalar':
      return <SquareTransformView title={title} lambda={config.lambda ?? 2} seed={seed} />;
  }
}
