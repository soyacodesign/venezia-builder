<script lang="ts">
  import type { Block } from '../../core/types/block';
  import { getBlockSchema } from '../../core/blocks/registry';
  import { resolveHeadingLevel } from '../blocks/headingLevel';
  import { t } from '../i18n';
  import { translateBlockLabel } from '../i18n/schemaLabels';

  interface Props {
    block: Block;
    onchange: (patch: Record<string, unknown>) => void;
    onfinish: () => void;
  }

  const { block, onchange, onfinish }: Props = $props();

  const content = $derived(
    block.content as {
      text?: string;
      label?: string;
      headingLevel?: number;
      align?: 'left' | 'center' | 'right';
      variant?: 'primary' | 'secondary';
    },
  );
  const schema = $derived(getBlockSchema(block.type));
  const label = $derived(translateBlockLabel(schema?.label ?? block.type));
  const text = $derived(block.type === 'button' ? (content.label ?? '') : (content.text ?? ''));
  const level = $derived(
    block.type === 'heading' ? resolveHeadingLevel(content.headingLevel, 2) : 2,
  );
  const align = $derived(content.align ?? 'left');
  const variant = $derived(content.variant ?? 'primary');

  function focusElement(node: HTMLElement): void {
    node.focus();
    if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
      node.select();
    }
  }

  function handleInput(event: Event): void {
    const target = event.currentTarget as HTMLInputElement | HTMLTextAreaElement;
    if (block.type === 'button') {
      onchange({ label: target.value });
    } else {
      onchange({ text: target.value });
    }
  }

  function handleSingleLineKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' || event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      onfinish();
    }
  }

  function handleTextareaKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' || ((event.ctrlKey || event.metaKey) && event.key === 'Enter')) {
      event.preventDefault();
      event.stopPropagation();
      onfinish();
    }
  }
</script>

{#if block.type === 'heading'}
  <section
    id={block.id}
    class={`sb-heading sb-heading--${align} sb-${block.id} ${block.advanced?.customClass ?? ''}`.trim()}
  >
    <div class="sb-heading-container">
      <input
        class={`inline-editor__input sb-heading-text sb-type-h${level}`}
        type="text"
        value={text}
        aria-label={t('editor.inlineEdit', { type: label })}
        use:focusElement
        oninput={handleInput}
        onblur={onfinish}
        onkeydown={handleSingleLineKeydown}
      />
    </div>
  </section>
{:else if block.type === 'text'}
  <section
    id={block.id}
    class={`sb-text sb-text--${align} sb-${block.id} ${block.advanced?.customClass ?? ''}`.trim()}
  >
    <div class="sb-text-container">
      <textarea
        class="inline-editor__input inline-editor__textarea sb-text-content sb-type-body"
        rows={Math.min(12, Math.max(2, text.split('\n').length))}
        value={text}
        aria-label={t('editor.inlineEdit', { type: label })}
        use:focusElement
        oninput={handleInput}
        onblur={onfinish}
        onkeydown={handleTextareaKeydown}></textarea>
    </div>
  </section>
{:else if block.type === 'button'}
  <section
    id={block.id}
    class={`sb-button sb-button--${align} sb-${block.id} ${block.advanced?.customClass ?? ''}`.trim()}
  >
    <div class="sb-button-container">
      <input
        class={`inline-editor__button sb-button-link sb-button-link--${variant} sb-type-button`}
        type="text"
        value={text}
        aria-label={t('editor.inlineEdit', { type: label })}
        use:focusElement
        oninput={handleInput}
        onblur={onfinish}
        onkeydown={handleSingleLineKeydown}
      />
    </div>
  </section>
{/if}

<style>
  .inline-editor__input {
    display: block;
    width: 100%;
    box-sizing: border-box;
    padding: 0.125rem 0.25rem;
    border: 2px solid var(--vz-editor-primary);
    border-radius: var(--vz-editor-radius-sm);
    background: transparent;
    outline: none;
  }

  .inline-editor__textarea {
    min-height: 4rem;
    line-height: inherit;
    white-space: pre-wrap;
    resize: vertical;
  }

  .inline-editor__button {
    box-sizing: border-box;
    min-width: 8rem;
    max-width: 100%;
    border: 2px solid var(--vz-editor-primary);
    outline: none;
    text-align: center;
    cursor: text;
  }

  .inline-editor__input:focus,
  .inline-editor__button:focus {
    box-shadow: 0 0 0 2px var(--vz-editor-bg-topbar);
  }
</style>
