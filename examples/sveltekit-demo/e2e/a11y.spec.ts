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
  test.describe.configure({ timeout: 120_000 });
  test('editor sin violaciones axe en estados clave', async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto('/');
    await expect(page.locator('header.editor-topbar')).toBeVisible();

    await expectNoViolations(page);

    await page.locator('.block-palette__group-toggle', { hasText: 'Content' }).click();
    await page.getByRole('button', { name: /Add Hero Block/i }).click();
    await expect(page.locator('.sb-hero-title')).toBeVisible();
    await expectNoViolations(page);

    await page.locator('.builder-block-hero').click({ button: 'right' });
    await expect(page.getByRole('menu', { name: 'Actions for Hero' })).toBeVisible();
    await expectNoViolations(page);
    await page.keyboard.press('Escape');

    await page.getByRole('tab', { name: 'Style' }).click();
    await expectNoViolations(page);

    await page.getByRole('tab', { name: 'Advanced' }).click();
    await expectNoViolations(page);

    await page.getByRole('button', { name: 'Elements', exact: true }).click();
    const groupToggles = page.locator('.block-palette__group-toggle');
    const groupCount = await groupToggles.count();
    for (let index = 0; index < groupCount; index += 1) {
      const toggle = groupToggles.nth(index);
      if ((await toggle.getAttribute('aria-expanded')) === 'false') {
        await toggle.click();
      }
    }

    const addButtons = page.locator('.block-palette__widget');
    const count = await addButtons.count();
    for (let index = 0; index < count; index += 1) {
      await page.getByRole('button', { name: 'Elements', exact: true }).click();
      await addButtons.nth(index).click();
    }
    await expectNoViolations(page);
  });

  test('estados de error de validación no introducen violaciones axe', async ({ page }) => {
    await page.goto('/');
    await page.locator('.block-palette__group-toggle', { hasText: 'Content' }).click();
    await page.getByRole('button', { name: /Add Hero Block/i }).click();
    await page.getByRole('button', { name: 'Select Hero block' }).click();

    await page.getByRole('textbox', { name: 'Button URL' }).fill('javascript:alert(1)');
    await page.getByRole('button', { name: /^Publish$/i }).click();

    await expect(page.getByText(/need attention/i).first()).toBeVisible();
    await expect(page.getByText('Use a valid https:// URL.').first()).toBeVisible();
    await expectNoViolations(page);

    await page.getByRole('button', { name: 'Elements', exact: true }).click();
    await page.locator('.block-palette__group-toggle', { hasText: 'Forms' }).click();
    await page.getByRole('button', { name: /Add Lead Form Block/i }).click();
    await page.getByRole('button', { name: 'Select Lead Form block' }).click();
    await page
      .getByRole('textbox', { name: 'Form Action URL (https only)' })
      .fill('http://insecure.example/contact');
    await page.getByRole('button', { name: /^Publish$/i }).click();

    await expect(page.getByText('Use a valid https:// URL.').first()).toBeVisible();
    await expectNoViolations(page);
  });

  test('el panel de Container responsive no introduce violaciones axe', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();
    await page.getByRole('button', { name: 'Tablet', exact: true }).click();
    await expect(page.getByText(/Editing Tablet layout/)).toBeVisible();
    await expectNoViolations(page);
  });

  test('site settings con fondo global no introduce violaciones axe', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Site settings' }).click();
    await page.locator('#background-gradient-angle').fill('45');
    await expect(page.getByRole('button', { name: 'Remove gradient' })).toBeVisible();
    await expectNoViolations(page);

    await page
      .locator('details.settings-item')
      .filter({ has: page.locator('summary', { hasText: 'Buttons' }) })
      .locator('summary')
      .click();
    await page.locator('#button-border-radius').fill('8px');
    await expect(page.getByRole('button', { name: 'Reset button styles' })).toBeVisible();
    await expectNoViolations(page);
  });

  test('el embed de vídeo con iframe titulado no introduce violaciones axe', async ({ page }) => {
    await page.goto('/');
    await page.locator('.block-palette__group-toggle', { hasText: 'Media' }).click();
    await page.getByRole('button', { name: /Add Video block/i }).click();
    await page.getByLabel('Video Source').selectOption('youtube-nocookie');
    await page.getByLabel('Video ID').fill('dQw4w9WgXcQ');
    await expect(page.locator('.builder-block-video iframe')).toHaveAttribute(
      'title',
      'Watch our gym tour',
    );
    await expectNoViolations(page);
  });

  test('el lightbox CSS-only abierto no introduce violaciones axe', async ({ page }) => {
    await page.goto('/');
    await page.locator('.block-palette__group-toggle', { hasText: 'Media' }).click();
    await page.getByRole('button', { name: /Add Gallery block/i }).click();
    await page.getByLabel('Lightbox').check();
    await page
      .locator('.builder-block-gallery .sb-gallery-trigger')
      .first()
      .evaluate((element) => (element as HTMLElement).click());
    await expect(page.locator('.builder-block-gallery .sb-gallery-lightbox').first()).toBeVisible();
    await expectNoViolations(page);
  });

  test('el preview en iframe titulado no introduce violaciones axe', async ({ page }) => {
    await page.goto('/');
    await page.locator('.block-palette__group-toggle', { hasText: 'Content' }).click();
    await page.getByRole('button', { name: /Add Hero Block/i }).click();
    await page.getByRole('button', { name: 'Preview' }).click();
    const previewContent = page.frameLocator('iframe.preview-frame');
    await expect(previewContent.locator('.sb-hero-title')).toBeVisible();
    await expectNoViolations(page);
  });

  test('el panel de páginas multi-página no introduce violaciones axe', async ({ page }) => {
    await page.goto('/pages');
    await page.getByRole('button', { name: 'Pages', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Pages' });
    await expect(dialog).toBeVisible();
    await expectNoViolations(page);

    await dialog.getByLabel('Slug', { exact: true }).fill('home');
    await dialog.getByLabel('Title', { exact: true }).fill('Home');
    await dialog.getByRole('button', { name: 'Create page' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Pages', exact: true }).click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('/home', { exact: true })).toBeVisible();
    await expectNoViolations(page);
    await dialog.getByRole('button', { name: /Edit page Home/ }).click();
    const editItem = dialog.locator('.pages-item', { hasText: '/home' });
    await expect(editItem.getByLabel('Slug', { exact: true })).toHaveValue('home');
    await expectNoViolations(page);
  });

  test('el historial con diff visual no introduce violaciones axe', async ({ page }) => {
    await page.goto('/');
    await page.locator('.block-palette__group-toggle', { hasText: 'Content' }).click();
    await page.getByRole('button', { name: /Add Hero Block/i }).click();
    await page.getByRole('button', { name: /^Publish$/i }).click();
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Changed title');

    await page.getByRole('button', { name: 'History' }).click();
    const dialog = page.getByRole('dialog', { name: 'Drafts and versions' });
    await dialog.getByRole('button', { name: 'Compare', exact: true }).click();
    await expect(dialog.getByText('Modified: 1')).toBeVisible();
    await expectNoViolations(page);
  });
});
