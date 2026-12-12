import type { PairSpec } from '../../../lib/stats/pairs.ts';
import type { GeneratorSpec } from './schema.ts';

/** Translates the declarative generator of the frontmatter into the library spec. */
export function pairSpec(generator: GeneratorSpec): PairSpec {
  const range = generator.rango;
  return {
    shape: generator.tipo,
    n: generator.n,
    ...(generator.ruido === undefined ? {} : { noise: generator.ruido }),
    ...(generator.pendiente === undefined ? {} : { slope: generator.pendiente }),
    ...(range
      ? {
          range: {
            x: { min: range.x.min, max: range.x.max, decimals: range.x.decimales },
            y: { min: range.y.min, max: range.y.max, decimals: range.y.decimales },
          },
        }
      : {}),
  };
}
