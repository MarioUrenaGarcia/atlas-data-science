import type { VisualizationProps } from '../../types.ts';
import { HotellingView } from './HotellingView.tsx';
import { MahalanobisView } from './MahalanobisView.tsx';
import { MeanCovarianceView } from './MeanCovarianceView.tsx';
import type { MultivariateDataConfig } from './schema.ts';

/**
 * Descriptive and inferential tools for samples of several variables: the
 * mean vector and covariance matrix of a cloud in space, the Mahalanobis
 * distance and the one-sample Hotelling T² test with its confidence ellipse.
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
  }
}
