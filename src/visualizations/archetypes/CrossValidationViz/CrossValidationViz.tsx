import type { VisualizationProps } from '../../types.ts';
import { ComparisonView } from './ComparisonView.tsx';
import { CurvesView } from './CurvesView.tsx';
import { GroupView } from './GroupView.tsx';
import { HoldoutView } from './HoldoutView.tsx';
import { KFoldView } from './KFoldView.tsx';
import { NestedView } from './NestedView.tsx';
import type { CrossValidationConfig } from './schema.ts';
import { StratifiedView } from './StratifiedView.tsx';

/**
 * Validation schemes made visible as folds: hold-out, k-fold, leave one
 * out, stratified, by groups and nested, together with learning and
 * validation curves and the paired comparison of two models.
 */
export default function CrossValidationViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as CrossValidationConfig;
  switch (config.modo) {
    case 'holdout':
      return <HoldoutView config={config} conceptId={conceptId} title={title} />;
    case 'kfold':
      return <KFoldView config={config} conceptId={conceptId} title={title} leaveOneOut={false} />;
    case 'loo':
      return <KFoldView config={config} conceptId={conceptId} title={title} leaveOneOut />;
    case 'estratificada':
      return <StratifiedView config={config} conceptId={conceptId} title={title} />;
    case 'grupos':
      return <GroupView config={config} conceptId={conceptId} title={title} />;
    case 'anidada':
      return <NestedView config={config} conceptId={conceptId} title={title} />;
    case 'aprendizaje':
      return <CurvesView config={config} conceptId={conceptId} title={title} kind="aprendizaje" />;
    case 'validacion':
      return <CurvesView config={config} conceptId={conceptId} title={title} kind="validacion" />;
    case 'comparacion':
      return <ComparisonView config={config} conceptId={conceptId} title={title} />;
  }
}
