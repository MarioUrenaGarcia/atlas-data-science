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
  const slider = frame.getByRole('slider', { name: 'Línea de pasos' });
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
  await expect(slider).toHaveAttribute('aria-valuetext', /^Estado inicial/);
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

  // The list is a single tab stop; the arrows move between its steps.
  await expect(steps.locator('button[tabindex="0"]')).toHaveCount(1);
  await steps.locator('[aria-current="step"]').focus();
  await page.keyboard.press('ArrowDown');
  await expect(slider).toHaveValue('2');
  await expect(steps.locator('[aria-current="step"]')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(slider).toHaveValue('0');
  expect(errors).toEqual([]);
});

test('el algoritmo paso a paso vuelve a cualquier iteración con el mismo estado', async ({
  page,
}) => {
  const concept = generatedConcepts().find((node) => node.componente === 'AlgorithmStepper');
  test.skip(!concept, 'No hay una ficha con AlgorithmStepper.');
  if (!concept) return;
  await page.goto(`/concepto/${concept.id}`);
  const frame = page.locator('[aria-label^="Visualización interactiva"]').first();
  const slider = frame.getByRole('slider', { name: 'Línea de pasos' });
  const readouts = frame.getByRole('region', { name: 'Valores' });
  await frame.getByRole('button', { name: 'Saltar al final' }).click();
  await slider.fill('3');
  const atThree = await readouts.innerText();
  await frame.getByRole('button', { name: 'Saltar al final' }).click();
  await slider.fill('3');
  // Coming back to the same step shows exactly the same values.
  await expect.poll(() => readouts.innerText()).toBe(atThree);
});

// An animation that does not declare its length still shows its whole range
// from the first paint: the final step is found before the drawing appears.
test('la línea de pasos va del inicio al paso final real desde que carga', async ({ page }) => {
  const id = 'nivel-de-confianza-y-cobertura';
  test.skip(
    !generatedConcepts().some((node) => node.id === id),
    'La ficha de nivel de confianza no está publicada.',
  );
  await page.goto(`/concepto/${id}`);
  const frame = page.locator('[aria-label^="Visualización interactiva"]').first();
  const slider = frame.getByRole('slider', { name: 'Línea de pasos' });
  await expect(frame).not.toHaveAttribute('aria-busy', 'true');
  await frame.getByRole('button', { name: 'Pausar' }).click();
  const atLoad = Number(await slider.getAttribute('max'));
  expect(atLoad).toBeGreaterThan(100);
  await frame.getByRole('button', { name: 'Saltar al final' }).click();
  await expect(frame.getByText('Simulación terminada')).toBeVisible({ timeout: 30_000 });
  await expect(slider).toHaveValue(String(atLoad));
  await expect(slider).toHaveAttribute('max', String(atLoad));
});
