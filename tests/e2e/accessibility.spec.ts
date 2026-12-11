import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { generatedConcepts } from './helpers.ts';

/** Twice the time measured for the glossary audit, as margin for a loaded machine. */
const GLOSSARY_AUDIT_TIMEOUT_MS = 180_000;

const concept = generatedConcepts()[0];
const PAGES = [
  '/',
  '/modulos',
  '/modulo/0',
  '/rutas',
  '/mapa',
  '/glosario',
  '/notacion',
  '/progreso',
  '/acerca',
  '/buscar?q=normal',
];
if (concept) PAGES.push(`/concepto/${concept.id}`, `/roadmap/${concept.id}`);

for (const path of PAGES) {
  test(`sin violaciones de accesibilidad en ${path}`, async ({ page }) => {
    // The glossary lists every published concept with its summary; with more
    // than 1500 entries axe needs about 90 s on a shared machine, so this audit
    // gets a longer limit instead of skipping part of the page.
    if (path === '/glosario') test.setTimeout(GLOSSARY_AUDIT_TIMEOUT_MS);
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const summary = results.violations.map((violation) => ({
      id: violation.id,
      nodes: violation.nodes.map((node) => node.target.join(' ')),
    }));
    expect(summary).toEqual([]);
  });
}
