import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Gate de accesibilidad del editor.
 *
 * Se escanean los estados representativos del editor (vacío, contenido,
 * estilo, avanzado y todos los bloques). El gate exige cero violaciones en
 * WCAG 2.1 A/AA para los tags configurados, no solo serious/critical.
 */
async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect(
    results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      targets: violation.nodes.map((node) => node.target),
    })),
  ).toEqual([]);
}

test.describe('Venezia Builder a11y', () => {
  test('editor sin violaciones axe en estados clave', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('header.editor-topbar')).toBeVisible();

    await expectNoViolations(page);

    await page.getByRole('button', { name: /Add Hero Block/i }).click();
    await expect(page.locator('.sb-hero-title')).toBeVisible();
    await expectNoViolations(page);

    await page.getByRole('tab', { name: 'Style' }).click();
    await expectNoViolations(page);

    await page.getByRole('tab', { name: 'Advanced' }).click();
    await expectNoViolations(page);

    const addButtons = page.locator('.block-palette__btn-add');
    const count = await addButtons.count();
    for (let index = 0; index < count; index += 1) {
      await addButtons.nth(index).click();
    }
    await expectNoViolations(page);
  });
});
