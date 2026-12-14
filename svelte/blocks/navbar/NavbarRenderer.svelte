<script lang="ts">
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { t } from '../../i18n';

  interface NavLink {
    id?: string;
    label?: string;
    url?: string;
  }

  interface Props {
    id?: string;
    content: {
      brand?: string;
      links?: NavLink[];
      ctaText?: string;
      ctaUrl?: string;
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const links = $derived(content.links ?? []);
</script>

<header {id} class={`sb-navbar ${id ? `sb-${id}` : ''} ${advanced?.customClass ?? ''}`.trim()}>
  <div class="sb-navbar-container">
    {#if content.brand}
      <span class="sb-navbar-brand sb-type-h3">{content.brand}</span>
    {/if}
    {#if links.length > 0}
      <nav class="sb-navbar-nav" aria-label={t('blocks.navbar.primaryNav')}>
        <ul class="sb-navbar-links">
          {#each links as link (link.id ?? link.label)}
            {#if link.label && link.url}
              <li>
                <!-- href es una URL de contenido estático, no una ruta de SvelteKit -->
                <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
                <a href={link.url} class="sb-navbar-link sb-type-body">{link.label}</a>
              </li>
            {/if}
          {/each}
        </ul>
      </nav>
    {/if}
    {#if content.ctaText && content.ctaUrl}
      <!-- href es una URL de contenido estático, no una ruta de SvelteKit -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a href={content.ctaUrl} class="sb-navbar-cta sb-type-button">{content.ctaText}</a>
    {/if}
  </div>
</header>
