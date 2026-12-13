import type { VisualizationProps } from '../../types.ts';
import { BiplotView } from './BiplotView.tsx';
import { HotellingView } from './HotellingView.tsx';
import { LoadingsView } from './LoadingsView.tsx';
import { MahalanobisView } from './MahalanobisView.tsx';
import { MeanCovarianceView } from './MeanCovarianceView.tsx';
import { PcaProjectionView } from './PcaProjectionView.tsx';
import type { MultivariateDataConfig } from './schema.ts';
import { ScreeView } from './ScreeView.tsx';
import { SvdView } from './SvdView.tsx';

/**
 * Descriptive and inferential tools for samples of several variables: the
 * mean vector and covariance matrix of a cloud in space, the Mahalanobis
 * distance, the one-sample Hotelling T² test with its confidence ellipse, and
 * principal components: projection in 3D, scree plot, loadings and scores,
 * biplot and the singular value decomposition.
 */
export default function MultivariateDataViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as MultivariateDataConfig;
  const props = { title, conceptId, config };
  switch (config.modo) {
    case 'medias':
      return <MeanCovarianceView {...props} />;
    case 'mahalanobis':
      return <MahalanobisView {...props} />;
    case 'hotelling':
      return <HotellingView {...props} />;
    case 'pca':
      return <PcaProjectionView {...props} />;
    case 'sedimentacion':
      return <ScreeView {...props} />;
    case 'cargas':
      return <LoadingsView {...props} />;
    case 'biplot':
      return <BiplotView {...props} />;
    case 'svd':
      return <SvdView {...props} />;
  }
}
