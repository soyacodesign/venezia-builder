import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, expect, type Locator, type Page } from '@playwright/test';

async function clickTopbarAction(page: Page, name: string): Promise<void> {
  const topbar = page.locator('header.editor-topbar');
  const direct = topbar.getByRole('button', { name, exact: true });
  const more = topbar.getByRole('button', { name: 'More actions', exact: true });
  await expect(direct.or(more).first()).toBeVisible();
  if (await direct.isVisible().catch(() => false)) {
    await direct.click();
    return;
  }
  await more.click();
  await page.getByRole('menuitem', { name, exact: true }).click();
}

async function expandPaletteGroup(page: Page, label: string): Promise<void> {
  const toggle = page.locator('.block-palette__group-toggle', { hasText: label });
  if ((await toggle.getAttribute('aria-expanded')) === 'false') {
    await toggle.click();
  }
}

async function showWidgetsPanel(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Elements', exact: true }).click();
}

async function dragWidgetToTarget(
  page: Page,
  source: Locator,
  target: Locator,
  targetYRatio = 0.5,
): Promise<void> {
  await source.scrollIntoViewIfNeeded();
  await target.scrollIntoViewIfNeeded();
  await expect(source).toBeVisible();
  await expect(target).toBeVisible();
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();
  expect(sourceBox).not.toBeNull();
  expect(targetBox).not.toBeNull();
  const startX = sourceBox!.x + sourceBox!.width / 2;
  const startY = sourceBox!.y + sourceBox!.height / 2;
  const endX = targetBox!.x + targetBox!.width / 2;
  const endY = targetBox!.y + targetBox!.height * targetYRatio;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 10, startY + 10, { steps: 5 });
  await page.mouse.move(endX, endY, { steps: 20 });
  await page.mouse.up();
}

async function canvasCssVar(page: Page, name: string): Promise<string> {
  return page
    .locator('.canvas-container')
    .evaluate(
      (element, property) => getComputedStyle(element).getPropertyValue(property).trim(),
      name,
    );
}

