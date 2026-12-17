// svelte/i18n/validation.ts
import type { ValidationCode } from '../../core/validators/validatePage';
import { t, type MessageKey } from './index';

const MESSAGE_KEYS: Partial<Record<ValidationCode, MessageKey>> = {
  invalid_scheme: 'validation.invalidScheme',
  invalid_image: 'validation.invalidImage',
  invalid_heading_level: 'validation.invalidHeading',
  invalid_embed: 'validation.invalidEmbed',
  invalid_coordinates: 'validation.invalidCoordinates',
  invalid_custom_class: 'validation.invalidClass',
  invalid_custom_css: 'validation.invalidCustomCss',
  invalid_length: 'validation.invalidLength',
  out_of_range: 'validation.invalidLength',
  invalid_color: 'validation.invalidColor',
  unknown_property: 'validation.unknownProperty',
  invalid_custom_property: 'validation.unknownProperty',
  invalid_identifier: 'validation.invalidClass',
  invalid_font_family: 'validation.invalidField',
  invalid_json_ld: 'validation.invalidField',
  css_function_forbidden: 'validation.invalidField',
  unknown_global_token: 'validation.invalidField',
  unknown_block_type: 'validation.invalidPage',
  unsupported_schema_version: 'validation.invalidPage',
  duplicate_block_id: 'validation.duplicateBlock',
  invalid_richtext: 'validation.invalidRichtext',
  invalid_page: 'validation.invalidPage',
};

/** User-facing, localized text for a validation issue code. */
export function validationMessage(code: string): string {
  return t(MESSAGE_KEYS[code as ValidationCode] ?? 'validation.invalidField');
}
