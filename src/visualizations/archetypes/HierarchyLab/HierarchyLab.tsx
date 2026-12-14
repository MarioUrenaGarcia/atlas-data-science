import type { VisualizationProps } from '../../types.ts';
import { EmpiricalView } from './EmpiricalView.tsx';
import { HierarchicalView } from './HierarchicalView.tsx';
import { PoolingView } from './PoolingView.tsx';
import type { HierarchyLabConfig } from './schema.ts';
import { ShrinkageView } from './ShrinkageView.tsx';

/**
 * Normal hierarchical models for group estimates with known standard
 * errors: how the between-group spread is learned, how estimates shrink
 * toward the common mean, the three kinds of pooling and empirical Bayes.
 */
export default function HierarchyLab({ params, title }: VisualizationProps) {
  const config = params as unknown as HierarchyLabConfig;
  switch (config.modo) {
    case 'jerarquico':
      return <HierarchicalView title={title} config={config} />;
    case 'contraccion':
      return <ShrinkageView title={title} config={config} />;
    case 'agrupamiento':
      return <PoolingView title={title} config={config} />;
    case 'bayes-empirico':
      return <EmpiricalView title={title} config={config} />;
  }
}
