import { expect, test } from '@playwright/test';
import { generatedConcepts } from './helpers.ts';

test('Ctrl+K abre la búsqueda y Escape la cierra', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Atajo de teclado de escritorio.');
  await page.goto('/');
  // Wait for the application to mount so the global shortcut listener exists.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Búsqueda de conceptos' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('searchbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  // The palette unmounts after closing; reopening is only meaningful once it is gone.
  await expect(page.locator('dialog')).toHaveCount(0);
  await page.keyboard.press('/');
  await expect(dialog).toBeVisible();
});

test('el botón de búsqueda del encabezado abre la paleta', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Buscar conceptos' }).click();
  await expect(page.getByRole('dialog', { name: 'Búsqueda de conceptos' })).toBeVisible();
});

test('la búsqueda encuentra conceptos sin acentos y abre la ficha con Enter', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Navegación con teclado de escritorio.');
  const concept = generatedConcepts()[0];
  test.skip(!concept, 'Todavía no hay fichas generadas.');
  if (!concept) return;
  const query = concept.titulo
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase();
  await page.goto('/');
  // Wait for the application to mount so the global shortcut listener exists.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('searchbox').fill(query);
  await expect(
    dialog.getByRole('link', { name: concept.titulo, exact: false }).first(),
  ).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/concepto\//);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('la página de resultados conserva la consulta en la URL', async ({ page }) => {
  await page.goto('/');
  const main = page.getByRole('main');
  await main.getByRole('searchbox').fill('probabilidad');
  await main.getByRole('button', { name: 'Buscar' }).click();
  await expect(page).toHaveURL(/\/buscar\?q=probabilidad/);
  await expect(main.getByText(/resultado/).first()).toBeVisible();
});

test('una consulta mal escrita muestra primero el concepto que nombra', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Atajo de teclado de escritorio.');
  test.skip(
    !generatedConcepts().some((concept) => concept.id === 'distribucion-de-poisson'),
    'La ficha de la distribución de Poisson no está publicada.',
  );
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Búsqueda de conceptos' });
  await dialog.getByRole('searchbox').fill('poison');
  // "Distribución de Poisson" and "Proceso de Poisson" are both named by the
  // query, and the palette groups results by module. What must hold is that a
  // Poisson concept comes first and that a variant, such as the zero-inflated
  // distribution, never comes before the concept the query names.
  // Each result links to the concept and to its route; only the first count.
  const results = dialog.locator('a[href*="/concepto/"]');
  await expect(results.first()).toContainText('Poisson');
  const titles = (await results.allInnerTexts()).map((text) => text.split('\n')[0]?.trim());
  const named = titles.indexOf('Distribución de Poisson');
  const variant = titles.findIndex((title) => title?.includes('inflada'));
  expect(named).toBeGreaterThanOrEqual(0);
  if (variant >= 0) expect(named).toBeLessThan(variant);
});

test('una palabra completa muestra antes el concepto que la nombra que los que la contienen como prefijo', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Atajo de teclado de escritorio.');
  test.skip(
    !generatedConcepts().some((concept) => concept.id === 'distribucion-normal'),
    'La ficha de la distribución normal no está publicada.',
  );
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Búsqueda de conceptos' });
  await dialog.getByRole('searchbox').fill('normal');
  await expect(dialog.getByRole('link').first()).toContainText('Distribución normal');
});
