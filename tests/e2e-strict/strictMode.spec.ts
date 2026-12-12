import { expect, test, type Page } from '@playwright/test';
import { DEV_PORT } from './ports.ts';

/**
 * Views whose simulation draws random numbers while updating its state. React
 * runs state updaters twice in development; if an updater advances a shared
 * generator, the second run draws different numbers and the readouts no longer
 * match the published site. Each case advances the same steps on both servers
 * and compares the readouts.
 */
const VIEWS = [
  'nivel-de-confianza-y-cobertura',
  'bandas-de-confianza-simultaneas',
  'regiones-de-confianza-multivariadas',
  'cuasi-verosimilitud',
  'estimador-de-james-stein',
  'malinterpretaciones-del-valor-p',
  'error-tipo-i-y-error-tipo-ii',
  'teorema-de-de-finetti',
  'matrices-estocasticas',
];

const STEPS = 12;
const DEV_BASE = `http://localhost:${DEV_PORT}`;

async function readoutsAfterSteps(page: Page, url: string): Promise<string> {
  await page.goto(url);
  const frame = page.locator('[aria-label^="Visualización interactiva"]').first();
  const step = frame.getByRole('button', { name: 'Avanzar un paso' });
  // The frame is busy while it finds the final step of the animation.
  await expect(frame).not.toHaveAttribute('aria-busy', 'true');
  await expect(step).toBeEnabled();
  for (let index = 0; index < STEPS; index += 1) await step.click();
  const readouts = frame.getByRole('region', { name: 'Valores' });
  await expect(readouts).toBeVisible();
  return readouts.innerText();
}

for (const id of VIEWS) {
  test(`${id}: las lecturas coinciden entre desarrollo y el build`, async ({ page }) => {
    const built = await readoutsAfterSteps(page, `/concepto/${id}`);
    const developed = await readoutsAfterSteps(page, `${DEV_BASE}/concepto/${id}`);
    expect(developed).toBe(built);
  });
}
