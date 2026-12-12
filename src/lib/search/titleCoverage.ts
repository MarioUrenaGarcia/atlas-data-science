import { editDistance } from '../format/text.ts';
import { processTerm } from './config.ts';

/**
 * BM25 rewards documents that repeat a term in many fields, so variants of a
 * concept ("Distribución de Poisson inflada en ceros") outrank the concept the
 * query names ("Distribución de Poisson"). The ranking is corrected with the
 * share of the title that the matched terms cover. Each title word weighs by
 * its rarity among all titles, so a word shared by dozens of titles, such as
 * "distribución", barely counts and the distinctive word decides.
 */

export type TitleWeights = ReadonlyMap<string, number>;

/** Weight of the title coverage relative to the BM25 score: 1 + weight at full coverage. */
export const TITLE_COVERAGE_WEIGHT = 3;
/**
 * Weight of how central a concept is (how many concepts depend on it). Among
 * titles that a query covers equally, the one more of the Atlas builds on is
 * usually the one being looked for: "exponencial" means the distribution
 * before the exponential family.
 */
export const CENTRALITY_WEIGHT = 0.5;

export function titleTerms(title: string): string[] {
  return title
    .split(/[^\p{L}\p{N}]+/u)
    .map((word) => processTerm(word))
    .filter((term): term is string => term !== null);
}

/** Inverse document frequency of each title term over the given titles. */
export function titleWeights(titles: readonly string[]): TitleWeights {
  const frequency = new Map<string, number>();
  for (const title of titles) {
    for (const term of new Set(titleTerms(title))) {
      frequency.set(term, (frequency.get(term) ?? 0) + 1);
    }
  }
  const weights = new Map<string, number>();
  for (const [term, count] of frequency) {
    weights.set(term, Math.log(1 + titles.length / count));
  }
  return weights;
}

/**
 * How well a word of the index matches a word of the query, between 0 and 1:
 * 1 when they are equal, the share of the word the query typed when it is a
 * prefix, and one minus the relative edit distance for a fuzzy match. Without
 * this, a prefix such as "normal" would cover "normalización" as fully as the
 * word "normal" itself.
 */
export function matchQuality(queryTerm: string, term: string): number {
  if (term === queryTerm) return 1;
  if (term.startsWith(queryTerm)) return queryTerm.length / term.length;
  const length = Math.max(queryTerm.length, term.length);
  return length === 0 ? 0 : Math.max(0, 1 - editDistance(queryTerm, term) / length);
}

/**
 * Share between 0 and 1 of the weighted title terms that the search matched,
 * each counted by how well it matches the query when the query terms are given.
 */
export function titleCoverage(
  title: string,
  matchedTerms: readonly string[],
  weights: TitleWeights,
  queryTerms: readonly string[] = [],
): number {
  const terms = titleTerms(title);
  if (terms.length === 0) return 0;
  const matched = new Set(matchedTerms);
  let total = 0;
  let covered = 0;
  for (const term of terms) {
    const weight = weights.get(term) ?? 1;
    total += weight;
    if (!matched.has(term)) continue;
    const quality =
      queryTerms.length === 0
        ? 1
        : Math.max(...queryTerms.map((query) => matchQuality(query, term)));
    covered += weight * quality;
  }
  return total > 0 ? covered / total : 0;
}

/** Centrality between 0 and 1 from the number of concepts that depend on one. */
export function centrality(descendants: number, maxDescendants: number): number {
  if (maxDescendants <= 0) return 0;
  return Math.log1p(Math.max(0, descendants)) / Math.log1p(maxDescendants);
}

export function rankScore(score: number, coverage: number, central = 0): number {
  return score * (1 + TITLE_COVERAGE_WEIGHT * coverage) * (1 + CENTRALITY_WEIGHT * central);
}
