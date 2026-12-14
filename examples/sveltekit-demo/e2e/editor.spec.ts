import { test, expect } from '@playwright/test';

test.describe('Venezia Builder E2E', () => {
  test('adds hero block, edits text, updates style, and saves to localStorage', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Initial empty state or loaded canvas
    await expect(page.locator('header.editor-topbar')).toBeVisible();

    // 2. Add Hero Block from palette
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
    const primaryColorInput = page.locator('#color-val-primary');
    await primaryColorInput.fill('#ff0000');
    const updatedPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--sb-c-primary').trim(),
    );
    expect(updatedPrimary).toBe('#ff0000');

    // 9. Save to storage
    const saveButton = page.getByRole('button', { name: /Save/i });
    await expect(saveButton).toBeEnabled();
    await saveButton.click();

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
});
