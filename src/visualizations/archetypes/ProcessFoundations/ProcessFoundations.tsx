import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { FamilyView } from './FamilyView.tsx';
import { FiltrationView } from './FiltrationView.tsx';
import { FiniteDimView } from './FiniteDimView.tsx';
import { GalleryView } from './GalleryView.tsx';
import { GaussianView } from './GaussianView.tsx';
import { IncrementsView } from './IncrementsView.tsx';
import { RealizationView } from './RealizationView.tsx';
import type { ProcessFoundationsConfig } from './schema.ts';
import { StationarityView } from './StationarityView.tsx';
import { StoppingTimeView } from './StoppingTimeView.tsx';

/** Basic notions of stochastic processes, one view per notion. */
export default function ProcessFoundations({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as ProcessFoundationsConfig;
  const seed = defaultSeed(conceptId, config.modo === 'filtracion' ? undefined : config.semilla);
  switch (config.modo) {
    case 'familia':
      return (
        <FamilyView
          title={title}
          process={config.proceso ?? 'caminata'}
          cut={config.corte ?? 0.6}
          realizations={config.realizaciones ?? 120}
          seed={seed}
        />
      );
    case 'galeria':
      return (
        <GalleryView
          title={title}
          processes={config.procesos ?? ['markov', 'poisson', 'ar1', 'browniano']}
          count={config.trayectorias ?? 3}
          seed={seed}
        />
      );
    case 'realizacion':
      return (
        <RealizationView
          title={title}
          steps={config.pasos ?? 20}
          realizations={config.realizaciones ?? 40}
          p={config.p ?? 0.5}
          seed={seed}
        />
      );
    case 'finito-dimensional':
      return (
        <FiniteDimView
          title={title}
          processes={config.procesos ?? ['browniano', 'raiz-por-normal']}
          s={config.s ?? 0.3}
          t={config.t ?? 0.8}
          realizations={config.realizaciones ?? 300}
          seed={seed}
        />
      );
    case 'filtracion':
      return (
        <FiltrationView
          title={title}
          event={config.evento ?? 'toca-el-dos'}
          outcome={config.resultado ?? 'SSAS'}
        />
      );
    case 'tiempo-de-paro':
      return (
        <StoppingTimeView
          title={title}
          rule={config.regla ?? 'primera-llegada'}
          steps={config.pasos ?? 10}
          level={config.nivel ?? 2}
          counterexample={config.contraejemplo ?? false}
          seed={seed}
        />
      );
    case 'estacionariedad':
      return (
        <StationarityView
          title={title}
          process={config.proceso ?? 'ar1-estacionario'}
          paths={config.trayectorias ?? 200}
          steps={config.pasos ?? 40}
          s={config.s ?? 5}
          t={config.t ?? 30}
          seed={seed}
        />
      );
    case 'incrementos':
      return (
        <IncrementsView
          title={title}
          process={config.proceso ?? 'browniano'}
          start1={config.inicio1 ?? 0.2}
          start2={config.inicio2 ?? 1.4}
          length={config.largo ?? 0.5}
          realizations={config.realizaciones ?? 300}
          seed={seed}
        />
      );
    case 'gaussiano':
      return (
        <GaussianView
          title={title}
          kernel={config.nucleo ?? 'cuadratico-exponencial'}
          scale={config.escala ?? 0.2}
          samples={config.muestras ?? 8}
          s={config.s ?? 0.3}
          t={config.t ?? 0.5}
          seed={seed}
        />
      );
  }
}
