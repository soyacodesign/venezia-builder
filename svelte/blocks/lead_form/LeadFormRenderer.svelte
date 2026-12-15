<script lang="ts">
  import { advancedClasses } from '../advancedClasses';
  import type { StyleProps, AdvancedProps } from '../../../core/types';
  import { resolveHeadingLevel } from '../headingLevel';

  interface FormField {
    id?: string;
    name: string;
    label: string;
    type?: string;
    required?: boolean;
  }

  interface Props {
    id?: string;
    content: {
      title?: string;
      headingLevel?: number;
      subtitle?: string;
      action?: string;
      submitLabel?: string;
      subject?: string;
      redirectUrl?: string;
      fields?: FormField[];
    };
    styles?: StyleProps | undefined;
    advanced?: AdvancedProps | undefined;
  }

  let { id, content, styles: _styles, advanced }: Props = $props();
  const level = $derived(resolveHeadingLevel(content.headingLevel, 2));
  const actionUrl = $derived(
    content.action && content.action.startsWith('https://')
      ? content.action
      : 'https://example.com/api/contact',
  );
</script>

<section {id} class={`sb-lead_form ${id ? `sb-${id}` : ''} ${advancedClasses(advanced)}`.trim()}>
  <div class="sb-lead_form-container">
    {#if content.title}
      <svelte:element this={`h${level}`} class={`sb-lead_form-title sb-type-h${level}`}
        >{content.title}</svelte:element
      >
    {/if}
    {#if content.subtitle}
      <p class="sb-lead_form-subtitle sb-type-body">{content.subtitle}</p>
    {/if}

    <form method="POST" action={actionUrl} class="sb-lead_form-form">
      {#if content.subject}
        <input type="hidden" name="_subject" value={content.subject} />
      {/if}
      {#if content.redirectUrl}
        <input type="hidden" name="_next" value={content.redirectUrl} />
      {/if}

      {#if content.fields && content.fields.length > 0}
        {#each content.fields as field (field.id ?? field.name)}
          <div class="sb-lead_form-group">
            <label for={`field-${id ?? 'f'}-${field.name}`} class="sb-lead_form-label sb-type-body">
              {field.label}
              {#if field.required}
                <span aria-hidden="true">*</span>
              {/if}
            </label>
            {#if field.type === 'textarea'}
              <textarea
                id={`field-${id ?? 'f'}-${field.name}`}
                name={field.name}
                required={field.required}
                rows={4}
                class="sb-lead_form-textarea"></textarea>
            {:else}
              <input
                id={`field-${id ?? 'f'}-${field.name}`}
                type={field.type ?? 'text'}
                name={field.name}
                required={field.required}
                class="sb-lead_form-input"
              />
            {/if}
          </div>
        {/each}
      {/if}

      <button type="submit" class="sb-lead_form-button sb-type-button">
        {content.submitLabel ?? 'Submit'}
      </button>
    </form>
  </div>
</section>
