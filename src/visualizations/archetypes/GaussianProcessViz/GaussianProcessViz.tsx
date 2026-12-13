import type { VisualizationProps } from '../../types.ts';
import { ClassificationView } from './ClassificationView.tsx';
import { CovarianceView } from './CovarianceView.tsx';
import { HyperparamView } from './HyperparamView.tsx';
import { RegressionView } from './RegressionView.tsx';
import type { GaussianProcessConfig } from './schema.ts';
import { SparseView } from './SparseView.tsx';

const DEFAULT_SEED = 3;
const DEFAULT_SCALE = 1;
const DEFAULT_NOISE = 0.01;
const DEFAULT_DATA = 60;

/** Gaussian processes: regression, covariance functions, hyperparameters, classification and sparse approximations. */
export default function GaussianProcessViz({ params, title }: VisualizationProps) {
  const config = params as unknown as GaussianProcessConfig;
  switch (config.modo) {
    case 'regresion':
      return (
        <RegressionView
          title={title}
          points={config.puntos}
          kernelId={config.nucleo ?? 'rbf'}
          lengthScale={config.escala ?? DEFAULT_SCALE}
          noise={config.ruido ?? DEFAULT_NOISE}
          seed={config.semilla ?? DEFAULT_SEED}
        />
      );
    case 'covarianza':
      return (
        <CovarianceView
          title={title}
          kernelId={config.nucleo}
          seed={config.semilla ?? DEFAULT_SEED}
        />
      );
    case 'hiperparametros':
      return (
        <HyperparamView
          title={title}
          points={config.puntos}
          noise={config.ruido ?? DEFAULT_NOISE}
        />
      );
    case 'clasificacion':
      return (
        <ClassificationView
          title={title}
          points={config.puntos}
          lengthScale={config.escala ?? DEFAULT_SCALE}
        />
      );
    case 'dispersos':
      return (
        <SparseView
          title={title}
          count={config.datos ?? DEFAULT_DATA}
          seed={config.semilla ?? DEFAULT_SEED}
        />
      );
  }
}