function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) throw new Error(`Expected a 6-digit hex color, received "${hex}"`);
  const channels = [0, 2, 4].map((offset) => {
    const value = Number.parseInt(match[1]!.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const darker = Math.min(relativeLuminance(foreground), relativeLuminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

interface RectMetrics {
  left: number;
  top: number;
  width: number;
  height: number;
}

function expectSameRect(actual: RectMetrics, expected: RectMetrics): void {
  for (const key of ['left', 'top', 'width', 'height'] as const) {
    expect(Math.abs(actual[key] - expected[key])).toBeLessThanOrEqual(1);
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
    await clickTopbarAction(page, 'Tablet');
    await expect(page.locator('.canvas-container')).toHaveClass(/canvas-container--tablet/);
    await clickTopbarAction(page, 'Mobile');
    await expect(page.locator('.canvas-container')).toHaveClass(/canvas-container--mobile/);
    await clickTopbarAction(page, 'Desktop');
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

    // 7. Verify compiled CSS variable is scoped to the page canvas
    const initialPrimary = await canvasCssVar(page, '--sb-c-primary');
    expect(initialPrimary).toBe('#2563eb');

    // 8. Update Primary color in Site Settings panel and verify compiled CSS changes
    await clickTopbarAction(page, 'Site settings');
    const primaryColorInput = page.locator('#color-val-primary');
    await primaryColorInput.fill('#ff0000');
    const updatedPrimary = await canvasCssVar(page, '--sb-c-primary');
    expect(updatedPrimary).toBe('#ff0000');

    // 9. Publish to storage
    const publishButton = page.getByRole('button', { name: /^Publish$/i });
    await expect(publishButton).toBeEnabled();
    await publishButton.click();

    // 10. Reload page and check persistence
    await page.reload();
    await expect(page.locator('.sb-hero-title')).toHaveText('Revolutionary New Experience');
    const reloadedPrimary = await canvasCssVar(page, '--sb-c-primary');
    expect(reloadedPrimary).toBe('#ff0000');
  });

  test('customizes page background, section gap and breakpoints', async ({ page }) => {
    await page.goto('/');
    await clickTopbarAction(page, 'Site settings');

    const backgroundGroup = page.locator('.control-group').filter({ hasText: 'Page Background' });
    await backgroundGroup.locator('select').selectOption('secondary');
    await expect
      .poll(() =>
        page
          .locator('.canvas-container')
          .evaluate((element) => getComputedStyle(element).backgroundColor),
      )
      .toBe('rgb(71, 85, 105)');

    await page.locator('#layout-section-gap').fill('3rem');
    await expect.poll(() => canvasCssVar(page, '--sb-section-gap')).toBe('3rem');

    await page.locator('#layout-tablet-breakpoint').fill('800');
    await page.locator('#layout-mobile-breakpoint').fill('500');
    await expect(page.locator('#layout-tablet-breakpoint')).toHaveValue('800');
    await expect(page.locator('#layout-mobile-breakpoint')).toHaveValue('500');
  });

  test('applies global button styles from site settings and resets them', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Button block/i }).click();
    const buttonLink = page.locator('.builder-block-button .sb-button-link');
    await expect(buttonLink).toBeVisible();

    await clickTopbarAction(page, 'Site settings');
    const buttonsDetails = page
      .locator('details.settings-item')
      .filter({ has: page.locator('summary', { hasText: 'Buttons' }) });
    await buttonsDetails.locator('summary').click();

    await page
      .locator('.control-group')
      .filter({ hasText: 'Button background' })
      .locator('select')
      .selectOption('secondary');
    await expect
      .poll(() => buttonLink.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe('rgb(71, 85, 105)');

    await page
      .locator('.control-group')
      .filter({ hasText: 'Button text color' })
      .locator('input[type="text"]')
      .fill('#ffee00');
    await expect
      .poll(() => buttonLink.evaluate((element) => getComputedStyle(element).color))
      .toBe('rgb(255, 238, 0)');

    await page.locator('#button-border-radius').fill('12px');
    await page.locator('#button-padding-y').fill('1rem');
    await page.locator('#button-padding-x').fill('2rem');
    await expect
      .poll(() => buttonLink.evaluate((element) => getComputedStyle(element).borderRadius))
      .toBe('12px');
    await expect
      .poll(() => buttonLink.evaluate((element) => getComputedStyle(element).paddingTop))
      .toBe('16px');
    await expect
      .poll(() => buttonLink.evaluate((element) => getComputedStyle(element).paddingLeft))
      .toBe('32px');

    await buttonsDetails.getByRole('button', { name: 'Reset button styles' }).click();
    await expect
      .poll(() => buttonLink.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe('rgb(37, 99, 235)');
    expect(await canvasCssVar(page, '--sb-button-bg')).toBe('');
  });

  test('adds a block inside a container', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();
    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Heading block/i }).click();

    await expect(page.locator('.builder-block-container .builder-block-heading')).toBeVisible();
    await expect(page.locator('.builder-block-container')).toHaveCount(1);
  });

  test('adds a widget inside an empty container with the empty-state button', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();
    const container = page.locator('#editor-canvas .blocks-flow > .builder-block-container');
    await expect(container).toHaveCount(1);

    await container.locator('.container-empty__add').click();
    const dialog = page.getByRole('dialog', { name: 'Insert widget' });
    await dialog.getByRole('button', { name: 'Add Heading block' }).click();

    await expect(container.locator('.builder-block-heading')).toHaveCount(1);
    await expect(page.locator('#editor-canvas .blocks-flow > .builder-block')).toHaveCount(1);
  });

  test('drags widgets into an empty container and onto a nested child', async ({ page }) => {
    test.skip(test.info().project.name === 'mobile', 'Desktop drag verification');

    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();
    const container = page.locator('#editor-canvas .blocks-flow > .builder-block-container');
    await showWidgetsPanel(page);
    await expandPaletteGroup(page, 'Content');

    async function dragWidgetTo(widget: Locator, target: Locator) {
      await widget.scrollIntoViewIfNeeded();
      await target.scrollIntoViewIfNeeded();
      await widget.dragTo(target);
    }

    await dragWidgetTo(
      page.locator('.block-palette__widget[aria-label="Add Text block"]'),
      container.locator('.container-empty'),
    );
    await expect(container.locator('.builder-block-text')).toHaveCount(1);
    await expect(page.locator('#editor-canvas .blocks-flow > .builder-block')).toHaveCount(1);

    await showWidgetsPanel(page);
    await dragWidgetTo(
      page.locator('.block-palette__widget[aria-label="Add Heading block"]'),
      container.locator('.builder-block-text'),
    );
    await expect(container.locator('.builder-block-text')).toHaveCount(1);
    await expect(container.locator('.builder-block-heading')).toHaveCount(1);
    await expect(page.locator('#editor-canvas .blocks-flow > .builder-block')).toHaveCount(1);
  });

  test('applies a structure preset from an empty container picker', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();
    const container = page.locator('#editor-canvas .blocks-flow > .builder-block-container');

    await expect(container.locator('.container-empty__heading')).toHaveText('Select structure');
    await container.getByRole('button', { name: 'Apply layout 50% / 50%' }).click();

    await expect(container.locator('.sb-container').first()).toHaveClass(/sb-container--row/);
    const columns = container.locator(
      '.block-content--container > .sb-container > .sb-container-inner > .builder-block-container',
    );
    await expect(columns).toHaveCount(2);
    for (const column of await columns.all()) {
      await expect(column.locator('.container-empty__presets')).toHaveCount(0);
      await expect(column.locator('.container-empty__drop-hint')).toHaveText('Drag a widget here');
    }
  });

  test('adds a child container from the block context menu', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Add container', exact: true }).click();

    await page.getByRole('button', { name: 'More actions for Container' }).click();
    await page.getByRole('menuitem', { name: 'Add new container' }).click();

    const root = page.locator('#editor-canvas .blocks-flow > .builder-block-container');
    const nested = root.locator(
      '.block-content--container > .sb-container > .sb-container-inner > .builder-block-container',
    );
    await expect(nested).toHaveCount(1);
    await expect(nested.locator('.container-empty__drop-hint')).toHaveText('Drag a widget here');
  });

  test('explains page heading validation when publishing without an h1', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Add container', exact: true }).click();
    await page.getByRole('button', { name: /^Publish$/i }).click();

    const alert = page.locator('.status-error');
    await expect(alert).toContainText('1 field(s) need attention before saving');
    await expect(alert).toContainText(/heading/i);
    expect((await alert.innerText()).match(/Fix the heading level/g)?.length).toBe(1);

    await page.locator('.container-empty__add').first().click();
    await page
      .getByRole('dialog', { name: 'Insert widget' })
      .getByRole('button', { name: 'Add Hero block' })
      .click();
    await expect(alert).toHaveCount(0);
  });

  test('keeps nested widgets inside the canvas and grows the canvas with content', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Add container', exact: true }).click();
    await page.locator('.container-empty__add').first().click();
    await page
      .getByRole('dialog', { name: 'Insert widget' })
      .getByRole('button', { name: 'Add Hero block' })
      .click();
    await page.getByRole('button', { name: /Insert after Hero block/i }).click();
    await page
      .getByRole('dialog', { name: 'Insert widget' })
      .getByRole('button', { name: 'Add Class Schedules block' })
      .click();

    const bounds = await page.evaluate(() => {
      const canvas = document.querySelector('.canvas-container')!.getBoundingClientRect();
      const viewport = document.querySelector('.canvas-viewport')!;
      const blocks = Array.from(
        document.querySelectorAll('#editor-canvas .blocks-flow .builder-block'),
      );
      const rects = blocks.map((block) => block.getBoundingClientRect());
      return {
        canvasLeft: canvas.left,
        canvasRight: canvas.right,
        canvasBottom: canvas.bottom,
        viewportScrollWidth: viewport.scrollWidth,
        viewportClientWidth: viewport.clientWidth,
        minBlockLeft: Math.min(...rects.map((rect) => rect.left)),
        maxBlockRight: Math.max(...rects.map((rect) => rect.right)),
        maxBlockBottom: Math.max(...rects.map((rect) => rect.bottom)),
      };
    });

    expect(bounds.viewportScrollWidth).toBeLessThanOrEqual(bounds.viewportClientWidth);
    expect(bounds.minBlockLeft).toBeGreaterThanOrEqual(bounds.canvasLeft);
    expect(bounds.maxBlockRight).toBeLessThanOrEqual(bounds.canvasRight);
    expect(bounds.canvasBottom).toBeGreaterThanOrEqual(bounds.maxBlockBottom);

    if (test.info().project.name !== 'mobile') {
      await page.getByRole('button', { name: /^Publish$/i }).click();
      const topbarBox = await page.locator('.editor-topbar').boundingBox();
      expect(topbarBox?.height).toBeLessThan(70);
      await expect(page.getByRole('button', { name: /^Publish$/i })).toBeInViewport();
    }
  });

  test('opens and closes the floating Structure panel', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();
    await clickTopbarAction(page, 'Structure');

    const panel = page.getByRole('complementary', { name: 'Structure' });
    await expect(panel).toBeVisible();
    await expect(panel.locator('.navigator-select', { hasText: 'Container' })).toBeVisible();

    await panel.getByRole('button', { name: 'Close structure' }).click();
    await expect(panel).toHaveCount(0);
  });

  test('edits responsive container layout overrides per device', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();

    await page
      .getByRole('group', { name: 'Direction' })
      .getByRole('button', { name: 'Row', exact: true })
      .click();

    await clickTopbarAction(page, 'Tablet');
    await expect(page.getByText(/Editing Tablet layout/)).toBeVisible();
    await page
      .getByRole('group', { name: 'Direction' })
      .getByRole('button', { name: 'Column', exact: true })
      .click();
    await page.getByRole('spinbutton', { name: 'Width', exact: true }).fill('80');

    const tabletCss = await page.evaluate(() =>
      Array.from(document.querySelectorAll('style'))
        .map((style) => style.textContent ?? '')
        .join('\n'),
    );
    expect(tabletCss).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.builder-block\[data-block-id="[^"]+"\][\s\S]*width: 80%;/,
    );
    expect(tabletCss).toMatch(
      /@media \(max-width: 768px\)[\s\S]*\.sb-[^ ]+ > \.sb-container-inner[\s\S]*flex-direction: column;/,
    );

    await clickTopbarAction(page, 'Mobile');
    await expect(page.getByText(/Editing Mobile layout/)).toBeVisible();
    await page.getByRole('spinbutton', { name: 'Width', exact: true }).fill('90');

    const mobileCss = await page.evaluate(() =>
      Array.from(document.querySelectorAll('style'))
        .map((style) => style.textContent ?? '')
        .join('\n'),
    );
    expect(mobileCss).toMatch(
      /@media \(max-width: 480px\)[\s\S]*\.builder-block\[data-block-id="[^"]+"\][\s\S]*width: 90%;/,
    );
  });

  test('configures classic Elementor container layout controls', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();
    const container = page.locator('#editor-canvas .blocks-flow > .builder-block-container');

    await expect(container.locator('.sb-container').first()).toHaveClass(/sb-container--column/);
    await page
      .getByRole('group', { name: 'Direction' })
      .getByRole('button', { name: 'Row', exact: true })
      .click();
    await expect(container.locator('.sb-container').first()).toHaveClass(/sb-container--row/);
    await page.getByLabel('Content width', { exact: true }).selectOption('full');
    await page.getByRole('spinbutton', { name: 'Width', exact: true }).fill('50');
    await page.getByRole('spinbutton', { name: 'Min height', exact: true }).fill('120');
    await page
      .getByRole('group', { name: 'Justify content' })
      .getByRole('button', { name: 'Center', exact: true })
      .click();
    await page
      .getByRole('group', { name: 'Align items' })
      .getByRole('button', { name: 'Center', exact: true })
      .click();
    await page.getByRole('textbox', { name: 'Row gap', exact: true }).fill('1rem');
    await page.getByRole('textbox', { name: 'Column gap', exact: true }).fill('24px');
    await page
      .getByRole('group', { name: 'Wrap' })
      .getByRole('button', { name: 'Wrap', exact: true })
      .click();
    await page.getByText('Additional options').click();
    await page
      .getByRole('group', { name: 'Align content' })
      .getByRole('button', { name: 'End', exact: true })
      .click();

    const inner = container.locator('.sb-container > .sb-container-inner').first();
    const computed = await inner.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        flexDirection: style.flexDirection,
        flexWrap: style.flexWrap,
        justifyContent: style.justifyContent,
        alignItems: style.alignItems,
        rowGap: style.rowGap,
        columnGap: style.columnGap,
        maxWidth: style.maxWidth,
        alignContent: style.alignContent,
      };
    });
    expect(computed.flexDirection).toBe('row');
    expect(computed.flexWrap).toBe('wrap');
    expect(computed.justifyContent).toBe('center');
    expect(computed.alignItems).toBe('center');
    expect(computed.rowGap).toBe('16px');
    expect(computed.columnGap).toBe('24px');
    expect(computed.maxWidth).toBe('none');
    expect(computed.alignContent).toBe('flex-end');
    expect(await container.evaluate((element) => getComputedStyle(element).minHeight)).toBe(
      '120px',
    );
    expect(await container.evaluate((element) => getComputedStyle(element).width)).not.toBe('0px');

    await page
      .getByRole('group', { name: 'Direction' })
      .getByRole('button', { name: 'Column', exact: true })
      .click();
    await expect(container.locator('.sb-container').first()).toHaveClass(/sb-container--column/);
  });

  test('adds a Container from the empty canvas instead of inserting a widget directly', async ({
    page,
  }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Add container', exact: true }).click();

    await expect(
      page.locator('#editor-canvas .blocks-flow > .builder-block-container'),
    ).toHaveCount(1);
    await expect(page.getByRole('dialog', { name: 'Insert widget' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Edit Container' })).toBeVisible();
  });

  test('empty canvas starter cards create real blocks and open the template gallery', async ({
    page,
  }) => {
    await page.goto('/');
    const canvas = page.locator('#editor-canvas');

    await expect(canvas.locator('.canvas-empty__title')).toHaveText('Start designing');
    await expect(page.getByRole('button', { name: 'Import template', exact: true })).toHaveCount(0);
    await expect(canvas.locator('.canvas-empty__or')).toContainText('Or start with');
    await expect(canvas.locator('.canvas-empty__widget-grid')).toBeVisible();
    const ctaBox = await page
      .getByRole('button', { name: 'Add container', exact: true })
      .boundingBox();
    const cardsBox = await canvas.locator('.canvas-empty__grid').boundingBox();
    expect(ctaBox?.y ?? 0).toBeLessThan(cardsBox?.y ?? 0);
    await canvas.locator('.canvas-empty__card', { hasText: 'Add widget' }).click();
    const search = page.locator('.block-palette__search-input');
    await expect(search).toBeFocused();
    await search.fill('heading');
    await page.getByRole('button', { name: 'Add Heading block' }).click();
    await expect(canvas.locator('.blocks-flow > .builder-block-heading')).toHaveCount(1);

    await page.keyboard.press('Control+z');
    await expect(canvas.locator('.canvas-empty__title')).toBeVisible();

    await canvas.locator('.canvas-empty__card', { hasText: '2 columns' }).click();
    const row = canvas.locator('.blocks-flow > .builder-block-container');
    await expect(row).toHaveCount(1);
    await expect(row.locator('.sb-container').first()).toHaveClass(/sb-container--row/);
    const columns = row.locator(
      '.block-content--container > .sb-container > .sb-container-inner > .builder-block-container',
    );
    await expect(columns).toHaveCount(2);

    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    await expect(canvas.locator('.canvas-empty__title')).toBeVisible();

    await canvas.locator('.canvas-empty__card', { hasText: 'Hero section' }).click();
    await expect(canvas.locator('.blocks-flow > .builder-block-hero')).toHaveCount(1);

    await page.keyboard.press('Control+z');
    await canvas.locator('.canvas-empty__card', { hasText: 'Browse or import templates' }).click();
    const dialog = page.getByRole('dialog', { name: 'Templates' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('template-preview')).toBeVisible();
  });

  test('slash shortcut and Add widget card focus search from a collapsed Elements panel', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('#editor-canvas .canvas-empty')).toBeVisible();

    await page.getByRole('button', { name: 'Collapse panel' }).click();
    await expect(page.locator('.editor-side-panel')).toHaveClass(/is-collapsed/);
    await page.keyboard.press('/');

    const panel = page.locator('.editor-side-panel');
    const search = page.locator('.block-palette__search-input');
    await expect(panel).not.toHaveClass(/is-collapsed/);
    await expect(search).toBeVisible();
    await expect(search).toBeFocused();
    await expect(page.getByRole('button', { name: 'Elements', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await page.getByRole('button', { name: 'Collapse panel' }).click();
    await expect(panel).toHaveClass(/is-collapsed/);
    await page.locator('.canvas-empty__card', { hasText: 'Add widget' }).click();
    await expect(panel).not.toHaveClass(/is-collapsed/);
    await expect(search).toBeFocused();
    await expect(page.getByRole('button', { name: 'Elements', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('uses unique Blueprint icons and chip cards in the Elements palette', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expandPaletteGroup(page, 'Content');
    await expandPaletteGroup(page, 'Media');
    await expandPaletteGroup(page, 'Forms');

    const palette = page.locator('.block-palette');
    const widgets = palette.locator('.block-palette__widget');
    await expect(widgets).toHaveCount(35);
    const icons = palette.locator('.block-palette__widget-icon svg.vz-widget-icon');
    await expect(icons).toHaveCount(35);
    const markups = await icons.evaluateAll((nodes) => nodes.map((node) => node.innerHTML));
    expect(new Set(markups).size).toBe(35);

    const iconByLabel = async (label: string) =>
      page
        .getByRole('button', { name: `Add ${label} block`, exact: true })
        .locator('svg.vz-widget-icon')
        .evaluate((node) => node.innerHTML);
    expect(await iconByLabel('Star Rating')).not.toBe(await iconByLabel('Features'));
    expect(await iconByLabel('Icon Box')).not.toBe(await iconByLabel('Icon'));
    expect(await iconByLabel('Image Box')).not.toBe(await iconByLabel('Gallery'));

    const cardStyle = await widgets.first().evaluate((node) => {
      const card = getComputedStyle(node);
      const chip = getComputedStyle(node.querySelector('.block-palette__widget-icon')!);
      return {
        display: card.display,
        flexDirection: card.flexDirection,
        textAlign: card.textAlign,
        minHeight: card.minHeight,
        chipWidth: chip.width,
        chipHeight: chip.height,
        chipBorderRadius: chip.borderRadius,
      };
    });
    expect(cardStyle).toMatchObject({
      display: 'flex',
      flexDirection: 'row',
      textAlign: 'left',
      minHeight: '48px',
      chipWidth: '28px',
      chipHeight: '28px',
      chipBorderRadius: '6px',
    });

    const accent = await palette
      .locator('.block-palette__widget-icon .acc')
      .first()
      .evaluate((node) => getComputedStyle(node).fill);
    expect(accent).toBe('rgb(224, 122, 95)');

    await page.getByRole('button', { name: 'Add Heading block', exact: true }).click();
    await page.getByRole('button', { name: 'Insert after Heading block' }).click();
    const dialog = page.getByRole('dialog', { name: 'Insert widget' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.vz-widget-icon')).toHaveCount(35);
    const pickerChip = await dialog
      .locator('.insert-widget-icon')
      .first()
      .evaluate((node) => {
        const style = getComputedStyle(node);
        return { width: style.width, height: style.height, borderRadius: style.borderRadius };
      });
    expect(pickerChip).toEqual({ width: '32px', height: '32px', borderRadius: '6px' });
  });

  test('applies a starter template from the template gallery', async ({ page }) => {
    await page.goto('/');
    await clickTopbarAction(page, 'Templates');

    const dialog = page.getByRole('dialog', { name: 'Templates' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('template-preview')).toBeVisible();

    await dialog.getByRole('button', { name: 'Use this template' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.locator('.builder-block')).not.toHaveCount(0);
  });

  test('saves a custom template and deletes it', async ({ page }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero Block/i }).click();
    await clickTopbarAction(page, 'Templates');

    const dialog = page.getByRole('dialog', { name: 'Templates' });
    await dialog.getByRole('textbox', { name: 'Template name' }).fill('My landing');
    await dialog.getByRole('button', { name: 'Save template' }).click();

    await expect(dialog.locator('.template-option', { hasText: 'My landing' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Delete template My landing' }).click();
    await expect(dialog.locator('.template-option', { hasText: 'My landing' })).toHaveCount(0);
  });

  test('imports page JSON and exports the current page', async ({ page }) => {
    await page.goto('/');
    await clickTopbarAction(page, 'Templates');

    const dialog = page.getByRole('dialog', { name: 'Templates' });
    await dialog
      .locator('input[type="file"]')
      .setInputFiles(
        fileURLToPath(new URL('../../../templates/traditional_gym.json', import.meta.url)),
      );
    await expect(dialog).toBeHidden();
    await expect(page.locator('.builder-block')).not.toHaveCount(0);

    await clickTopbarAction(page, 'Templates');
    const downloadPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Export JSON' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('venezia-page.json');
  });

  test('rejects oversized JSON imports before parsing', async ({ page }) => {
    await page.goto('/');
    await clickTopbarAction(page, 'Templates');

    const dialog = page.getByRole('dialog', { name: 'Templates' });
    await dialog.locator('input[type="file"]').setInputFiles({
      name: 'oversized.json',
      mimeType: 'application/json',
      buffer: Buffer.alloc(512 * 1024 + 1, 120),
    });

    await expect(dialog.getByRole('alert')).toContainText('512 KB');
    await expect(dialog).toBeVisible();
  });

  test('edits SEO fields and shows Google and WhatsApp previews', async ({ page }) => {
    await page.goto('/');
    await clickTopbarAction(page, 'SEO');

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
    await clickTopbarAction(page, 'History');

    const dialog = page.getByRole('dialog', { name: 'Drafts and versions' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Published versions' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Restore' })).toHaveCount(1);
    await expect(dialog.getByText(/Current page: 1 blocks/)).toBeVisible();

    await dialog.getByRole('button', { name: /Delete version/ }).click();
    await expect(dialog.getByText('No published versions yet.')).toBeVisible();
  });

  test('compares the current page with a published version in history', async ({ page }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero Block/i }).click();
    await page.getByRole('button', { name: /^Publish$/i }).click();

    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Changed hero title');
    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Text block/i }).click();

    await clickTopbarAction(page, 'History');
    const dialog = page.getByRole('dialog', { name: 'Drafts and versions' });
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: /Rename version/ }).click();
    await dialog.getByRole('textbox', { name: 'Version label' }).fill('Launch candidate');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog.getByText('Launch candidate')).toBeVisible();

    const compareButton = dialog.getByRole('button', { name: 'Compare', exact: true });
    await expect(compareButton).toHaveAttribute('aria-expanded', 'false');
    await compareButton.click();
    const hideDiffButton = dialog.getByRole('button', { name: 'Hide diff', exact: true });
    await expect(hideDiffButton).toHaveAttribute('aria-expanded', 'true');

    await expect(dialog.getByText('Diff against Launch candidate')).toBeVisible();
    await expect(dialog.getByText('Added: 1')).toBeVisible();
    await expect(dialog.getByText('Modified: 1')).toBeVisible();
    await expect(dialog.locator('.versions-diff-item--added')).toContainText('Text');
    const modified = dialog.locator('.versions-diff-item--modified');
    await expect(modified).toContainText('Hero');
    await expect(modified).toContainText('Content: Title');

    await hideDiffButton.click();
    await expect(dialog.locator('.versions-diff')).toHaveCount(0);
  });

  test('inserts blocks at exact positions with the plus button', async ({ page }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero Block/i }).click();

    await page.getByRole('button', { name: 'Insert after Hero block' }).click();
    const dialog = page.getByRole('dialog', { name: 'Insert widget' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('searchbox', { name: 'Search widgets' }).fill('text');
    await dialog.getByRole('button', { name: 'Add Text block' }).click();
    await expect(dialog).toBeHidden();

    let classes = await page
      .locator('.builder-block')
      .evaluateAll((elements) => elements.map((element) => element.className));
    expect(classes[0]).toContain('builder-block-hero');
    expect(classes[1]).toContain('builder-block-text');

    await page.locator('.builder-block-hero').hover();
    await page.getByRole('button', { name: 'Insert before Hero block' }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('searchbox', { name: 'Search widgets' }).fill('heading');
    await dialog.getByRole('button', { name: 'Add Heading block' }).click();

    classes = await page
      .locator('.builder-block')
      .evaluateAll((elements) => elements.map((element) => element.className));
    expect(classes[0]).toContain('builder-block-heading');
    expect(classes[1]).toContain('builder-block-hero');
    expect(classes[2]).toContain('builder-block-text');
  });

  test('drags a widget from the palette to insert after a block', async ({ page }) => {
    test.skip(test.info().project.name === 'mobile', 'Desktop drag verification');

    await page.goto('/');
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero Block/i }).click();

    await showWidgetsPanel(page);
    const widget = page.locator('.block-palette__widget[aria-label="Add Text block"]');
    const hero = page.locator('.builder-block-hero');
    await dragWidgetToTarget(page, widget, hero, 0.75);

    await expect(page.locator('.builder-block')).toHaveCount(2);
    const classes = await page
      .locator('.builder-block')
      .evaluateAll((elements) => elements.map((element) => element.className));
    expect(classes[0]).toContain('builder-block-hero');
    expect(classes[1]).toContain('builder-block-text');
  });

  test('applies safe custom CSS per block and rejects invalid declarations', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Heading block/i }).click();
    await page.getByRole('tab', { name: 'Advanced' }).click();

    const customCss = page.getByLabel('Custom CSS', { exact: true });
    await customCss.fill('letter-spacing: 0.05em;\ncolor: var(--sb-c-primary);');
    const heading = page.locator('.builder-block-heading .sb-heading');
    await expect
      .poll(() => heading.evaluate((element) => getComputedStyle(element).letterSpacing))
      .not.toBe('normal');
    const styleText = await page.evaluate(() =>
      Array.from(document.querySelectorAll('head style'))
        .map((style) => style.textContent ?? '')
        .join('\n'),
    );
    expect(styleText).toContain('letter-spacing: 0.05em;');
    expect(styleText).toContain('color: var(--sb-c-primary);');

    await customCss.fill('position: fixed; color: #fff;');
    const styleAfterInvalid = await page.evaluate(() =>
      Array.from(document.querySelectorAll('head style'))
        .map((style) => style.textContent ?? '')
        .join('\n'),
    );
    expect(styleAfterInvalid).not.toContain('position: fixed');
    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect(page.locator('.properties-panel__error')).toContainText(
      'Use only allowed CSS declarations',
    );

    await customCss.fill('padding-top: 1rem;');
    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect(page.locator('.properties-panel__error')).toHaveCount(0);
    await expect
      .poll(() => heading.evaluate((element) => getComputedStyle(element).paddingTop))
      .toBe('16px');
  });

  test('edits hover state in Style tab and previews on canvas hover', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Heading block/i }).click();
    await page.getByRole('tab', { name: 'Style' }).click();
    await page.getByRole('button', { name: 'Hover', exact: true }).click();

    await expect(page.getByText(/Showing hover controls/)).toBeVisible();
    await expect(page.locator('.properties-panel').getByText('Padding')).toHaveCount(0);

    await page.locator('#block-opacity').fill('0.5');
    await page.locator('#block-opacity').press('Tab');

    if (test.info().project.name !== 'mobile') {
      const block = page.locator('.builder-block-heading');
      const heading = block.locator('.sb-heading');
      await block.hover();
      await expect
        .poll(() => heading.evaluate((element) => getComputedStyle(element).opacity))
        .toBe('0.5');
      await page.mouse.move(0, 0);
      await expect
        .poll(() => heading.evaluate((element) => getComputedStyle(element).opacity))
        .toBe('1');
    }

    await clickTopbarAction(page, 'Tablet');
    await expect(page.locator('#block-opacity')).toHaveValue('0.5');
    await page.locator('#block-opacity').fill('0.7');
    await page.locator('#block-opacity').press('Tab');
    const hasTabletHoverRule = await page.evaluate(() =>
      Array.from(document.querySelectorAll('head style')).some((style) =>
        style.textContent?.includes('@media (hover: hover) and (max-width: 768px)'),
      ),
    );
    expect(hasTabletHoverRule).toBe(true);

    await clickTopbarAction(page, 'Desktop');
    await expect(page.locator('#block-opacity')).toHaveValue('0.5');
    await clickTopbarAction(page, 'Tablet');
    await expect(page.locator('#block-opacity')).toHaveValue('0.7');
  });

  test('applies visibility by device and CSS animation classes', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Heading block/i }).click();
    await page.getByRole('tab', { name: 'Advanced' }).click();

    await page.getByLabel('Hide on tablet').check();
    await page.getByLabel('Animation').selectOption('fade-up');

    const heading = page.locator('.builder-block-heading .sb-heading');
    await expect(heading).toHaveClass(/sb-hide-tablet/);
    await expect(heading).toHaveClass(/sb-anim-fade-up/);

    await clickTopbarAction(page, 'Tablet');
    await expect(heading).toBeHidden();

    await clickTopbarAction(page, 'Desktop');
    if (test.info().project.name !== 'mobile') {
      await expect(heading).toBeVisible();
    }
  });

  test('inline edits heading, text and button on the canvas', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /Add Heading block/i }).click();
    const headingBlock = page.locator('.builder-block-heading');
    await headingBlock.locator('.block-select').dblclick();
    const headingInput = page.getByRole('textbox', { name: 'Edit Heading text' });
    await expect(headingInput).toBeVisible();
    await headingInput.fill('Inline heading');
    await headingInput.press('Enter');
    await expect(headingBlock.locator('.sb-heading-text')).toHaveText('Inline heading');

    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Text block/i }).click();
    const textBlock = page.locator('.builder-block-text');
    await textBlock.locator('.block-select').dblclick();
    const textInput = page.getByRole('textbox', { name: 'Edit Text text' });
    await textInput.fill('Inline paragraph');
    await textInput.blur();
    await expect(textBlock.locator('.sb-text-content')).toHaveText('Inline paragraph');

    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Button block/i }).click();
    const buttonBlock = page.locator('.builder-block-button');
    await buttonBlock.locator('.block-select').dblclick();
    const buttonInput = page.getByRole('textbox', { name: 'Edit Button text' });
    await buttonInput.fill('Go now');
    await buttonInput.press('Enter');
    await expect(buttonBlock.locator('.sb-button-link')).toHaveText('Go now');
  });

  test('navigator shows nested layers and selects, duplicates and collapses nodes', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();
    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Heading block/i }).click();
    await page.getByRole('button', { name: 'Layers', exact: true }).click();

    const navigator = page.locator('.navigator');
    await expect(navigator.getByRole('heading', { name: 'Navigator' })).toBeVisible();
    await expect(navigator.locator('.navigator-select', { hasText: 'Container' })).toBeVisible();
    await expect(navigator.locator('.navigator-select', { hasText: 'Heading' })).toBeVisible();

    await navigator.locator('.navigator-select', { hasText: 'Heading' }).click();
    await navigator.getByRole('button', { name: 'Duplicate Heading block' }).click();
    await expect(navigator.locator('.navigator-select', { hasText: 'Heading' })).toHaveCount(2);

    await navigator.getByRole('button', { name: 'Collapse Container' }).click();
    await expect(navigator.locator('.navigator-select', { hasText: 'Heading' })).toHaveCount(0);
  });

  test('preview mode hides editor chrome and exits with Escape', async ({ page }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero Block/i }).click();

    await page.getByRole('button', { name: 'Preview' }).click();

    await expect(page.locator('.editor-app')).toHaveClass(/is-preview/);
    await expect(page.locator('.block-palette')).toBeHidden();
    await expect(page.locator('.properties-panel')).toBeHidden();
    await expect(page.locator('.block-toolbar')).toHaveCount(0);
    await expect(page.locator('.block-select')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Exit preview' })).toBeVisible();

    const previewFrame = page.locator('iframe.preview-frame');
    await expect(previewFrame).toHaveAttribute('title', 'Page preview');
    await expect(previewFrame).toHaveAttribute('sandbox', '');
    const previewContent = page.frameLocator('iframe.preview-frame');
    await expect(previewContent.locator('.sb-hero-title')).toHaveText(
      'Build Beautiful High-Performance Pages',
    );

    await clickTopbarAction(page, 'Mobile');
    await expect(previewFrame).toHaveClass(/preview-frame--mobile/);
    expect(
      await previewContent
        .locator('body')
        .evaluate(() => window.matchMedia('(max-width: 480px)').matches),
    ).toBe(true);

    await clickTopbarAction(page, 'Desktop');
    await expect(previewFrame).toHaveClass(/preview-frame--desktop/);
    expect(
      await previewContent
        .locator('body')
        .evaluate(() => window.matchMedia('(max-width: 480px)').matches),
    ).toBe(false);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Preview' })).toBeVisible();
    await expect(page.locator('iframe.preview-frame')).toHaveCount(0);
    await expect(page.locator('.editor-side-panel')).toBeVisible();
    await expect(page.locator('.properties-panel')).toBeVisible();
  });

  test('preview iframe evaluates responsive visibility against its frame width', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Heading block/i }).click();
    await page.getByRole('tab', { name: 'Advanced' }).click();
    await page.getByLabel('Hide on tablet').check();

    await page.getByRole('button', { name: 'Preview' }).click();
    const previewContent = page.frameLocator('iframe.preview-frame');
    const heading = previewContent.locator('.sb-heading');

    await expect(heading).toBeVisible();
    await clickTopbarAction(page, 'Tablet');
    await expect(page.locator('iframe.preview-frame')).toHaveClass(/preview-frame--tablet/);
    await expect(heading).toBeHidden();
  });

  test('block toolbar and shortcuts duplicate, reorder, delete and undo with keyboard', async ({
    page,
  }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero Block/i }).click();

    const heroBlocks = page.locator('.builder-block-hero');
    await expect(heroBlocks).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Duplicate Hero block' })).toBeVisible();

    await page.getByRole('button', { name: 'Duplicate Hero block' }).click();
    await expect(heroBlocks).toHaveCount(2);
    const duplicateIds = await heroBlocks.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-block-id')),
    );
    expect(duplicateIds[0]).not.toBe(duplicateIds[1]);

    await page.keyboard.press('Escape');
    await expect(page.locator('.builder-block.is-selected')).toHaveCount(0);

    await heroBlocks.last().click();
    await page.keyboard.press('Control+d');
    await expect(heroBlocks).toHaveCount(3);

    await page.keyboard.press('Delete');
    await expect(heroBlocks).toHaveCount(2);

    await page.keyboard.press('Control+z');
    await expect(heroBlocks).toHaveCount(3);

    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Text block/i }).click();
    await expect(page.getByRole('button', { name: 'Move Text block up' })).toBeVisible();
    await page.getByRole('button', { name: 'Move Text block up' }).click();
    const classesAfterUp = await page
      .locator('.builder-block')
      .evaluateAll((elements) => elements.map((element) => element.className));
    expect(classesAfterUp[2]).toContain('builder-block-text');

    await page.getByRole('button', { name: 'Move Text block down' }).click();
    const classesAfterDown = await page
      .locator('.builder-block')
      .evaluateAll((elements) => elements.map((element) => element.className));
    expect(classesAfterDown[3]).toContain('builder-block-text');
  });

  test('opens the block context menu with right click, actions button and keyboard', async ({
    page,
  }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero Block/i }).click();

    const heroBlocks = page.locator('.builder-block-hero');
    await expect(heroBlocks).toHaveCount(1);

    await heroBlocks.first().click({ button: 'right' });
    const heroMenu = page.getByRole('menu', { name: 'Actions for Hero' });
    await expect(heroMenu).toBeVisible();
    await expect(heroMenu.getByRole('menuitem', { name: 'Move Hero block up' })).toBeDisabled();

    await heroMenu.getByRole('menuitem', { name: 'Duplicate Hero block' }).click();
    await expect(heroMenu).toBeHidden();
    await expect(heroBlocks).toHaveCount(2);

    await heroBlocks.last().hover();
    await heroBlocks.last().getByRole('button', { name: 'More actions for Hero' }).click();
    await expect(heroMenu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(heroMenu).toBeHidden();

    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Heading block/i }).click();
    const headingBlock = page.locator('.builder-block-heading');
    await headingBlock.click({ button: 'right' });
    const headingMenu = page.getByRole('menu', { name: 'Actions for Heading' });
    await expect(headingMenu).toBeVisible();

    await headingMenu.getByRole('menuitem', { name: 'Move Heading block up' }).click();
    const classes = await page
      .locator('.builder-block')
      .evaluateAll((elements) => elements.map((element) => element.className));
    expect(classes[1]).toContain('builder-block-heading');

    await headingBlock.click({ button: 'right' });
    await headingMenu.getByRole('menuitem', { name: 'Edit Heading text' }).click();
    const headingInput = page.getByRole('textbox', { name: 'Edit Heading text' });
    await expect(headingInput).toBeVisible();
    await headingInput.fill('Context menu heading');
    await headingInput.press('Enter');
    await expect(headingBlock.locator('.sb-heading-text')).toHaveText('Context menu heading');

    await headingBlock.click({ button: 'right' });
    await headingMenu.getByRole('menuitem', { name: 'Insert after Heading block' }).click();
    await expect(page.getByRole('dialog', { name: 'Insert widget' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Insert widget' })).toBeHidden();

    await heroBlocks.last().click({ button: 'right' });
    await heroMenu.getByRole('menuitem', { name: 'Delete Hero block' }).click();
    await expect(heroBlocks).toHaveCount(1);
  });

  test('edits from the toolbar edit button and reorders blocks with the drag handle', async ({
    page,
  }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero Block/i }).click();
    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Text block/i }).click();

    const textBlock = page.locator('.builder-block-text');
    await textBlock.hover();
    await page.getByRole('button', { name: 'Edit Text block' }).click();
    const textInput = page.getByRole('textbox', { name: 'Edit Text text' });
    await expect(textInput).toBeVisible();
    await textInput.fill('Toolbar edit');
    await textInput.press('Control+Enter');
    await expect(textBlock.locator('.sb-text-content')).toHaveText('Toolbar edit');

    await textBlock.hover();
    const handle = page.getByRole('button', { name: 'Drag Text block' });
    await expect(handle).toBeVisible();
    const heroBlock = page.locator('.builder-block-hero').first();
    const source = await handle.boundingBox();
    const target = await heroBlock.boundingBox();
    expect(source).not.toBeNull();
    expect(target).not.toBeNull();

    await page.mouse.move(source!.x + source!.width / 2, source!.y + source!.height / 2);
    await page.mouse.down();
    await page.mouse.move(source!.x + source!.width / 2, source!.y + source!.height / 2 - 12, {
      steps: 5,
    });
    await page.mouse.move(target!.x + target!.width / 2, target!.y + 12, { steps: 20 });
    await expect
      .poll(() =>
        page
          .locator('.blocks-flow > .builder-block')
          .first()
          .evaluate((element) => element.className),
      )
      .toContain('builder-block-text');
    await page.mouse.up();

    await expect
      .poll(() =>
        page
          .locator('.blocks-flow > .builder-block')
          .evaluateAll((elements) => elements.map((element) => element.className)),
      )
      .toEqual([
        expect.stringContaining('builder-block-text'),
        expect.stringContaining('builder-block-hero'),
      ]);

    await expect(page.locator('#dnd-action-dragged-el')).toHaveCount(0);
    await expect(page.locator('.builder-block-text')).toHaveCount(1);
    await page.locator('.builder-block-text').hover();
    await page.getByRole('button', { name: 'Drag Text block' }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    await expect
      .poll(() =>
        page
          .locator('.blocks-flow > .builder-block')
          .evaluateAll((elements) => elements.map((element) => element.className)),
      )
      .toEqual([
        expect.stringContaining('builder-block-hero'),
        expect.stringContaining('builder-block-text'),
      ]);
  });

  test('keeps style controls compact on desktop and touch-sized on mobile', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Heading block/i }).click();
    await expect(page.locator('.block-select__label')).toHaveCount(0);

    await page.getByRole('tab', { name: 'Style' }).click();
    const input = page.locator('#spacing-top-Padding');
    await expect(input).toBeVisible();
    const box = await input.boundingBox();
    expect(box).not.toBeNull();

    if (test.info().project.name === 'mobile') {
      expect(box!.height).toBeGreaterThanOrEqual(43.5);
    } else {
      expect(box!.height).toBeGreaterThanOrEqual(30);
      expect(box!.height).toBeLessThanOrEqual(36);
    }
  });

  test('renders privacy-enhanced video embeds from allowlisted providers', async ({ page }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Media');
    await page.getByRole('button', { name: /Add Video block/i }).click();

    const videoBlock = page.locator('.builder-block-video');
    await expect(videoBlock.locator('video')).toBeVisible();
    await expect(videoBlock.locator('iframe')).toHaveCount(0);

    await page.getByLabel('Video Source').selectOption('youtube-nocookie');
    await page.getByLabel('Video ID').fill('dQw4w9WgXcQ');
    const iframe = videoBlock.locator('iframe.sb-video-player');
    await expect(iframe).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
    );
    await expect(iframe).toHaveAttribute('title', 'Watch our gym tour');
    await expect(iframe).toHaveAttribute('loading', 'lazy');
    await expect(iframe).toHaveAttribute('allowfullscreen', '');

    await page.getByLabel('Video Source').selectOption('vimeo');
    await page.getByLabel('Video ID').fill('76979871');
    await expect(iframe).toHaveAttribute('src', 'https://player.vimeo.com/video/76979871?dnt=1');
    await expect(videoBlock.locator('video')).toHaveCount(0);
  });

  test('enables a CSS-only gallery lightbox via hash targets', async ({ page }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Media');
    await page.getByRole('button', { name: /Add Gallery block/i }).click();
    await page.getByLabel('Lightbox').check();

    const gallery = page.locator('.builder-block-gallery');
    await expect(gallery.locator('.sb-gallery-trigger')).toHaveCount(2);
    const overlay = gallery.locator('.sb-gallery-lightbox').first();
    await expect(overlay).toBeHidden();

    await gallery
      .locator('.sb-gallery-trigger')
      .first()
      .evaluate((element) => (element as HTMLElement).click());
    await expect(overlay).toBeVisible();
    await expect(overlay).toHaveAttribute('role', 'dialog');
    await expect(overlay).toHaveAttribute('aria-label', /Image 1:/);

    await overlay
      .locator('.sb-gallery-close')
      .evaluate((element) => (element as HTMLElement).click());
    await expect(overlay).toBeHidden();
  });

  test('configures CSS-only carousel autoplay and scroll settings', async ({ page }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Media');
    await page.getByRole('button', { name: /Add Carousel block/i }).click();

    const carousel = page.locator('.builder-block-carousel .sb-carousel');
    await expect(carousel).toHaveClass(/sb-carousel--autoplay/);
    await expect(carousel.locator('.sb-carousel-slide--clone').first()).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    const track = carousel.locator('.sb-carousel-track');
    const animation = await track.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        name: style.animationName,
        duration: style.animationDuration,
      };
    });
    expect(animation.name).toBe('sb-carousel-marquee');
    expect(animation.duration).toBe('15s');

    await page.getByLabel('Slides per view', { exact: true }).fill('2');
    await page.getByLabel('Gap', { exact: true }).fill('2rem');
    await expect(carousel).toHaveAttribute('style', /--sb-carousel-cols: 2/);
    await expect(carousel).toHaveAttribute('style', /--sb-carousel-gap: 2rem/);

    await page.getByLabel('Navigation', { exact: true }).selectOption('both');
    await expect(carousel).toHaveClass(/sb-carousel--autoplay/);
    await expect(carousel).toHaveClass(/sb-carousel--arrows/);
    await expect(carousel).toHaveClass(/sb-carousel--dots/);
    const autonav = carousel.locator('.sb-carousel-autonav');
    await expect(autonav.locator('.sb-carousel-arrow--next')).toBeVisible();
    await expect(autonav.locator('.sb-carousel-dot')).toHaveCount(3);
    const autoplayAnimation = await track.evaluate(
      (element) => getComputedStyle(element).animationName,
    );
    expect(autoplayAnimation).toBe('sb-carousel-marquee');

    const dots = autonav.locator('.sb-carousel-dot');
    const dotBox = await dots.first().boundingBox();
    expect(dotBox?.width ?? 0).toBeGreaterThanOrEqual(24);
    expect(dotBox?.height ?? 0).toBeGreaterThanOrEqual(24);
    const markBox = await dots.first().locator('.sb-carousel-dot-mark').boundingBox();
    expect(markBox?.width ?? 0).toBeLessThan(dotBox?.width ?? 0);

    const carouselBlock = page.locator('.builder-block-carousel');
    if (test.info().project.name !== 'mobile') {
      const carouselBox = await carouselBlock.boundingBox();
      expect(carouselBox).not.toBeNull();
      await page.mouse.move(
        carouselBox!.x + carouselBox!.width / 2,
        carouselBox!.y + carouselBox!.height / 2,
      );
      await expect(track).toHaveCSS('animation-play-state', 'paused');
      await page.mouse.move(4, 4);
      await expect(track).toHaveCSS('animation-play-state', 'running');
    }
    const nextArrow = autonav.locator('.sb-carousel-arrow--next');
    // Canvas block content is inert while not editing inline; make it focusable to
    // exercise the published focus-within pause rule without CDP.
    await page.mouse.move(4, 4);
    await page.evaluate(() => {
      document.querySelector('.builder-block-carousel .block-content')?.removeAttribute('inert');
    });
    await nextArrow.focus();
    await expect(track).toHaveCSS('animation-play-state', 'paused');
    await nextArrow.evaluate((element) => (element as HTMLElement).blur());
    await page.mouse.move(4, 4);
    await expect(track).toHaveCSS('animation-play-state', 'running');

    await autonav
      .locator('.sb-carousel-arrow--next')
      .evaluate((element) => (element as HTMLElement).click());
    await expect(page).toHaveURL(/-slide-2$/);
    await expect(
      carousel.locator('.sb-carousel-slide').nth(1).locator('.sb-carousel-arrow--next'),
    ).toBeVisible();
    const targetAnimation = await track.evaluate(
      (element) => getComputedStyle(element).animationName,
    );
    expect(targetAnimation).toBe('none');
    await page.evaluate(() => {
      location.hash = '';
    });
    await expect(autonav.locator('.sb-carousel-arrow--next')).toBeVisible();

    await page.getByLabel('Autoplay', { exact: true }).uncheck();
    await expect(carousel).toHaveClass(/sb-carousel--manual/);
    await expect(carousel.locator('.sb-carousel-slide--clone')).toHaveCount(0);
    await expect(carousel.locator('.sb-carousel-autonav')).toHaveCount(0);
    await expect(track).toHaveCSS('scroll-snap-type', 'x mandatory');

    await page.getByLabel('Arrows position', { exact: true }).selectOption('outside');
    await expect(carousel).toHaveClass(/sb-carousel--arrows-outside/);
    const firstSlide = carousel.locator('.sb-carousel-slide').first();
    await expect(firstSlide.locator('.sb-carousel-arrow')).toHaveCount(2);
    await expect(firstSlide.locator('.sb-carousel-dot')).toHaveCount(3);
    await expect(firstSlide.locator('.sb-carousel-arrow--next')).toBeVisible();
    await expect(
      carousel.locator('.sb-carousel-slide').nth(1).locator('.sb-carousel-arrow--next'),
    ).toBeHidden();

    await firstSlide
      .locator('.sb-carousel-arrow--next')
      .evaluate((element) => (element as HTMLElement).click());
    await expect(page).toHaveURL(/-slide-2$/);
    await expect(
      carousel.locator('.sb-carousel-slide').nth(1).locator('.sb-carousel-arrow--next'),
    ).toBeVisible();
    await expect(firstSlide.locator('.sb-carousel-arrow--next')).toBeHidden();

    await page.getByLabel('Navigation', { exact: true }).selectOption('dots');
    await expect(carousel).not.toHaveClass(/sb-carousel--arrows/);
    await expect(carousel).toHaveClass(/sb-carousel--dots/);
    await page.getByLabel('Dots position', { exact: true }).selectOption('inside');
    await expect(carousel).not.toHaveClass(/sb-carousel--dots-outside/);
  });

  test('configures CSS transitions from the Style tab', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Add Heading block/i }).click();
    await page.getByRole('tab', { name: 'Style' }).click();

    await page.locator('#block-transition-duration').fill('300');
    await page.locator('#block-transition-duration').press('Tab');
    await page.locator('#block-transition-easing').selectOption('linear');
    await page.locator('#block-transition-delay').fill('50');
    await page.locator('#block-transition-delay').press('Tab');

    const hasTransitionRule = await page.evaluate(() =>
      Array.from(document.querySelectorAll('head style')).some(
        (style) =>
          style.textContent?.includes('transition-duration: 300ms;') &&
          style.textContent?.includes('transition-timing-function: linear;') &&
          style.textContent?.includes('transition-delay: 50ms;'),
      ),
    );
    expect(hasTransitionRule).toBe(true);

    await page.getByRole('button', { name: 'Hover', exact: true }).click();
    await expect(page.locator('#block-transition-duration')).toHaveCount(0);
  });

  test('adds native audio and privacy-safe map widgets', async ({ page }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Media');
    await page.getByRole('button', { name: /Add Audio block/i }).click();
    await expect(page.locator('.builder-block-audio audio')).toHaveAttribute('controls', '');
    await expect(page.locator('.builder-block-audio audio track')).toHaveAttribute(
      'kind',
      'captions',
    );

    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Map block/i }).click();
    await expect(page.locator('.builder-block-map address')).toContainText('123 Training Blvd');
    const mapBlock = page.locator('.builder-block-map');
    await expect(mapBlock.locator('a')).toHaveAttribute('href', /openstreetmap\.org/);
    await expect(mapBlock.locator('iframe')).toHaveCount(0);

    await page.getByLabel('Map Source').selectOption('openstreetmap');
    const mapIframe = mapBlock.locator('iframe.sb-map-frame');
    await expect(mapIframe).toHaveAttribute(
      'src',
      /https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?bbox=.*marker=40\.71280%2C-74\.00600/,
    );
    await expect(mapIframe).toHaveAttribute('title', 'Find us');
    await expect(mapIframe).toHaveAttribute('loading', 'lazy');

    await page.getByLabel('Latitude').fill('91');
    await expect(mapIframe).toHaveCount(0);
    await page.getByLabel('Latitude').fill('48.8566');
    await page.getByLabel('Longitude').fill('2.3522');
    await expect(mapIframe).toHaveAttribute('src', /marker=48\.85660%2C2\.35220/);
  });

  test('adds P3 catalog widgets and interacting tabs/toggle works without JS', async ({ page }) => {
    await page.goto('/');
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero Block/i }).click();

    const addWidget = async (name: string) => {
      await showWidgetsPanel(page);
      await page.getByRole('button', { name: `Add ${name} block`, exact: true }).click();
    };

    await addWidget('Tabs');
    await addWidget('Toggle');
    for (const name of [
      'Icon',
      'Icon List',
      'Image Box',
      'Social Icons',
      'Alert',
      'Progress',
      'Star Rating',
    ]) {
      await addWidget(name);
    }
    await showWidgetsPanel(page);
    await expandPaletteGroup(page, 'Media');
    await addWidget('Video');

    await expect(page.locator('.builder-block-icon .sb-icon')).toHaveCount(1);
    await expect(page.locator('.builder-block-icon_list .sb-icon_list')).toHaveCount(1);
    await expect(page.locator('.builder-block-image_box .sb-image_box')).toHaveCount(1);
    await expect(page.locator('.builder-block-social_icons .sb-social_icons')).toHaveCount(1);
    await expect(page.locator('.builder-block-alert .sb-alert')).toHaveCount(1);
    await expect(page.locator('.builder-block-progress .sb-progress')).toHaveCount(1);
    await expect(page.locator('.builder-block-star_rating .sb-star_rating')).toHaveCount(1);
    await expect(page.locator('.builder-block-video video')).toHaveAttribute('controls', '');

    const tabs = page.locator('.builder-block-tabs');
    await tabs
      .locator('.sb-tabs-label', { hasText: 'Schedule' })
      .evaluate((element) => (element as HTMLElement).click());
    await expect(tabs.locator('.sb-tabs-input').nth(1)).toBeChecked();
    await expect(tabs.locator('.sb-tabs-panel').nth(1)).toBeVisible();
    await expect(tabs.locator('.sb-tabs-panel').nth(0)).toBeHidden();

    const firstToggle = page.locator('.builder-block-toggle details').first();
    await firstToggle.locator('summary').evaluate((element) => (element as HTMLElement).click());
    await expect(firstToggle).toHaveAttribute('open', '');
  });

  test('manages multiple pages with the local page repository', async ({ page }) => {
    await page.goto('/pages');
    const openPages = async () => {
      await clickTopbarAction(page, 'Pages');
    };
    await openPages();
    const dialog = page.getByRole('dialog', { name: 'Pages' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('No pages yet. Create the first page below.')).toBeVisible();

    await dialog.getByLabel('Slug', { exact: true }).fill('Bad Slug');
    await dialog.getByRole('button', { name: 'Create page' }).click();
    await expect(dialog.getByRole('alert')).toContainText('Use lowercase letters');

    await dialog.getByLabel('Slug', { exact: true }).fill('home');
    await dialog.getByLabel('Title', { exact: true }).fill('Home');
    await dialog.getByLabel('Description', { exact: true }).fill('Main landing page');
    await dialog.getByRole('button', { name: 'Create page' }).click();
    await expect(dialog).toBeHidden();

    await showWidgetsPanel(page);
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero block/i }).click();
    await expect(page.locator('.builder-block-hero')).toHaveCount(1);
    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect(page.getByRole('button', { name: /^Publish$/i })).toBeEnabled();

    await openPages();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Published')).toBeVisible();
    await dialog.getByLabel('Slug', { exact: true }).fill('about');
    await dialog.getByLabel('Title', { exact: true }).fill('About');
    await dialog.getByRole('button', { name: 'Create page' }).click();
    await expect(dialog).toBeHidden();

    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Hero block/i }).click();
    await showWidgetsPanel(page);
    await page.getByRole('button', { name: /Add Text block/i }).click();
    await expect(page.locator('.builder-block-hero')).toHaveCount(1);
    await expect(page.locator('.builder-block-text')).toHaveCount(1);

    await openPages();
    const homeSlug = dialog.locator('.pages-item-slug', { hasText: /^\/home$/ });
    const aboutSlug = dialog.locator('.pages-item-slug', { hasText: /^\/about$/ });
    await expect(homeSlug).toBeVisible();
    await expect(aboutSlug).toBeVisible();
    const homeItem = dialog.locator('.pages-item', { hasText: '/home' });
    await homeItem.getByRole('button', { name: /Open page/ }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('.builder-block-hero')).toHaveCount(1);
    await expect(page.locator('.builder-block-text')).toHaveCount(0);

    await openPages();
    const homeItemAgain = dialog.locator('.pages-item', { hasText: '/home' });
    await homeItemAgain.getByRole('button', { name: /Delete page/ }).click();
    await homeItemAgain.getByRole('button', { name: /Confirm delete/ }).click();
    await expect(homeSlug).toHaveCount(0);
    await expect(aboutSlug).toBeVisible();
    await expect(dialog.getByText('Current page')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('.builder-block-text')).toHaveCount(1);

    await page.reload();
    await expect(page.locator('.builder-block-text')).toHaveCount(1);
    await openPages();
    await expect(dialog.locator('.pages-item-slug', { hasText: /^\/about$/ })).toBeVisible();
    await expect(dialog.locator('.pages-item-slug', { hasText: /^\/home$/ })).toHaveCount(0);
    await expect(dialog.getByText('Published')).toHaveCount(0);
  });

  test('manages per-page history with the local page repository', async ({ page }) => {
    await page.goto('/pages');
    await clickTopbarAction(page, 'Pages');
    const pagesDialog = page.getByRole('dialog', { name: 'Pages' });
    await pagesDialog.getByLabel('Slug', { exact: true }).fill('home');
    await pagesDialog.getByLabel('Title', { exact: true }).fill('Home');
    await pagesDialog.getByRole('button', { name: 'Create page' }).click();
    await expect(pagesDialog).toBeHidden();

    await showWidgetsPanel(page);
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero block/i }).click();
    await expect(page.locator('.builder-block-hero')).toHaveCount(1);

    const versionCount = () =>
      page.evaluate(() =>
        Math.max(
          0,
          ...Object.keys(localStorage)
            .filter((key) => key.startsWith('venezia_builder_demo_pages:versions:'))
            .map((key) => (JSON.parse(localStorage.getItem(key) ?? '[]') as unknown[]).length),
        ),
      );

    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect.poll(versionCount).toBe(1);

    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Second version');
    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect.poll(versionCount).toBe(2);

    await clickTopbarAction(page, 'History');
    const historyDialog = page.getByRole('dialog', { name: 'Page history' });
    await expect(historyDialog).toBeVisible();
    const versionItems = historyDialog.locator('.versions-item');
    await expect(versionItems).toHaveCount(2);

    const oldest = versionItems.nth(1);
    await oldest.getByRole('button', { name: 'Compare', exact: true }).click();
    await expect(historyDialog.getByText('Modified: 1')).toBeVisible();

    await oldest.getByRole('button', { name: /Rename version/ }).click();
    await oldest.getByLabel('Version label').fill('Initial launch');
    await oldest.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(oldest.locator('.versions-label')).toHaveText('Initial launch');

    await oldest.getByRole('button', { name: 'Restore', exact: true }).click();
    await expect(historyDialog).toBeHidden();
    await expect(page.locator('.sb-hero-title')).toHaveText(
      'Build Beautiful High-Performance Pages',
    );

    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect.poll(versionCount).toBe(3);

    await clickTopbarAction(page, 'History');
    await expect(historyDialog).toBeVisible();
    await expect(versionItems).toHaveCount(3);
    await historyDialog
      .locator('.versions-item')
      .first()
      .getByRole('button', { name: /Delete version/ })
      .click();
    await expect(versionItems).toHaveCount(2);
    await expect(
      historyDialog.locator('.versions-label', { hasText: 'Initial launch' }),
    ).toBeVisible();
  });

  test('edits page metadata in the pages panel', async ({ page }) => {
    await page.goto('/pages');
    const openPages = async () => {
      await clickTopbarAction(page, 'Pages');
    };
    await openPages();
    const dialog = page.getByRole('dialog', { name: 'Pages' });
    await dialog.getByLabel('Slug', { exact: true }).fill('home');
    await dialog.getByLabel('Title', { exact: true }).fill('Home');
    await dialog.getByLabel('Description', { exact: true }).fill('Portada principal');
    await dialog.getByRole('button', { name: 'Create page' }).click();
    await expect(dialog).toBeHidden();

    await openPages();
    const homeItem = dialog.locator('.pages-item', { hasText: '/home' });
    await homeItem.getByRole('button', { name: /Edit page/ }).click();
    await homeItem.getByLabel('Slug', { exact: true }).fill('inicio');
    await homeItem.getByLabel('Title', { exact: true }).fill('Inicio');
    await homeItem.getByLabel('Description', { exact: true }).fill('Portada principal');
    await homeItem.getByRole('button', { name: 'Save', exact: true }).click();
    const renamedHome = dialog.locator('.pages-item', { hasText: '/inicio' });
    await expect(renamedHome.locator('.pages-item-slug')).toHaveText('/inicio');
    await expect(renamedHome.locator('.pages-item-title')).toHaveText('Inicio');

    await dialog.getByLabel('Slug', { exact: true }).fill('about');
    await dialog.getByLabel('Title', { exact: true }).fill('About');
    await dialog.getByRole('button', { name: 'Create page' }).click();
    await expect(dialog).toBeHidden();

    await openPages();
    const aboutItem = dialog.locator('.pages-item', { hasText: '/about' });
    await aboutItem.getByRole('button', { name: /Edit page/ }).click();
    await aboutItem.getByLabel('Slug', { exact: true }).fill('inicio');
    await aboutItem.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(aboutItem.getByRole('alert')).toContainText('Could not update the page');
    await aboutItem.getByRole('button', { name: 'Cancel', exact: true }).click();

    await page.reload();
    await openPages();
    const persisted = dialog.locator('.pages-item', { hasText: '/inicio' });
    await expect(persisted.locator('.pages-item-title')).toHaveText('Inicio');
    await expect(dialog.locator('.pages-item', { hasText: '/home' })).toHaveCount(0);
  });

  test('keeps per-page drafts separate from published content until publishing', async ({
    page,
  }) => {
    await page.goto('/pages');
    await clickTopbarAction(page, 'Pages');
    const pagesDialog = page.getByRole('dialog', { name: 'Pages' });
    await pagesDialog.getByLabel('Slug', { exact: true }).fill('home');
    await pagesDialog.getByLabel('Title', { exact: true }).fill('Home');
    await pagesDialog.getByRole('button', { name: 'Create page' }).click();
    await expect(pagesDialog).toBeHidden();

    await showWidgetsPanel(page);
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero block/i }).click();
    await expect(page.locator('.builder-block-hero')).toHaveCount(1);

    const versionCount = () =>
      page.evaluate(() =>
        Math.max(
          0,
          ...Object.keys(localStorage)
            .filter((key) => key.startsWith('venezia_builder_demo_pages:versions:'))
            .map((key) => (JSON.parse(localStorage.getItem(key) ?? '[]') as unknown[]).length),
        ),
      );
    const draftHeroTitle = () =>
      page.evaluate(() => {
        const key = Object.keys(localStorage).find((item) =>
          item.startsWith('venezia_builder_demo_pages:draft:'),
        );
        if (!key) return null;
        const pageData = JSON.parse(localStorage.getItem(key) ?? 'null') as {
          blocks?: Array<{ content?: { title?: string } }>;
        } | null;
        return pageData?.blocks?.[0]?.content?.title ?? null;
      });
    const publishedHeroTitle = () =>
      page.evaluate(() => {
        const key = Object.keys(localStorage).find((item) =>
          item.startsWith('venezia_builder_demo_pages:page:'),
        );
        if (!key) return null;
        const pageData = JSON.parse(localStorage.getItem(key) ?? 'null') as {
          blocks?: Array<{ content?: { title?: string } }>;
        } | null;
        return pageData?.blocks?.[0]?.content?.title ?? null;
      });

    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect.poll(versionCount).toBe(1);

    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Draft headline');
    await clickTopbarAction(page, 'Save draft');
    await expect.poll(draftHeroTitle).toBe('Draft headline');
    expect(await publishedHeroTitle()).toBe('Build Beautiful High-Performance Pages');

    await page.reload();
    await expect(page.locator('.sb-hero-title')).toHaveText('Draft headline');

    await clickTopbarAction(page, 'History');
    const historyDialog = page.getByRole('dialog', { name: 'Page history' });
    await expect(historyDialog).toBeVisible();
    await expect(historyDialog.getByRole('heading', { name: 'Draft' })).toBeVisible();
    await expect(historyDialog.getByRole('button', { name: 'Open draft' })).toBeVisible();
    await expect(historyDialog.locator('.versions-item')).toHaveCount(1);

    await historyDialog.getByRole('button', { name: 'Open draft' }).click();
    await expect(historyDialog).toBeHidden();
    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect.poll(versionCount).toBe(2);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            Object.keys(localStorage).filter((key) =>
              key.startsWith('venezia_builder_demo_pages:draft:'),
            ).length,
        ),
      )
      .toBe(0);
    expect(await publishedHeroTitle()).toBe('Draft headline');

    await clickTopbarAction(page, 'History');
    await expect(historyDialog).toBeVisible();
    await expect(historyDialog.getByRole('heading', { name: 'Draft' })).toHaveCount(0);
    await expect(historyDialog.locator('.versions-item')).toHaveCount(2);
  });

  test('discards a per-page draft from history and restores the published page', async ({
    page,
  }) => {
    await page.goto('/pages');
    await clickTopbarAction(page, 'Pages');
    const pagesDialog = page.getByRole('dialog', { name: 'Pages' });
    await pagesDialog.getByLabel('Slug', { exact: true }).fill('home');
    await pagesDialog.getByLabel('Title', { exact: true }).fill('Home');
    await pagesDialog.getByRole('button', { name: 'Create page' }).click();
    await expect(pagesDialog).toBeHidden();

    await showWidgetsPanel(page);
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero block/i }).click();
    await expect(page.locator('.builder-block-hero')).toHaveCount(1);
    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          Object.keys(localStorage)
            .filter((key) => key.startsWith('venezia_builder_demo_pages:versions:'))
            .reduce(
              (total, key) =>
                total + (JSON.parse(localStorage.getItem(key) ?? '[]') as unknown[]).length,
              0,
            ),
        ),
      )
      .toBe(1);

    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Draft to discard');
    await clickTopbarAction(page, 'Save draft');
    await expect
      .poll(() =>
        page.evaluate(() =>
          Object.keys(localStorage).some((key) =>
            key.startsWith('venezia_builder_demo_pages:draft:'),
          ),
        ),
      )
      .toBe(true);

    await page.reload();
    await expect(page.locator('.sb-hero-title')).toHaveText('Draft to discard');
    await clickTopbarAction(page, 'History');
    const historyDialog = page.getByRole('dialog', { name: 'Page history' });
    await expect(historyDialog).toBeVisible();
    await expect(historyDialog.getByRole('heading', { name: 'Draft' })).toBeVisible();

    await historyDialog.getByRole('button', { name: 'Discard draft', exact: true }).click();
    await expect(
      historyDialog.getByRole('button', { name: 'Confirm discard', exact: true }),
    ).toBeVisible();
    await historyDialog.getByRole('button', { name: 'Confirm discard', exact: true }).click();
    await expect(historyDialog.getByRole('heading', { name: 'Draft' })).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            Object.keys(localStorage).filter((key) =>
              key.startsWith('venezia_builder_demo_pages:draft:'),
            ).length,
        ),
      )
      .toBe(0);
    await expect(historyDialog.locator('.versions-item')).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(historyDialog).toBeHidden();
    await expect(page.locator('.sb-hero-title')).toHaveText(
      'Build Beautiful High-Performance Pages',
    );
  });

  test('duplicates a page from the pages panel', async ({ page }) => {
    await page.goto('/pages');
    await clickTopbarAction(page, 'Pages');
    const dialog = page.getByRole('dialog', { name: 'Pages' });
    await dialog.getByLabel('Slug', { exact: true }).fill('home');
    await dialog.getByLabel('Title', { exact: true }).fill('Home');
    await dialog.getByLabel('Description', { exact: true }).fill('Original description');
    await dialog.getByRole('button', { name: 'Create page' }).click();
    await expect(dialog).toBeHidden();

    await showWidgetsPanel(page);
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero block/i }).click();
    await expect(page.locator('.builder-block-hero')).toHaveCount(1);
    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect(page.locator('.sb-hero-title')).toHaveText(
      'Build Beautiful High-Performance Pages',
    );

    await clickTopbarAction(page, 'Pages');
    const homeItem = dialog.locator('.pages-item', { hasText: '/home' });
    await homeItem.getByRole('button', { name: /Duplicate page/ }).click();
    await expect(homeItem.getByText('Duplicate page', { exact: true })).toBeVisible();
    await expect(homeItem.getByLabel('Slug', { exact: true })).toHaveValue('home-copy');
    await expect(homeItem.getByLabel('Title', { exact: true })).toHaveValue('Home (copy)');
    await expect(homeItem.getByLabel('Description', { exact: true })).toHaveValue(
      'Original description',
    );
    await homeItem.getByLabel('Slug', { exact: true }).fill('home-copia');
    await homeItem.getByLabel('Title', { exact: true }).fill('Home copia');
    await homeItem.getByRole('button', { name: 'Create copy', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('.builder-block-hero')).toHaveCount(1);
    const copyId = await page.evaluate(() => {
      const index = JSON.parse(
        localStorage.getItem('venezia_builder_demo_pages:index') ?? '[]',
      ) as Array<{ id: string; slug: string }>;
      return index.find((entry) => entry.slug === 'home-copia')?.id ?? null;
    });
    expect(copyId).not.toBeNull();
    await expect.poll(() => new URL(page.url()).searchParams.get('page')).toBe(copyId);

    await clickTopbarAction(page, 'Pages');
    const copyItem = dialog.locator('.pages-item', { hasText: '/home-copia' });
    await expect(copyItem.locator('.pages-item-title')).toHaveText('Home copia');
    await expect(copyItem.getByText('Current page')).toBeVisible();
    const originalItem = dialog.locator('.pages-item', { hasText: /^Home\s*$/ });
    await expect(originalItem).toHaveCount(0);

    const homeAgain = dialog.locator('.pages-item', {
      has: page.locator('.pages-item-slug', { hasText: /^\/home$/ }),
    });
    await homeAgain.getByRole('button', { name: /Duplicate page/ }).click();
    await homeAgain.getByLabel('Slug', { exact: true }).fill('home-copia');
    await homeAgain.getByRole('button', { name: 'Create copy', exact: true }).click();
    await expect(homeAgain.getByRole('alert')).toContainText('Could not duplicate the page');
    await expect(page.locator('.editor-topbar .status-error')).toHaveCount(0);
    await homeAgain.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    await page.reload();
    await expect.poll(() => new URL(page.url()).searchParams.get('page')).toBe(copyId);
    await clickTopbarAction(page, 'Pages');
    await expect(dialog.locator('.pages-item-slug', { hasText: /^\/home$/ })).toBeVisible();
    await expect(dialog.locator('.pages-item-slug', { hasText: /^\/home-copia$/ })).toBeVisible();
    const copyAfterReload = dialog.locator('.pages-item', {
      has: page.locator('.pages-item-slug', { hasText: /^\/home-copia$/ }),
    });
    await expect(copyAfterReload.getByText('Current page')).toBeVisible();
  });

  test('exports all pages as a backup and restores them into an empty repository', async ({
    page,
  }) => {
    await page.goto('/pages');
    const openPages = async () => {
      await clickTopbarAction(page, 'Pages');
    };
    await openPages();
    const dialog = page.getByRole('dialog', { name: 'Pages' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Export backup' })).toBeDisabled();

    await dialog.getByLabel('Slug', { exact: true }).fill('home');
    await dialog.getByLabel('Title', { exact: true }).fill('Home');
    await dialog.getByLabel('Description', { exact: true }).fill('Main page');
    await dialog.getByRole('button', { name: 'Create page' }).click();
    await expect(dialog).toBeHidden();

    await showWidgetsPanel(page);
    await expandPaletteGroup(page, 'Content');
    await page.getByRole('button', { name: /Add Hero block/i }).click();
    await expect(page.locator('.builder-block-hero')).toHaveCount(1);
    await page.getByRole('button', { name: /^Publish$/i }).click();
    await expect(page.locator('.sb-hero-title')).toHaveText(
      'Build Beautiful High-Performance Pages',
    );

    await clickTopbarAction(page, 'History');
    const historyDialog = page.getByRole('dialog', { name: 'Page history' });
    await expect(historyDialog).toBeVisible();
    const historyVersion = historyDialog.locator('.versions-item').first();
    await historyVersion.getByRole('button', { name: /Rename version/ }).click();
    await historyVersion.getByLabel('Version label').fill('Launch backup');
    await historyVersion.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(historyVersion.locator('.versions-label')).toHaveText('Launch backup');
    await page.keyboard.press('Escape');
    await expect(historyDialog).toBeHidden();

    await openPages();
    await expect(dialog).toBeVisible();
    const downloadPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Export backup' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('venezia-pages-backup.json');
    const backupPath = await download.path();
    expect(backupPath).not.toBeNull();
    await expect(dialog.getByRole('status')).toHaveText('Pages backup downloaded.');
    const backup = JSON.parse(readFileSync(backupPath ?? '', 'utf8')) as {
      format: string;
      version: number;
      pages: Array<{
        slug: string;
        status: string;
        title: string;
        versions?: Array<{
          info: { status: string; label?: string; blockCount?: number };
          page: unknown;
        }>;
      }>;
    };
    expect(backup.format).toBe('venezia-pages-backup');
    expect(backup.version).toBe(2);
    expect(backup.pages.map((entry) => [entry.slug, entry.status, entry.title])).toEqual([
      ['home', 'published', 'Home'],
    ]);
    expect(backup.pages[0]?.versions).toHaveLength(1);
    expect(backup.pages[0]?.versions?.[0]?.info).toMatchObject({
      status: 'published',
      label: 'Launch backup',
      blockCount: 1,
    });

    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await openPages();
    await expect(dialog.getByText('No pages yet. Create the first page below.')).toBeVisible();

    const fileInput = dialog.locator('input[type="file"]');
    await fileInput.setInputFiles(backupPath ?? '');
    await expect(dialog.getByRole('status')).toHaveText('Pages restored from the backup.');
    const restoredItem = dialog.locator('.pages-item', { hasText: '/home' });
    await expect(restoredItem).toBeVisible();
    await expect(restoredItem).toContainText('Published');
    await expect(restoredItem).toContainText('Current page');

    await fileInput.setInputFiles(backupPath ?? '');
    await expect(dialog.getByRole('alert')).toContainText('Could not import the pages backup.');
    await expect(page.locator('.editor-topbar .status-error')).toHaveCount(0);
    await expect(dialog.locator('.pages-item')).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('.sb-hero-title')).toHaveText(
      'Build Beautiful High-Performance Pages',
    );

    await clickTopbarAction(page, 'History');
    await expect(historyDialog).toBeVisible();
    await expect(historyDialog.locator('.versions-item')).toHaveCount(1);
    await expect(historyDialog.locator('.versions-label')).toHaveText('Launch backup');
    await expect(historyDialog.getByRole('button', { name: 'Restore', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(historyDialog).toBeHidden();
  });

  test('filters pages by title and slug in the pages panel', async ({ page }) => {
    await page.goto('/pages');
    const openPages = async () => {
      await clickTopbarAction(page, 'Pages');
    };
    const dialog = page.getByRole('dialog', { name: 'Pages' });

    const createPage = async (slug: string, title: string): Promise<void> => {
      await openPages();
      await expect(dialog).toBeVisible();
      await dialog.getByLabel('Slug', { exact: true }).fill(slug);
      await dialog.getByLabel('Title', { exact: true }).fill(title);
      await dialog.getByRole('button', { name: 'Create page' }).click();
      await expect(dialog).toBeHidden();
    };

    await createPage('inicio', 'Inicio');
    await createPage('sobre-nosotros', 'Página sobre nosotros');
    await createPage('contacto', 'Contacto');

    await openPages();
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.pages-item')).toHaveCount(3);

    const search = dialog.getByLabel('Search pages', { exact: true });
    await search.fill('pagina');
    await expect(dialog.locator('.pages-item')).toHaveCount(1);
    await expect(dialog.locator('.pages-item')).toContainText('Página sobre nosotros');
    await expect(dialog.locator('.pages-item')).toContainText('/sobre-nosotros');

    await search.fill('CONTACTO');
    await expect(dialog.locator('.pages-item')).toHaveCount(1);
    await expect(dialog.locator('.pages-item')).toContainText('/contacto');

    await search.fill('zzz');
    await expect(dialog.locator('.pages-item')).toHaveCount(0);
    await expect(dialog.getByRole('status')).toHaveText('No pages match your search.');

    await dialog.getByRole('button', { name: 'Clear search' }).click();
    await expect(search).toHaveValue('');
    await expect(dialog.locator('.pages-item')).toHaveCount(3);

    await search.fill('inicio');
    await expect(dialog.locator('.pages-item')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    await openPages();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Search pages', { exact: true })).toHaveValue('');
    await expect(dialog.locator('.pages-item')).toHaveCount(3);
  });

  test('keeps nested container geometry WYSIWYG with a single empty drop zone', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Add container', exact: true }).click();
    const root = page.locator('#editor-canvas .blocks-flow > .builder-block-container');
    await expect(root).toHaveCount(1);

    await page.getByRole('button', { name: 'More actions for Container' }).click();
    await page.getByRole('menuitem', { name: 'Add new container' }).click();
    const nested = root.locator(
      '.block-content--container > .sb-container > .sb-container-inner > .builder-block-container',
    );
    await expect(nested).toHaveCount(1);

    const emptyState = await page.evaluate(() => {
      const readBox = (element: Element) => {
        const style = getComputedStyle(element);
        return {
          padding: [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft],
          border: [
            style.borderTopWidth,
            style.borderRightWidth,
            style.borderBottomWidth,
            style.borderLeftWidth,
          ],
        };
      };
      const canvas = document.querySelector('.canvas-container')!;
      const blocks = Array.from(document.querySelectorAll('.builder-block'));
      const contentContainers = Array.from(document.querySelectorAll('.block-content--container'));
      const surfaces = Array.from(
        document.querySelectorAll('.builder-block-container .sb-container'),
      );
      const emptyZone = document.querySelector('.container-empty')!;
      const emptyStyle = getComputedStyle(emptyZone);
      return {
        canvasPadding: readBox(canvas).padding,
        blockBoxes: blocks.map(readBox),
        contentBoxes: contentContainers.map(readBox),
        surfaceBoxes: surfaces.map(readBox),
        emptyZone: {
          style: emptyStyle.borderTopStyle,
          width: emptyStyle.borderTopWidth,
          paddingTop: emptyStyle.paddingTop,
        },
        emptyZoneCount: document.querySelectorAll('.container-empty').length,
        nestedFlowMinHeight: getComputedStyle(document.querySelector('.nested-flow')!).minHeight,
      };
    });

    expect(emptyState.canvasPadding).toEqual(['0px', '0px', '0px', '0px']);
    for (const box of [...emptyState.blockBoxes, ...emptyState.contentBoxes]) {
      expect(box.padding).toEqual(['0px', '0px', '0px', '0px']);
      expect(box.border).toEqual(['0px', '0px', '0px', '0px']);
    }
    for (const box of emptyState.surfaceBoxes) {
      expect(box.padding).toEqual(['16px', '24px', '16px', '24px']);
      expect(box.border).toEqual(['0px', '0px', '0px', '0px']);
    }
    expect(emptyState.emptyZoneCount).toBe(1);
    expect(emptyState.emptyZone.style).toBe('dashed');
    expect(emptyState.emptyZone.width).toBe('1px');
    expect(emptyState.emptyZone.paddingTop).not.toBe('0px');
    expect(emptyState.nestedFlowMinHeight).toBe('0px');

    await nested.locator('.container-empty__add').click();
    const dialog = page.getByRole('dialog', { name: 'Insert widget' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Add Heading block' }).click();
    await expect(dialog).toBeHidden();
    await expect(nested.locator('.builder-block-heading')).toHaveCount(1);

    const geometry = await page.evaluate(() => {
      const rect = (element: Element) => {
        const box = element.getBoundingClientRect();
        return { left: box.left, top: box.top, width: box.width, height: box.height };
      };
      const canvas = document.querySelector('.canvas-container')!;
      const canvasBox = canvas.getBoundingClientRect();
      const viewport = document.querySelector('.canvas-viewport')!;
      const headingBlock = document.querySelector('.builder-block-heading')!;
      const headingContent = headingBlock.querySelector(':scope > .block-content')!;
      const headingRenderer = headingBlock.querySelector('.sb-heading')!;
      const nestedContainer = headingBlock.closest('.builder-block-container')!;
      const nestedContainerContent = nestedContainer.querySelector(
        ':scope > .block-content--container',
      )!;
      const nestedSurface = nestedContainer.querySelector(
        ':scope > .block-content--container > .sb-container',
      )!;
      const surfaceStyle = getComputedStyle(nestedSurface);
      const blocks = Array.from(document.querySelectorAll('#editor-canvas .builder-block'));
      const blockBoxes = blocks.map((block) => block.getBoundingClientRect());
      return {
        headingBlock: rect(headingBlock),
        headingContent: rect(headingContent),
        headingRenderer: rect(headingRenderer),
        nestedContainer: rect(nestedContainer),
        nestedContainerContent: rect(nestedContainerContent),
        nestedSurface: rect(nestedSurface),
        surfacePadding: [
          surfaceStyle.paddingTop,
          surfaceStyle.paddingRight,
          surfaceStyle.paddingBottom,
          surfaceStyle.paddingLeft,
        ],
        minBlockLeft: Math.min(...blockBoxes.map((box) => box.left)),
        maxBlockRight: Math.max(...blockBoxes.map((box) => box.right)),
        canvasLeft: canvasBox.left,
        canvasRight: canvasBox.right,
        viewportScrollWidth: viewport.scrollWidth,
        viewportClientWidth: viewport.clientWidth,
      };
    });

    expect(geometry.surfacePadding).toEqual(['16px', '24px', '16px', '24px']);
    expectSameRect(geometry.headingBlock, geometry.headingContent);
    expectSameRect(geometry.headingBlock, geometry.headingRenderer);
    expectSameRect(geometry.nestedContainer, geometry.nestedContainerContent);
    expectSameRect(geometry.nestedContainer, geometry.nestedSurface);
    expect(geometry.viewportScrollWidth).toBeLessThanOrEqual(geometry.viewportClientWidth);
    expect(geometry.minBlockLeft).toBeGreaterThanOrEqual(geometry.canvasLeft - 1);
    expect(geometry.maxBlockRight).toBeLessThanOrEqual(geometry.canvasRight + 1);
  });

  test('paints hover, selection and drop chrome as accessible non-layout overlays', async ({
    page,
  }) => {
    const isMobile = test.info().project.name === 'mobile';
    await page.goto('/');
    await page.getByRole('button', { name: /Add Container block/i }).click();
    const container = page.locator('#editor-canvas .blocks-flow > .builder-block-container');
    await container.locator('.container-empty__add').click();
    const dialog = page.getByRole('dialog', { name: 'Insert widget' });
    await dialog.getByRole('button', { name: 'Add Heading block' }).click();
    await expect(dialog).toBeHidden();
    const headingBlock = container.locator('.builder-block-heading');
    await expect(headingBlock).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(page.locator('.builder-block.is-selected')).toHaveCount(0);
    await page.mouse.move(0, 0);

    const readOverlays = () =>
      page.evaluate(() => {
        const read = (selector: string) => {
          const element = document.querySelector(selector)!;
          const after = getComputedStyle(element, '::after');
          const before = getComputedStyle(element, '::before');
          const toolbar = element.querySelector(':scope > .block-toolbar');
          const box = element.getBoundingClientRect();
          return {
            afterOpacity: after.opacity,
            afterShadow: after.boxShadow,
            beforeContent: before.content,
            beforeHeight: before.height,
            beforeBackground: before.backgroundColor,
            beforeShadow: before.boxShadow,
            toolbarVisibility: toolbar ? getComputedStyle(toolbar).visibility : null,
            rect: { left: box.left, top: box.top, width: box.width, height: box.height },
          };
        };
        return {
          heading: read('.builder-block-heading'),
          container: read('.builder-block-container'),
        };
      });

    const normal = await readOverlays();
    expect(normal.heading.afterOpacity).toBe('0');
    expect(normal.heading.afterShadow).toBe('none');
    expect(normal.container.afterOpacity).toBe('0');
    expect(normal.heading.toolbarVisibility).toBe('hidden');
    expect(normal.container.toolbarVisibility).toBe('hidden');

    if (!isMobile) {
      await headingBlock.hover();
      const hovered = await readOverlays();
      expect(hovered.heading.afterOpacity).toBe('1');
      expect(hovered.heading.afterShadow).toContain('rgb(37, 99, 235)');
      expect(hovered.heading.toolbarVisibility).toBe('visible');
      expect(hovered.container.afterOpacity).toBe('0');
      expect(hovered.container.toolbarVisibility).toBe('hidden');
      expectSameRect(hovered.heading.rect, normal.heading.rect);
      expectSameRect(hovered.container.rect, normal.container.rect);
    }

    await page.getByRole('button', { name: 'Select Heading block' }).click();
    await expect(headingBlock).toHaveClass(/is-selected/);
    const selected = await readOverlays();
    expect(selected.heading.afterOpacity).toBe('1');
    expect(selected.heading.afterShadow).toContain('rgb(12, 13, 14)');
    expect(selected.heading.afterShadow).toContain('rgb(184, 75, 50)');
    expect(selected.heading.toolbarVisibility).toBe('visible');
    expect(selected.container.afterOpacity).toBe('0');
    expect(selected.container.toolbarVisibility).toBe('hidden');
    expectSameRect(selected.heading.rect, normal.heading.rect);
    expectSameRect(selected.container.rect, normal.container.rect);

    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.querySelector('.editor-app')!);
      const read = (name: string) => style.getPropertyValue(name).trim();
      return {
        hover: read('--vz-editor-canvas-hover'),
        selection: read('--vz-editor-canvas-selection'),
        contrast: read('--vz-editor-canvas-selection-contrast'),
        focus: read('--vz-editor-focus-ring-canvas'),
      };
    });
    expect(contrastRatio(tokens.contrast, '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(tokens.selection, tokens.contrast)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(tokens.hover, '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(tokens.hover, tokens.contrast)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(tokens.focus, '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(tokens.focus, tokens.contrast)).toBeGreaterThanOrEqual(3);

    if (!isMobile) {
      const dragState = await page.evaluate(async () => {
        const target = document.querySelector('.builder-block-heading')!;
        const before = target.getBoundingClientRect();
        const dataTransfer = new DataTransfer();
        dataTransfer.setData('application/x-venezia-block', 'text');
        const box = target.getBoundingClientRect();
        target.dispatchEvent(
          new DragEvent('dragover', {
            bubbles: true,
            cancelable: true,
            clientX: box.left + box.width / 2,
            clientY: box.top + 1,
            dataTransfer,
          }),
        );
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const beforePseudo = getComputedStyle(target, '::before');
        const afterPseudo = getComputedStyle(target, '::after');
        const after = target.getBoundingClientRect();
        const result = {
          hasDropClass: target.classList.contains('drop-before'),
          beforeContent: beforePseudo.content,
          beforeHeight: beforePseudo.height,
          beforeBackground: beforePseudo.backgroundColor,
          beforeShadow: beforePseudo.boxShadow,
          hoverOpacity: afterPseudo.opacity,
          rectStable:
            Math.abs(before.left - after.left) <= 1 &&
            Math.abs(before.top - after.top) <= 1 &&
            Math.abs(before.width - after.width) <= 1 &&
            Math.abs(before.height - after.height) <= 1,
        };
        target.dispatchEvent(new DragEvent('dragleave', { bubbles: true, cancelable: true }));
        await new Promise((resolve) => requestAnimationFrame(resolve));
        return { ...result, leftClass: target.classList.contains('drop-before') };
      });
      expect(dragState.hasDropClass).toBe(true);
      expect(dragState.beforeContent).toBe('""');
      expect(dragState.beforeHeight).toBe('4px');
      expect(dragState.beforeBackground).toBe('rgb(184, 75, 50)');
      expect(dragState.beforeShadow).toContain('rgb(12, 13, 14)');
      expect(dragState.hoverOpacity).toBe('0');
      expect(dragState.rectStable).toBe(true);
      expect(dragState.leftClass).toBe(false);
    }

    await page.mouse.move(0, 0);
    await page.keyboard.press('Escape');
    await expect(page.locator('.builder-block.is-selected')).toHaveCount(0);
    const deselected = await readOverlays();
    expect(deselected.heading.afterOpacity).toBe('0');
    expect(deselected.container.afterOpacity).toBe('0');
  });

  test('editor chrome uses the architectural dark palette with AA contrast tokens', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('header.editor-topbar')).toBeVisible();
    const normalize = (value: string): string => {
      const hex = value.trim().toLowerCase();
      if (/^#[0-9a-f]{3}$/.test(hex)) {
        return (
          '#' +
          hex
            .slice(1)
            .split('')
            .map((char) => char + char)
            .join('')
        );
      }
      return hex;
    };
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.querySelector('.editor-app')!);
      const read = (name: string) => style.getPropertyValue(name).trim().toLowerCase();
      const resolve = (value: string) => {
        const match = /^var\((--[\w-]+)\)$/.exec(value);
        return match?.[1] ? read(match[1]) : value;
      };
      return {
        primary: read('--vz-editor-primary'),
        primaryHover: read('--vz-editor-primary-hover'),
        onPrimary: read('--vz-editor-on-primary'),
        accentFg: read('--vz-editor-accent-fg'),
        bgTopbar: read('--vz-editor-bg-topbar'),
        bgPanel: read('--vz-editor-bg-panel'),
        bgField: read('--vz-editor-bg-field'),
        bgRaised: read('--vz-editor-bg-raised'),
        bgHover: read('--vz-editor-bg-hover'),
        bgSelected: read('--vz-editor-bg-selected'),
        textPrimary: read('--vz-editor-text-primary'),
        textSecondary: read('--vz-editor-text-secondary'),
        textTertiary: read('--vz-editor-text-tertiary'),
        focusRing: resolve(read('--vz-editor-focus-ring')),
      };
    });
    for (const key of Object.keys(tokens) as Array<keyof typeof tokens>) {
      tokens[key] = normalize(tokens[key]);
    }

    expect(tokens.primary).toBe('#b84b32');
    expect(tokens.onPrimary).toBe('#ffffff');
    expect(tokens.accentFg).toBe('#e07a5f');
    expect(tokens.focusRing).toBe(tokens.accentFg);
    expect(contrastRatio(tokens.onPrimary, tokens.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.onPrimary, tokens.primaryHover)).toBeGreaterThanOrEqual(4.5);

    const surfaces = [
      tokens.bgTopbar,
      tokens.bgPanel,
      tokens.bgField,
      tokens.bgRaised,
      tokens.bgHover,
      tokens.bgSelected,
    ];
    for (const surface of surfaces) {
      expect(contrastRatio(tokens.accentFg, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(tokens.textPrimary, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(tokens.textSecondary, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(tokens.textTertiary, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(tokens.focusRing, surface)).toBeGreaterThanOrEqual(3);
    }
  });

  test('collapses secondary topbar actions into the overflow menu on narrow viewports', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 800 });
    await page.goto('/');
    const topbar = page.locator('header.editor-topbar');
    await expect(topbar).toBeVisible();
    const barBox = await topbar.boundingBox();
    expect(barBox?.height ?? 999).toBeLessThanOrEqual(50);
    await expect(topbar.locator('.topbar-secondary').first()).toBeHidden();

    const more = topbar.getByRole('button', { name: 'More actions', exact: true });
    await expect(more).toBeVisible();
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await more.click();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('menu', { name: 'More actions' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Templates', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect(more).toBeFocused();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(100);
    await expect(topbar.locator('.device-switcher')).toBeHidden();
    await more.click();
    const tabletItem = page.getByRole('menuitem', { name: 'Tablet', exact: true });
    await expect(tabletItem).toBeVisible();
    await tabletItem.click();
    await expect(page.locator('.canvas-container')).toHaveClass(/canvas-container--tablet/);
    await expect(more).toHaveAttribute('aria-expanded', 'false');

    const metrics = await page.evaluate(() => {
      const bar = document.querySelector('.editor-topbar') as HTMLElement;
      return { width: bar.clientWidth, scrollWidth: bar.scrollWidth, height: bar.offsetHeight };
    });
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.width + 1);
    expect(metrics.height).toBeLessThanOrEqual(50);
  });
});
