import { useMemo } from 'react';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { BandView } from './BandView.tsx';
import { CoverageView } from './CoverageView.tsx';
import { modeSpec, type IntervalModeConfig } from './modes.ts';
import { RegionView } from './RegionView.tsx';
import type { IntervalCoverageConfig } from './schema.ts';

/** Repeated confidence, prediction and tolerance intervals, regions and bands with their running coverage. */
export default function IntervalCoverage({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as IntervalCoverageConfig;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const configKey = JSON.stringify(config);
  // The spec carries parameter definitions, so it is rebuilt only when the configuration changes.
  const spec = useMemo(() => {
    const parsed = JSON.parse(configKey) as IntervalCoverageConfig;
    return parsed.modo === 'region' || parsed.modo === 'banda'
      ? undefined
      : modeSpec(parsed as IntervalModeConfig);
  }, [configKey]);
  if (config.modo === 'region')
    return (
      <RegionView
        title={title}
        n={config.n ?? 10}
        rho={config.rho ?? 0.6}
        level={config.nivel ?? 0.95}
        seed={seed}
      />
    );
  if (config.modo === 'banda')
    return <BandView title={title} n={config.n ?? 50} level={config.nivel ?? 0.95} seed={seed} />;
  if (!spec) return null;
  return (
    <CoverageView
      title={title}
      spec={spec}
      proportionCurve={config.modo === 'proporcion'}
      seed={seed}
    />
  );
}
