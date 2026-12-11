import { MODELS } from '../../../lib/inference/likelihood.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { AsymptoticView } from './AsymptoticView.tsx';
import { CramerRaoView } from './CramerRaoView.tsx';
import { CurveView } from './CurveView.tsx';
import { EmView } from './EmView.tsx';
import { InvarianceView } from './InvarianceView.tsx';
import { MomentsView } from './MomentsView.tsx';
import { DEFAULT_THETA } from './models.ts';
import { NewtonView } from './NewtonView.tsx';
import { ProfileView } from './ProfileView.tsx';
import { QuasiView } from './QuasiView.tsx';
import type { LikelihoodLabConfig } from './schema.ts';
import { ScoreView } from './ScoreView.tsx';

/** Two clusters of Cauchy observations, so the log-likelihood has two local maxima. */
const NEWTON_DATA = [-4.6, -3.8, 0.7, 1.3, 2.2, 2.6];

/** Likelihood-based estimation: curve, score, information, efficiency, asymptotics, numerical fitting, profile and quasi-likelihood. */
export default function LikelihoodLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as LikelihoodLabConfig;
  const seed = useSeed(defaultSeed(conceptId, 'semilla' in config ? config.semilla : undefined));
  switch (config.modo) {
    case 'verosimilitud':
    case 'informacion': {
      const model = MODELS[config.modelo];
      return (
        <CurveView
          title={title}
          model={model}
          theta={config.theta ?? DEFAULT_THETA[model.id]}
          nMax={config.modo === 'verosimilitud' ? (config.nMaximo ?? 100) : (config.n ?? 50)}
          logScale={config.modo === 'verosimilitud' ? (config.escalaLog ?? false) : true}
          showCurvature={config.modo === 'informacion'}
          seed={seed}
        />
      );
    }
    case 'score': {
      const model = MODELS[config.modelo];
      return (
        <ScoreView
          title={title}
          model={model}
          theta={config.theta ?? DEFAULT_THETA[model.id]}
          n={config.n ?? 20}
          seed={seed}
        />
      );
    }
    case 'cramer-rao': {
      const model = MODELS[config.modelo];
      return (
        <CramerRaoView
          title={title}
          model={model}
          theta={config.theta ?? DEFAULT_THETA[model.id]}
          nMax={config.nMaximo ?? 200}
          seed={seed}
        />
      );
    }
    case 'asintotica': {
      const model = MODELS[config.modelo];
      return (
        <AsymptoticView
          title={title}
          model={model}
          theta={config.theta ?? DEFAULT_THETA[model.id]}
          n={config.n ?? 30}
          seed={seed}
        />
      );
    }
    case 'invariancia': {
      const model = MODELS[config.modelo];
      return (
        <InvarianceView
          title={title}
          model={model}
          theta={config.theta ?? DEFAULT_THETA[model.id]}
          n={config.n ?? 20}
          transform={config.transformacion ?? 'logaritmo'}
          seed={seed}
        />
      );
    }
    case 'newton':
      return (
        <NewtonView title={title} data={config.datos ?? NEWTON_DATA} start={config.inicio ?? 0} />
      );
    case 'em':
      return (
        <EmView title={title} n={config.n ?? 300} separation={config.separacion ?? 3} seed={seed} />
      );
    case 'momentos':
      return (
        <MomentsView
          title={title}
          shape={config.forma ?? 3}
          rate={config.tasa ?? 1.5}
          nMax={config.nMaximo ?? 500}
          seed={seed}
        />
      );
    case 'perfil':
      return (
        <ProfileView
          title={title}
          n={config.n ?? 12}
          mu={config.mu ?? 50}
          sigma={config.sigma ?? 8}
          seed={seed}
        />
      );
    case 'cuasi':
      return (
        <QuasiView
          title={title}
          lambda={config.lambda ?? 4}
          n={config.n ?? 40}
          dispersion={config.dispersion ?? 3}
          seed={seed}
        />
      );
  }
}
