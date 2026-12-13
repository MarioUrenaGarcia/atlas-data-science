import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { ConceptDriftView } from './ConceptDriftView.tsx';
import { CovariateShiftView } from './CovariateShiftView.tsx';
import { DriftDetectionView } from './DriftDetectionView.tsx';
import { GroupSplitView } from './GroupSplitView.tsx';
import { ImbalanceView } from './ImbalanceView.tsx';
import { LabelShiftView } from './LabelShiftView.tsx';
import { LeakageView } from './LeakageView.tsx';
import { ResampleView } from './ResampleView.tsx';
import { SamplingBiasView } from './SamplingBiasView.tsx';
import type { DatasetProblemsConfig } from './schema.ts';
import { ShiftTypesView } from './ShiftTypesView.tsx';
import { SplitView } from './SplitView.tsx';
import { StratifiedView } from './StratifiedView.tsx';

/** Problems of a dataset that bias a model or its evaluation: imbalance, leakage, splits and shifts. */
export default function DatasetProblemsViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as DatasetProblemsConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'desbalance':
      return (
        <ImbalanceView
          title={title}
          share={config.proporcion ?? 0.05}
          separation={config.separacion ?? 2.2}
          seed={seed}
        />
      );
    case 'remuestreo':
      return (
        <ResampleView
          title={title}
          method={config.metodo}
          share={config.proporcion ?? 0.08}
          weight={config.peso ?? 10}
          neighbors={config.vecinos ?? 5}
          seed={seed}
        />
      );
    case 'fuga':
      return <LeakageView title={title} withLeak={config.conFuga ?? true} seed={seed} />;
    case 'particion':
      if (config.tipo === 'estratificada') return <StratifiedView title={title} seed={seed} />;
      if (config.tipo === 'grupos') return <GroupSplitView title={title} seed={seed} />;
      return <SplitView title={title} testShare={config.prueba ?? 0.2} seed={seed} />;
    case 'cambio':
      if (config.tipo === 'etiquetas')
        return (
          <LabelShiftView
            title={title}
            intensity={config.intensidad ?? 2}
            correct={config.corregir ?? false}
            seed={seed}
          />
        );
      if (config.tipo === 'concepto')
        return (
          <ConceptDriftView
            title={title}
            intensity={config.intensidad ?? 1.5}
            retrain={config.corregir ?? false}
            seed={seed}
          />
        );
      return (
        <CovariateShiftView
          title={title}
          shift={config.intensidad ?? 2}
          correct={config.corregir ?? false}
          seed={seed}
        />
      );
    case 'tipos':
      return (
        <ShiftTypesView
          title={title}
          kind={config.cambio}
          intensity={config.intensidad ?? 1.5}
          seed={seed}
        />
      );
    case 'deteccion':
      return (
        <DriftDetectionView
          title={title}
          shift={config.desplazamiento ?? 0.3}
          scale={config.escala ?? 1}
          seed={seed}
        />
      );
    case 'sesgo':
      return <SamplingBiasView title={title} strength={config.fuerza ?? 2} seed={seed} />;
  }
}
