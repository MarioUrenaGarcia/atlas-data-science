import type { VisualizationProps } from '../../types.ts';
import { ConjugacyView } from './ConjugacyView.tsx';
import { DirichletView } from './DirichletView.tsx';
import { NigView } from './NigView.tsx';
import { OneParameterView } from './OneParameterView.tsx';
import type { ConjugateLabConfig } from './schema.ts';

/**
 * Conjugate Bayesian models with a data story: beta-binomial (inspected
 * parts), normal-normal (sensor readings), gamma-Poisson (arrivals per hour),
 * Dirichlet-multinomial (sales by size), normal-inverse-gamma (weighings with
 * unknown mean and variance) and a comparison of a conjugate prior with a
 * non-conjugate one.
 */
export default function ConjugateLab({ params, title }: VisualizationProps) {
  const config = params as unknown as ConjugateLabConfig;
  switch (config.modo) {
    case 'dirichlet':
      return <DirichletView title={title} config={config} />;
    case 'normal-gamma-inversa':
      return <NigView title={title} config={config} />;
    case 'conjugados':
      return <ConjugacyView title={title} config={config} />;
    default:
      return <OneParameterView title={title} config={config} />;
  }
}
