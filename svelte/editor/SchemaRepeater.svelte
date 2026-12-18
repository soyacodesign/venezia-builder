<script lang="ts">
  import type { PropertySchema } from '../../core/types/schema';
  import RepeaterControl, { type RepeaterItem } from '../controls/RepeaterControl.svelte';
  import { translatePropertyLabel } from '../i18n/schemaLabels';
  import SchemaField from './SchemaField.svelte';

  interface Props {
    property: PropertySchema;
    items: Array<Record<string, unknown>>;
    onchange: (items: Array<Record<string, unknown>>) => void;
    errors?: ReadonlyMap<string, string>;
  }

  const { property, items, onchange, errors }: Props = $props();
  const itemFields = $derived(property.itemFields ?? []);

  const normalizedItems = $derived(
    items.map((item, index) => ({
      ...item,
      id: typeof item['id'] === 'string' ? item['id'] : `item-${index}`,
    })) as RepeaterItem[],
  );

  function defaultForField(field: PropertySchema): unknown {
    if (field.defaultValue !== undefined && field.defaultValue !== null) {
      return structuredClone(field.defaultValue);
    }
    if (field.type === 'number') return 0;
    if (field.type === 'boolean') return false;
    if (field.type === 'image') return { src: '', alt: '', width: 1, height: 1 };
    return '';
  }

  function createItem(): RepeaterItem {
    const item: RepeaterItem = { id: crypto.randomUUID() };
    for (const field of itemFields) {
      item[field.name] = defaultForField(field);
    }
    return item;
  }

  function handleChange(next: RepeaterItem[]): void {
    onchange(next as Array<Record<string, unknown>>);
  }

  function updateField(index: number, name: string, value: unknown): void {
    const next = normalizedItems.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [name]: value } : item,
    );
    handleChange(next);
  }
</script>

<RepeaterControl
  label={translatePropertyLabel(property.label)}
  items={normalizedItems}
  onchange={handleChange}
  newItemFactory={createItem}
>
  {#snippet itemSnippet(item, index)}
    <div class="schema-repeater-fields">
      {#each itemFields as field (field.name)}
        <SchemaField
          property={field}
          value={item[field.name]}
          error={errors?.get(`${index}.${field.name}`)}
          onchange={(value) => updateField(index, field.name, value)}
        />
      {/each}
    </div>
  {/snippet}
</RepeaterControl>

{#if errors?.get(property.name)}
  <p class="schema-error" role="alert">{errors.get(property.name)}</p>
{/if}

<style>
  .schema-repeater-fields {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    width: 100%;
  }

  .schema-error {
    margin: 0.25rem 0 0;
    color: var(--vz-editor-error-text);
    font-size: 0.75rem;
    font-weight: 500;
  }
</style>
