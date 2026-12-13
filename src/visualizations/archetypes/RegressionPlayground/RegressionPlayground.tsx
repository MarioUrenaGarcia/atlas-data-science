import type { VisualizationProps } from '../../types.ts';
import { AdjustedR2View } from './AdjustedR2View.tsx';
import { AssumptionsView } from './AssumptionsView.tsx';
import { BandsView } from './BandsView.tsx';
import { FTestView } from './FTestView.tsx';
import { GaussMarkovView } from './GaussMarkovView.tsx';
import { HatView } from './HatView.tsx';
import { InferenceView } from './InferenceView.tsx';
import { InterpretView } from './InterpretView.tsx';
import { LineView } from './LineView.tsx';
import { MeanReversionView } from './MeanReversionView.tsx';
import { PlaneView } from './PlaneView.tsx';
import { ProjectionView } from './ProjectionView.tsx';
import { R2View } from './R2View.tsx';
import { ResidualsView } from './ResidualsView.tsx';
import type { RegressionConfig } from './schema.ts';
import { SquaresView } from './SquaresView.tsx';
import { SseSurfaceView } from './SseSurfaceView.tsx';
import { SumsView } from './SumsView.tsx';

/**
 * Simple linear regression on the plane: the line through a cloud of
 * observations, the least squares criterion, residuals and the
 * decomposition of the variation, the meaning and uncertainty of the
 * coefficients, bands, regression toward the mean and the assumptions;
 * and multiple regression: the fitted plane, the normal equations, the
 * projection and hat matrices, Gauss-Markov, adjusted R squared and F tests.
 */
export default function RegressionPlayground({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as RegressionConfig;
  switch (config.modo) {
    case 'recta':
      return <LineView config={config} title={title} />;
    case 'cuadrados':
      return <SquaresView config={config} title={title} />;
    case 'residuos':
      return <ResidualsView config={config} title={title} />;
    case 'sumas':
      return <SumsView config={config} title={title} />;
    case 'r2':
      return <R2View config={config} conceptId={conceptId} title={title} />;
    case 'interpretacion':
      return <InterpretView config={config} title={title} />;
    case 'inferencia':
      return <InferenceView config={config} conceptId={conceptId} title={title} />;
    case 'bandas':
      return <BandsView config={config} conceptId={conceptId} title={title} />;
    case 'regresion-a-la-media':
      return <MeanReversionView config={config} conceptId={conceptId} title={title} />;
    case 'supuestos':
      return <AssumptionsView config={config} conceptId={conceptId} title={title} />;
    case 'plano':
      return <PlaneView config={config} conceptId={conceptId} title={title} />;
    case 'superficie':
      return <SseSurfaceView config={config} title={title} />;
    case 'proyeccion':
      return <ProjectionView config={config} title={title} />;
    case 'sombrero':
      return <HatView config={config} title={title} />;
    case 'gauss-markov':
      return <GaussMarkovView config={config} conceptId={conceptId} title={title} />;
    case 'r2-ajustada':
      return <AdjustedR2View config={config} conceptId={conceptId} title={title} />;
    case 'prueba-f':
      return <FTestView config={config} conceptId={conceptId} title={title} />;
  }
}
