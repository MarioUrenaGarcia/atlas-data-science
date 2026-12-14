import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { ContaminationView } from './ContaminationView.tsx';
import { InfluenceView } from './InfluenceView.tsx';
import { LossView } from './LossView.tsx';
import { McdView } from './McdView.tsx';
import { RansacView } from './RansacView.tsx';
import { RegressionView } from './RegressionView.tsx';
import type { RobustnessLabConfig } from './schema.ts';

/** Robust statistics: contamination, influence, M-estimation, robust regression, RANSAC and MCD. */
export default function RobustnessLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as RobustnessLabConfig;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  switch (config.modo) {
    case 'contaminacion':
      return (
        <ContaminationView
          title={title}
          n={config.n ?? 40}
          shift={config.desplazamiento ?? 8}
          scale={config.escala ?? false}
          seed={seed}
        />
      );
    case 'influencia':
      return <InfluenceView title={title} n={config.n ?? 20} seed={seed} />;
    case 'perdidas':
      return (
        <LossView
          title={title}
          loss={config.funcion ?? 'huber'}
          k={config.k ?? (config.funcion === 'tukey' ? 4.685 : 1.345)}
          outliers={config.atipicos ?? 3}
          seed={seed}
        />
      );
    case 'regresion':
      return (
        <RegressionView
          title={title}
          outliers={config.atipicos ?? 4}
          kind={config.tipo ?? 'vertical'}
          loss={config.funcion ?? 'tukey'}
          start={config.inicio ?? 'lad'}
          seed={seed}
        />
      );
    case 'ransac':
      return (
        <RansacView
          title={title}
          outlierShare={config.atipicos ?? 0.4}
          threshold={config.umbral ?? 2.5}
          iterations={config.iteraciones ?? 25}
          seed={seed}
        />
      );
    case 'mcd':
      return (
        <McdView
          title={title}
          outlierShare={config.atipicos ?? 0.2}
          hFraction={config.h ?? 0.75}
          seed={seed}
        />
      );
  }
}
