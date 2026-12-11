import { expect, test } from '@playwright/test';
import { generatedConcepts, trackErrors } from './helpers.ts';

// MatrixSteps declares its steps, so its frame shows the timeline: a slider over
// every step, back and forward buttons, and the list of named steps.
test('la línea de pasos permite ir a cualquier paso y volver atrás', async ({ page }) => {
  const concept = generatedConcepts().find((node) => node.componente === 'MatrixSteps');
  test.skip(!concept, 'No hay una ficha con MatrixSteps.');
  if (!concept) return;
  const errors = trackErrors(page);
  await page.goto(`/concepto/${concept.id}`);
  const frame = page.locator('[aria-label^="Visualización interactiva"]').first();
  const slider = frame.getByRole('slider', { name: /^Paso \d+ de \d+$/ });
  await expect(slider).toBeVisible();
  const max = Number(await slider.getAttribute('max'));
  expect(max).toBeGreaterThan(1);

  await frame.getByRole('button', { name: 'Saltar al final' }).click();
  await expect(slider).toHaveValue(String(max));
  await expect(frame.getByText('Simulación terminada')).toBeVisible();

  await frame.getByRole('button', { name: 'Retroceder un paso' }).click();
  await expect(slider).toHaveValue(String(max - 1));

  await frame.focus();
  await page.keyboard.press('Home');
  await expect(slider).toHaveValue('0');
  await expect(frame.getByRole('button', { name: 'Retroceder un paso' })).toBeDisabled();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await expect(slider).toHaveValue('1');
  await page.keyboard.press('End');
  await expect(slider).toHaveValue(String(max));

  const steps = frame.getByRole('list', { name: 'Pasos del proceso' });
  await steps.getByRole('button').nth(1).click();
  await expect(slider).toHaveValue('1');
  await expect(steps.locator('[aria-current="step"]')).toHaveCount(1);
  await expect(slider).toHaveAttribute('aria-valuetext', /^Paso 1 de \d+: .+/);
  expect(errors).toEqual([]);
});
