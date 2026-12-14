import { test, expect, type Page } from '@playwright/test';

async function expandPaletteGroup(page: Page, label: string): Promise<void> {
  const toggle = page.locator('.block-palette__group-toggle', { hasText: label });
  if ((await toggle.getAttribute('aria-expanded')) === 'false') {
    await toggle.click();
  }
}

test.describe('Venezia Builder E2E', () => {
  test('adds hero block, edits text, updates style, and saves to localStorage', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Initial empty state or loaded canvas
    await expect(page.locator('header.editor-topbar')).toBeVisible();

    // 2. Add Hero Block from palette
    await expandPaletteGroup(page, 'Content');
    const addHeroBtn = page.getByRole('button', { name: /Add Hero Block/i });
    await expect(addHeroBtn).toBeVisible();
    await addHeroBtn.click();

    // 3. Verify Hero Block appears on Canvas
    const heroTitle = page.locator('.sb-hero-title');
    await expect(heroTitle).toBeVisible();
    await expect(heroTitle).toContainText('Build Beautiful High-Performance Pages');

    // 3b. Device preview switches the canvas width
    await page.getByRole('button', { name: 'Tablet' }).click();
    await expect(page.locator('.canvas-container')).toHaveClass(/canvas-container--tablet/);
    await page.getByRole('button', { name: 'Mobile' }).click();
    await expect(page.locator('.canvas-container')).toHaveClass(/canvas-container--mobile/);
    await page.getByRole('button', { name: 'Desktop' }).click();
    await expect(page.locator('.canvas-container')).toHaveClass(/canvas-container--desktop/);

    // 4. Select the block by clicking it
    const heroBlock = page.locator('.builder-block-hero');
    await heroBlock.click();

    // 5. Check properties panel content tab
    const titleInput = page.getByRole('textbox', { name: 'Title', exact: true });
    await expect(titleInput).toBeVisible();
    await titleInput.fill('Revolutionary New Experience');

    // Verify update reflected in canvas
    await expect(heroTitle).toHaveText('Revolutionary New Experience');

    // 6. Switch to Style tab in Properties Panel
    const styleTab = page.getByRole('tab', { name: 'Style' });
    await styleTab.click();

    // 7. Verify compiled CSS variable in document element (:root)
    const initialPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--sb-c-primary').trim(),
    );
    expect(initialPrimary).toBe('#2563eb');

    // 8. Update Primary color in Site Settings panel and verify compiled CSS changes
    await page.getByRole('button', { name: 'Site settings' }).click();
    const primaryColorInput = page.locator('#color-val-primary');
    await primaryColorInput.fill('#ff0000');
    const updatedPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--sb-c-primary').trim(),
    );
    expect(updatedPrimary).toBe('#ff0000');

    // 9. Publish to storage
    const publishButton = page.getByRole('button', { name: /^Publish$/i });
    await expect(publishButton).toBeEnabled();
    await publishButton.click();

    // 10. Reload page and check persistence
    await page.reload();
    await expect(page.locator('.sb-hero-title')).toHaveText('Revolutionary New Experience');
    const reloadedPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--sb-c-primary').trim(),
    );
    expect(reloadedPrimary).toBe('#ff0000');
  });

  test('adds a block inside a container', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();
    await page.getByRole('button', { name: /Add Heading block/i }).click();

    await expect(page.locator('.builder-block-container .builder-block-heading')).toBeVisible();
    await expect(page.locator('.builder-block-container')).toHaveCount(1);
  });

  test('applies a starter template from the template gallery', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Templates' }).click();

    const dialog = page.getByRole('dialog', { name: 'Starter templates' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('template-preview')).toBeVisible();

    await dialog.getByRole('button', { name: 'Use this template' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.locator('.builder-block')).not.toHaveCount(0);
  });

  test('edits SEO fields and shows Google and WhatsApp previews', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'SEO', exact: true }).click();

    const dialog = page.getByRole('dialog', { name: 'SEO and social preview' });
    await dialog.getByRole('textbox', { name: 'Page title' }).fill('Venezia Test Page');
    await dialog.getByRole('textbox', { name: 'Meta description' }).fill('A lightweight page.');
    await dialog.getByRole('textbox', { name: 'Canonical URL' }).fill('https://example.com/test');

    await expect(dialog.locator('.google-title')).toHaveText('Venezia Test Page');
    await expect(dialog.locator('.google-description')).toHaveText('A lightweight page.');
    await expect(dialog.locator('.whatsapp-title')).toHaveText('Venezia Test Page');
    await expect(dialog.locator('.google-url')).toHaveText('https://example.com');
  });

  test('publishes and lists the version in history', async ({ page }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero Block/i }).click();
    await page.getByRole('button', { name: /^Publish$/i }).click();
    await page.getByRole('button', { name: 'History' }).click();

    const dialog = page.getByRole('dialog', { name: 'Drafts and versions' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Published versions' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Restore' })).toHaveCount(1);
  });
});
