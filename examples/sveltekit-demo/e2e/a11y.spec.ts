import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Gate de accesibilidad del editor.
 *
 * Bloquea solo violaciones serious/critical para no convertir deuda conocida
 * (por ejemplo, IDs duplicados o roles de dndzone) en un falso bloqueo del
 * piloto. Las violaciones minor/moderate quedan registradas en AUD-009 y se
 * corrigen en F1.
 */
test.describe('Venezia Builder a11y', () => {
  test('editor con Hero no tiene violaciones serious/critical', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('header.editor-topbar')).toBeVisible();

    await page.getByRole('button', { name: /Add Hero Block/i }).click();
    await expect(page.locator('.sb-hero-title')).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    const blocking = results.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    );

    expect(
      blocking.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        targets: violation.nodes.map((node) => node.target),
      })),
    ).toEqual([]);
  });
});
