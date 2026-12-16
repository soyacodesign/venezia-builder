import { describe, it, expect } from 'vitest';
import * as editorEntry from './editor';
import * as rendererEntry from './renderer';

describe('split editor/renderer entries', () => {
  it('exposes the editor API from the editor entry', () => {
    expect(editorEntry.EditorApp).toBeDefined();
    expect(editorEntry.PagePreview).toBeDefined();
    expect(editorEntry.EditorStore).toBeDefined();
    expect(editorEntry.LocalMediaAdapter).toBeDefined();
  });

  it('exposes renderers and publish helpers from the renderer entry', () => {
    expect(rendererEntry.HeroRenderer).toBeDefined();
    expect(rendererEntry.TeamRenderer).toBeDefined();
    expect(rendererEntry.renderPublishedPage).toBeDefined();
    expect(rendererEntry.getPageBlockCss).toBeDefined();
    expect(rendererEntry.blockTemplates).toHaveLength(4);
  });
});
