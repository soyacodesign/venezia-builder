// adapters/localPageRepository.test.ts
import { describe, it, expect } from 'vitest';
import { LocalPageRepository, createLocalPageRepository } from './localPageRepository';
import type { StorageLike } from './localStorageAdapter';
import { PageRepositoryError } from '../core/storage/pageRepository';
import type { ValidatedPage } from '../core/types/page';

class MockStorage implements StorageLike {
  private store: Map<string, string> = new Map();
  public throwOnGet = false;
  public throwOnSet = false;
  public throwQuotaOnSet = false;
  public quotaKeyPrefix: string | null = null;

  getItem(key: string): string | null {
    if (this.throwOnGet) throw new Error('Simulated read failure');
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (
      this.throwQuotaOnSet ||
      (this.quotaKeyPrefix !== null && key.startsWith(this.quotaKeyPrefix))
    ) {
      const err = new Error('QuotaExceededError');
      err.name = 'QuotaExceededError';
      throw err;
    }
    if (this.throwOnSet) throw new Error('Simulated write failure');
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  keys(): string[] {
    return [...this.store.keys()].sort();
  }
}

const dummyPage = {
  schemaVersion: 1,
  globalSettings: {
    colors: [],
    fonts: [],
    typographyPresets: {},
    layout: { containerWidth: 1200, sectionGap: '2rem', breakpoints: { tablet: 768, mobile: 480 } },
    borderRadius: '4px',
  },
  blocks: [],
  seo: {
    title: 'Inicio',
    description: 'Pagina inicial',
    og: { title: '', description: '' },
    jsonLd: [],
  },
} as unknown as ValidatedPage;

function changedPage(title: string, description = 'Descripcion'): ValidatedPage {
  return {
    ...dummyPage,
    seo: { ...dummyPage.seo, title, description },
  } as ValidatedPage;
}

async function expectCode(promise: Promise<unknown>, code: string): Promise<void> {
  const error = await promise.catch((err: unknown) => err);
  expect(error).toBeInstanceOf(PageRepositoryError);
  expect((error as PageRepositoryError).code).toBe(code);
}

describe('adapters/localPageRepository', () => {
  it('lists an empty collection and creates a page with derived metadata', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });
    expect(await repository.listPages()).toEqual([]);
    expect(await repository.loadPage('home')).toBeNull();

    const settings = await repository.savePage('home', { slug: '  Inicio  ', page: dummyPage });

    expect(settings.id).toBe('home');
    expect(settings.slug).toBe('inicio');
    expect(settings.title).toBe('Inicio');
    expect(settings.description).toBe('Pagina inicial');
    expect(settings.status).toBe('draft');
    expect(settings.publishedAt).toBeUndefined();
    expect(Number.isNaN(Date.parse(settings.createdAt))).toBe(false);

    const summaries = await repository.listPages();
    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toMatchObject({ ...settings, blockCount: 0 });
    expect(JSON.parse(mock.getItem('venezia_pages:index')!)).toEqual(summaries);
    expect(JSON.parse(mock.getItem('venezia_pages:page:home')!)).toEqual(dummyPage);
  });

  it('creates repository instances through the factory', () => {
    const repository = createLocalPageRepository({ storage: new MockStorage(), prefix: 'site' });
    expect(repository).toBeInstanceOf(LocalPageRepository);
  });

  it('updates metadata while preserving createdAt, status and publishedAt', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });
    const created = await repository.savePage('home', {
      slug: 'home',
      title: 'Home',
      description: 'Original',
      page: dummyPage,
    });
    const published = await repository.publishPage('home', {
      slug: 'home',
      title: 'Home',
      description: 'Original',
      page: changedPage('Publicada'),
    });

    const updated = await repository.savePage('home', {
      slug: 'landing',
      title: 'Landing',
      page: changedPage('Borrador'),
    });

    expect(updated.createdAt).toBe(created.createdAt);
    expect(updated.status).toBe('published');
    expect(updated.publishedAt).toBe(published.publishedAt);
    expect(updated.slug).toBe('landing');
    expect(updated.title).toBe('Landing');
    expect(updated.description).toBe('Original');
    const loaded = await repository.loadPage('home');
    expect(loaded?.settings).toEqual(updated);
    expect(loaded?.page.seo.title).toBe('Borrador');
  });

  it('counts nested blocks in page summaries', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });
    const nested = {
      ...dummyPage,
      blocks: [
        {
          id: 'outer',
          type: 'container',
          content: {},
          children: [{ id: 'inner', type: 'hero', content: {} }],
        },
      ],
    } as unknown as ValidatedPage;

    const settings = await repository.savePage('nested', { slug: 'nested', page: nested });
    const [summary] = await repository.listPages();

    expect(settings.id).toBe('nested');
    expect(summary?.blockCount).toBe(2);
  });

  it('rejects invalid ids, slugs and metadata with typed errors', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });

    await expectCode(repository.loadPage('../escape'), 'invalid_page_id');
    await expectCode(
      repository.savePage('bad id', { slug: 'ok', page: dummyPage }),
      'invalid_page_id',
    );
    await expectCode(
      repository.savePage('home', { slug: 'Not Valid', page: dummyPage }),
      'invalid_slug',
    );
    await expectCode(repository.savePage('home', { slug: '', page: dummyPage }), 'invalid_slug');
    await expectCode(
      repository.savePage('home', { slug: 'a'.repeat(81), page: dummyPage }),
      'invalid_slug',
    );
    await expectCode(
      repository.savePage('home', { slug: 'home', title: 'bad\u0000title', page: dummyPage }),
      'invalid_settings',
    );
    await expectCode(
      repository.savePage('home', {
        slug: 'home',
        title: 'x'.repeat(161),
        page: dummyPage,
      }),
      'invalid_settings',
    );
    await expectCode(
      repository.savePage('home', {
        slug: 'home',
        description: 'x'.repeat(321),
        page: dummyPage,
      }),
      'invalid_settings',
    );
    expect(await repository.listPages()).toEqual([]);
  });

  it('enforces unique slugs across pages while allowing keeping or reusing a freed slug', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });
    await repository.savePage('home', { slug: 'home', page: dummyPage });
    await repository.savePage('about', { slug: 'about', page: dummyPage });

    await expectCode(repository.savePage('about', { slug: 'home', page: dummyPage }), 'slug_taken');

    const renamed = await repository.savePage('home', { slug: 'welcome', page: dummyPage });
    expect(renamed.slug).toBe('welcome');
    await expectCode(
      repository.savePage('about', { slug: 'welcome', page: dummyPage }),
      'slug_taken',
    );
    await repository.deletePage('home');
    await expect(
      repository.savePage('about', { slug: 'welcome', page: dummyPage }),
    ).resolves.toMatchObject({ slug: 'welcome' });
    expect((await repository.listPages()).map((page) => page.slug)).toEqual(['welcome']);
  });

  it('deletes a page and cascades its content and version history without touching others', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });
    await repository.publishPage('home', { slug: 'home', page: dummyPage });
    await repository.publishPage('about', { slug: 'about', page: dummyPage });
    const [homeVersion] = await repository.listVersions('home');
    const [aboutVersion] = await repository.listVersions('about');

    await repository.deletePage('home');

    expect(await repository.listPages()).toEqual([expect.objectContaining({ id: 'about' })]);
    expect(await repository.loadPage('home')).toBeNull();
    expect(await repository.listVersions('home')).toEqual([]);
    expect(mock.getItem('venezia_pages:page:home')).toBeNull();
    expect(mock.getItem(`venezia_pages:versions:home`)).toBeNull();
    expect(mock.getItem(`venezia_pages:version:home:${homeVersion!.id}`)).toBeNull();
    expect(await repository.loadPage('about')).not.toBeNull();
    expect(await repository.loadVersion('about', aboutVersion!.id)).toEqual(dummyPage);

    await expect(repository.deletePage('missing')).resolves.toBeUndefined();
    expect(mock.getItem('venezia_pages:index')).toBe(JSON.stringify(await repository.listPages()));
  });

  it('publishes versions per page with retention, rename and delete', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock, maxVersions: 2 });
    await repository.savePage('home', { slug: 'home', page: dummyPage });
    await repository.publishPage('home', { slug: 'home', page: changedPage('V1') });
    await repository.publishPage('home', { slug: 'home', page: changedPage('V2') });
    await repository.publishPage('home', { slug: 'home', page: changedPage('V3') });
    await repository.publishPage('about', { slug: 'about', page: changedPage('About') });

    const homeVersions = await repository.listVersions('home');
    expect(homeVersions).toHaveLength(2);
    expect(homeVersions.every((version) => version.status === 'published')).toBe(true);
    expect(homeVersions[0]?.blockCount).toBe(0);
    expect(mock.getItem(`venezia_pages:versions:about`)).not.toBeNull();

    const latestId = homeVersions[0]!.id;
    await repository.renameVersion('home', latestId, '  Launch  ');
    const renamed = await repository.listVersions('home');
    expect(renamed[0]?.label).toBe('Launch');
    await repository.renameVersion('home', latestId, '   ');
    expect((await repository.listVersions('home'))[0]?.label).toBeUndefined();
    await repository.renameVersion('home', 'missing', 'Ignored');

    expect(await repository.loadVersion('home', latestId)).toMatchObject({
      seo: { title: 'V3' },
    });
    expect(await repository.loadVersion('home', 'missing')).toBeNull();
    expect(await repository.loadVersion('about', latestId)).toBeNull();

    await repository.deleteVersion('home', latestId);
    expect((await repository.listVersions('home')).map((version) => version.id)).not.toContain(
      latestId,
    );
    expect(mock.getItem(`venezia_pages:version:home:${latestId}`)).toBeNull();
    await expect(repository.deleteVersion('home', 'missing')).resolves.toBeUndefined();
  });

  it('imports version snapshots with metadata, retention and upsert', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock, maxVersions: 2 });
    await repository.savePage('home', { slug: 'home', page: dummyPage });

    await repository.importVersion(
      'home',
      {
        id: 'v1',
        createdAt: '2026-12-01T10:00:00.000Z',
        status: 'published',
        label: '  First  ',
        blockCount: 0,
      },
      changedPage('One'),
    );
    await repository.importVersion(
      'home',
      {
        id: 'v2',
        createdAt: '2026-12-02T10:00:00.000Z',
        status: 'published',
        blockCount: 1,
      },
      changedPage('Two'),
    );
    await repository.importVersion(
      'home',
      { id: 'v3', createdAt: '2026-12-03T10:00:00.000Z', status: 'draft' },
      changedPage('Three'),
    );

    const versions = await repository.listVersions('home');
    expect(versions.map((version) => version.id)).toEqual(['v3', 'v2']);
    expect(versions[0]).toEqual({
      id: 'v3',
      createdAt: '2026-12-03T10:00:00.000Z',
      status: 'draft',
    });
    expect(versions[1]).toEqual({
      id: 'v2',
      createdAt: '2026-12-02T10:00:00.000Z',
      status: 'published',
      blockCount: 1,
    });
    expect(mock.getItem('venezia_pages:version:home:v1')).toBeNull();
    expect((await repository.loadVersion('home', 'v3'))?.seo.title).toBe('Three');

    await repository.importVersion(
      'home',
      {
        id: 'v3',
        createdAt: '2026-12-04T10:00:00.000Z',
        status: 'published',
        label: 'Updated',
        blockCount: 0,
      },
      changedPage('Three updated'),
    );
    const updated = await repository.listVersions('home');
    expect(updated.map((version) => version.id)).toEqual(['v3', 'v2']);
    expect(updated[0]).toMatchObject({
      id: 'v3',
      label: 'Updated',
      createdAt: '2026-12-04T10:00:00.000Z',
      status: 'published',
    });
    expect((await repository.loadVersion('home', 'v3'))?.seo.title).toBe('Three updated');
  });

  it('validates imported versions and rolls back quota failures', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });
    await expectCode(
      repository.importVersion(
        'missing',
        { id: 'v1', createdAt: '2026-12-01T10:00:00.000Z', status: 'published' },
        dummyPage,
      ),
      'page_not_found',
    );
    await repository.savePage('home', { slug: 'home', page: dummyPage });
    await expectCode(
      repository.importVersion(
        'home',
        { id: '', createdAt: '2026-12-01T10:00:00.000Z', status: 'published' },
        dummyPage,
      ),
      'invalid_settings',
    );
    await expectCode(
      repository.importVersion(
        'home',
        { id: 'v1', createdAt: 'not-a-date', status: 'published' },
        dummyPage,
      ),
      'invalid_settings',
    );
    await expectCode(
      repository.importVersion(
        'home',
        {
          id: 'v1',
          createdAt: '2026-12-01T10:00:00.000Z',
          status: 'published',
          label: 'x'.repeat(81),
        },
        dummyPage,
      ),
      'invalid_settings',
    );

    await repository.importVersion(
      'home',
      { id: 'v1', createdAt: '2026-12-01T10:00:00.000Z', status: 'published' },
      changedPage('Original'),
    );
    const beforeIndex = mock.getItem('venezia_pages:versions:home');
    const beforeSnapshot = mock.getItem('venezia_pages:version:home:v1');

    mock.quotaKeyPrefix = 'venezia_pages:version:home:';
    await expectCode(
      repository.importVersion(
        'home',
        { id: 'v2', createdAt: '2026-12-02T10:00:00.000Z', status: 'published' },
        changedPage('Quota'),
      ),
      'quota_exceeded',
    );
    expect(mock.getItem('venezia_pages:versions:home')).toBe(beforeIndex);
    expect(mock.getItem('venezia_pages:version:home:v1')).toBe(beforeSnapshot);
    expect(await repository.loadVersion('home', 'v2')).toBeNull();

    mock.quotaKeyPrefix = 'venezia_pages:versions:home';
    await expectCode(
      repository.importVersion(
        'home',
        { id: 'v2', createdAt: '2026-12-02T10:00:00.000Z', status: 'published' },
        changedPage('Quota index'),
      ),
      'quota_exceeded',
    );
    expect(mock.getItem('venezia_pages:versions:home')).toBe(beforeIndex);
    expect(mock.getItem('venezia_pages:version:home:v2')).toBeNull();
  });

  it('migrates a legacy single page once without deleting the legacy key', async () => {
    const mock = new MockStorage();
    const legacyPayload = JSON.stringify({
      ...dummyPage,
      blocks: [
        {
          id: 'outer',
          type: 'container',
          content: {},
          children: [{ id: 'inner', type: 'hero', content: {} }],
        },
      ],
    });
    mock.setItem('venezia_saved_page', legacyPayload);
    const repository = new LocalPageRepository({ storage: mock });

    const pages = await repository.listPages();

    expect(pages).toHaveLength(1);
    expect(pages[0]).toMatchObject({
      id: 'home',
      slug: 'home',
      title: 'Inicio',
      description: 'Pagina inicial',
      status: 'draft',
      blockCount: 2,
    });
    expect(mock.getItem('venezia_saved_page')).toBe(legacyPayload);
    expect(JSON.parse(mock.getItem('venezia_pages:page:home')!)).toEqual(JSON.parse(legacyPayload));
    const loaded = await repository.loadPage('home');
    expect(loaded?.settings.slug).toBe('home');
    expect(loaded?.page).toEqual(JSON.parse(legacyPayload));

    await repository.deletePage('home');
    expect(await repository.listPages()).toEqual([]);
    expect(await repository.loadPage('home')).toBeNull();
    expect(mock.getItem('venezia_saved_page')).toBe(legacyPayload);
  });

  it('supports configuring the legacy key and disabling migration', async () => {
    const mock = new MockStorage();
    mock.setItem('old_page', JSON.stringify(dummyPage));
    const custom = new LocalPageRepository({
      storage: mock,
      prefix: 'site',
      legacyKey: 'old_page',
      legacyPageId: 'portada',
      legacySlug: 'portada',
    });
    expect(await custom.listPages()).toMatchObject([{ id: 'portada', slug: 'portada' }]);

    const disabled = new LocalPageRepository({
      storage: mock,
      prefix: 'other',
      legacyKey: null,
    });
    expect(await disabled.listPages()).toEqual([]);
  });

  it('fails closed on corrupted index, legacy payload, page content or snapshots', async () => {
    const mock = new MockStorage();
    mock.setItem('venezia_saved_page', '{ bad json');
    const legacyRepository = new LocalPageRepository({ storage: mock });
    await expectCode(legacyRepository.listPages(), 'storage_read');
    expect(mock.getItem('venezia_saved_page')).toBe('{ bad json');

    const corruptIndex = new MockStorage();
    corruptIndex.setItem('venezia_pages:index', '{ bad json');
    await expectCode(
      new LocalPageRepository({ storage: corruptIndex }).listPages(),
      'storage_read',
    );

    const invalidEntry = new MockStorage();
    invalidEntry.setItem('venezia_pages:index', JSON.stringify([{ id: '../bad' }]));
    await expectCode(
      new LocalPageRepository({ storage: invalidEntry }).listPages(),
      'storage_read',
    );

    const corruptPage = new MockStorage();
    const repo = new LocalPageRepository({ storage: corruptPage });
    await repo.savePage('home', { slug: 'home', page: dummyPage });
    corruptPage.setItem('venezia_pages:page:home', '{ bad json');
    await expectCode(repo.loadPage('home'), 'storage_read');
    expect(corruptPage.getItem('venezia_pages:page:home')).toBe('{ bad json');

    const corruptVersions = new MockStorage();
    const versionRepo = new LocalPageRepository({ storage: corruptVersions });
    await versionRepo.publishPage('home', { slug: 'home', page: dummyPage });
    corruptVersions.setItem('venezia_pages:versions:home', 'null');
    await expectCode(versionRepo.listVersions('home'), 'storage_read');
  });

  it('reports storage read failures and unavailable storage with typed errors', async () => {
    const mock = new MockStorage();
    mock.throwOnGet = true;
    const repository = new LocalPageRepository({ storage: mock });
    await expectCode(repository.listPages(), 'storage_unavailable');

    const unavailable = new LocalPageRepository();
    await expectCode(unavailable.listPages(), 'storage_unavailable');
    await expectCode(
      unavailable.savePage('home', { slug: 'home', page: dummyPage }),
      'storage_unavailable',
    );
    await expectCode(unavailable.deletePage('home'), 'storage_unavailable');
  });

  it('maps quota failures to quota_exceeded and preserves previous data', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });
    await repository.savePage('home', { slug: 'home', title: 'Home', page: dummyPage });

    mock.throwQuotaOnSet = true;
    await expectCode(
      repository.savePage('about', { slug: 'about', page: dummyPage }),
      'quota_exceeded',
    );
    expect(mock.getItem('venezia_pages:page:about')).toBeNull();
    expect(await repository.listPages()).toHaveLength(1);

    await expectCode(
      repository.savePage('home', {
        slug: 'welcome',
        title: 'Changed',
        page: changedPage('Changed'),
      }),
      'quota_exceeded',
    );
    expect((await repository.loadPage('home'))?.page.seo.title).toBe('Inicio');
    expect((await repository.loadPage('home'))?.settings.title).toBe('Home');

    mock.throwQuotaOnSet = false;
    mock.quotaKeyPrefix = 'venezia_pages:version:';
    await expectCode(
      repository.publishPage('home', {
        slug: 'home',
        title: 'Home',
        page: changedPage('Published'),
      }),
      'quota_exceeded',
    );
    expect((await repository.loadPage('home'))?.page.seo.title).toBe('Inicio');
    expect(await repository.listVersions('home')).toEqual([]);
    expect(mock.getItem('venezia_pages:page:home')).not.toBeNull();
  });

  it('rolls back page and index when a new snapshot or version index cannot be written', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });
    await repository.publishPage('home', { slug: 'home', page: dummyPage });
    const [first] = await repository.listVersions('home');

    mock.quotaKeyPrefix = 'venezia_pages:version:home:';
    await expectCode(
      repository.publishPage('home', { slug: 'home', page: changedPage('V2') }),
      'quota_exceeded',
    );
    expect(await repository.listVersions('home')).toEqual([first]);
    expect((await repository.loadPage('home'))?.page.seo.title).toBe('Inicio');

    mock.quotaKeyPrefix = 'venezia_pages:versions:home';
    await expectCode(
      repository.publishPage('home', { slug: 'home', page: changedPage('V2') }),
      'quota_exceeded',
    );
    expect(await repository.listVersions('home')).toEqual([first]);
    expect((await repository.loadPage('home'))?.page.seo.title).toBe('Inicio');
    expect(mock.keys().filter((key) => key.startsWith('venezia_pages:version:home:'))).toHaveLength(
      1,
    );
  });

  it('stores per-page drafts separately from published content and cleans them up', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });
    await repository.savePage('home', { slug: 'home', page: dummyPage });
    await repository.savePage('about', { slug: 'about', page: dummyPage });

    await repository.saveDraft('home', { slug: 'home', page: changedPage('Home draft') });
    await repository.saveDraft('about', { slug: 'about', page: changedPage('About draft') });

    expect(await repository.loadDraft('missing')).toBeNull();
    expect((await repository.loadDraft('home'))?.seo.title).toBe('Home draft');
    expect((await repository.loadDraft('about'))?.seo.title).toBe('About draft');
    expect((await repository.loadPage('home'))?.page.seo.title).toBe('Inicio');
    expect((await repository.listPages())[0]?.title).toBe('Inicio');

    await repository.discardDraft('about');
    expect(await repository.loadDraft('about')).toBeNull();
    expect((await repository.loadDraft('home'))?.seo.title).toBe('Home draft');

    await repository.publishPage('home', { slug: 'home', page: changedPage('Published') });
    expect(await repository.loadDraft('home')).toBeNull();
    expect(await repository.listVersions('home')).toHaveLength(1);

    await repository.saveDraft('home', { slug: 'home', page: changedPage('Pending') });
    await repository.deletePage('home');
    expect(mock.getItem('venezia_pages:draft:home')).toBeNull();
    await expectCode(
      repository.saveDraft('home', { slug: 'home', page: dummyPage }),
      'page_not_found',
    );
    await expectCode(
      repository.saveDraft('about', { slug: 'Bad Slug', page: dummyPage }),
      'invalid_slug',
    );
  });

  it('fails closed on corrupted drafts and preserves previous drafts during quota failures', async () => {
    const mock = new MockStorage();
    const repository = new LocalPageRepository({ storage: mock });
    await repository.savePage('home', { slug: 'home', page: dummyPage });
    await repository.saveDraft('home', { slug: 'home', page: changedPage('Saved draft') });

    mock.quotaKeyPrefix = 'venezia_pages:draft:';
    await expectCode(
      repository.saveDraft('home', { slug: 'home', page: changedPage('Lost draft') }),
      'quota_exceeded',
    );
    expect((await repository.loadDraft('home'))?.seo.title).toBe('Saved draft');

    mock.quotaKeyPrefix = null;
    mock.setItem('venezia_pages:draft:home', '{ broken draft');
    await expectCode(repository.loadDraft('home'), 'storage_read');
    expect(mock.getItem('venezia_pages:draft:home')).toBe('{ broken draft');
  });
});
