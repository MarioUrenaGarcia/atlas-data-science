/** Relative tolerance when deciding that a value sits on the slider grid. */
const TOLERANCE = 1e-9;
/** Mantissas of the round steps tried in each decade, from coarse to fine. */
const MANTISSAS = [5, 2, 1] as const;
/** Finest step considered; values written in the frontmatter never need more digits. */
const FINEST = 1e-6;

function onGrid(min: number, step: number, value: number): boolean {
  const steps = (value - min) / step;
  return Math.abs(steps - Math.round(steps)) <= TOLERANCE * Math.max(1, Math.abs(steps));
}

/**
 * Largest round step, no larger than the preferred one, that puts every given
 * value exactly on the grid min + k * step. Controls snap their values to
 * that grid, so a coarser step would move the numbers of an example or a
 * case (500 would turn into 501) and the chart would stop matching the text.
 * Integer controls keep integer steps.
 */
export function fitStep(
  min: number,
  preferred: number,
  values: readonly (number | undefined)[],
  integer = false,
): number {
  const targets = values.filter(
    (value): value is number => typeof value === 'number' && Number.isFinite(value),
  );
  const fits = (step: number) => targets.every((value) => onGrid(min, step, value));
  if (fits(preferred)) return preferred;
  let decade = 10 ** Math.floor(Math.log10(preferred));
  while (decade >= (integer ? 1 : FINEST)) {
    for (const mantissa of MANTISSAS) {
      const step = Number((mantissa * decade).toPrecision(1));
      if (step <= preferred && (!integer || Number.isInteger(step)) && fits(step)) return step;
    }
    decade /= 10;
  }
  return integer ? 1 : FINEST;
}
