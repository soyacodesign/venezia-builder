import { z } from 'zod';
import { createBlockSchemaLookup, getBlockSchema } from '../blocks/registry.js';
import {
  extractCustomCssColorTokens,
  parseCustomCss,
  serializeCustomCss,
} from '../security/customCss.js';
import {
  CONTAINER_ALIGN_CONTENT,
  CONTAINER_ALIGN_ITEMS,
  CONTAINER_CONTENT_WIDTHS,
  CONTAINER_DIRECTIONS,
  CONTAINER_JUSTIFY_CONTENT,
  CONTAINER_WRAPS,
} from '../blocks/container/layout.js';
import type { BlockSchema, PropertySchema } from '../types/schema.js';
import { CURRENT_SCHEMA_VERSION, type ValidatedPage, type SavedPage } from '../types/page.js';
import type {
  GlobalSettings,
  Block,
  StyleProps,
  AdvancedProps,
  CssLength,
  TypographyValue,
  Responsive,
  TextAlign,
  TokenOrValue,
  SeoResult,
  JsonLdNode,
  FaqQuestionJsonLd,
  LocalBusinessJsonLd,
  OpeningHoursSpecification,
} from '../types/index.js';

export type ValidationCode =
  | 'invalid_page'
  | 'invalid_scheme'
  | 'invalid_identifier'
  | 'invalid_font_family'
  | 'invalid_json_ld'
  | 'css_function_forbidden'
  | 'unknown_block_type'
  | 'unknown_global_token'
  | 'out_of_range'
  | 'invalid_length'
  | 'invalid_color'
  | 'invalid_custom_class'
  | 'invalid_custom_css'
  | 'invalid_image'
  | 'invalid_custom_property'
  | 'unknown_property'
  | 'invalid_richtext'
  | 'duplicate_block_id'
  | 'invalid_heading_level'
  | 'invalid_embed'
  | 'invalid_coordinates'
  | 'unsupported_schema_version';

const VALIDATION_CODES: readonly string[] = [
  'invalid_page',
  'invalid_scheme',
  'invalid_identifier',
  'invalid_font_family',
  'invalid_json_ld',
  'css_function_forbidden',
  'unknown_block_type',
  'unknown_global_token',
  'out_of_range',
  'invalid_length',
  'invalid_color',
  'invalid_custom_class',
  'invalid_custom_css',
  'invalid_image',
  'invalid_custom_property',
  'unknown_property',
  'invalid_richtext',
  'duplicate_block_id',
  'invalid_heading_level',
  'invalid_embed',
  'invalid_coordinates',
  'unsupported_schema_version',
];

export interface ValidationIssue {
  code: ValidationCode;
  path: string;
  message: string;
}

export interface ValidatePageOptions {
  /**
   * Extra block schemas for this validation call only (built-ins + extras).
   * When omitted, built-ins plus globally registered pack schemas are used.
   */
  blocks?: readonly BlockSchema[];
}

export class PageValidationError extends Error {
  readonly issues: ValidationIssue[];

  constructor(issues: ValidationIssue[]) {
    super(`Page validation failed with ${issues.length} issue(s)`);
    this.name = 'PageValidationError';
    this.issues = issues;
  }
}

import {
  isCssIdentifier,
  isCssLength,
  isCssLengthOrAuto,
  isCssUnitlessOrLength,
  isSafeColorValue,
  isSafeFontFamily,
  isSafePlainText,
  isSafeHttpsUrl,
  looksLikeUrl,
  isSafeUrl,
  TIME_OF_DAY_REGEX,
} from '../security/cssValues.js';
import { MAX_BLOCK_DEPTH, MAX_CHILDREN_PER_CONTAINER, MAX_TOTAL_BLOCKS } from '../limits.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidationCode(value: unknown): value is ValidationCode {
  return typeof value === 'string' && VALIDATION_CODES.includes(value);
}

const CssIdentifierSchema = z
  .string()
  .max(64)
  .refine(isCssIdentifier, {
    params: { code: 'invalid_identifier' },
  });

const CssLengthSchema = z
  .string()
  .max(32)
  .refine(isCssLength, {
    params: { code: 'invalid_length' },
  });

const NonNegativeCssLengthSchema = CssLengthSchema.refine((value) => !value.startsWith('-'), {
  params: { code: 'invalid_length' },
});

const CssLengthOrAutoSchema = z
  .string()
  .max(32)
  .refine(isCssLengthOrAuto, {
    params: { code: 'invalid_length' },
  });

const CssUnitlessOrLengthSchema = z
  .string()
  .max(32)
  .refine(isCssUnitlessOrLength, {
    params: { code: 'invalid_length' },
  });

const SafeColorSchema = z
  .string()
  .max(64)
  .refine(isSafeColorValue, {
    params: { code: 'invalid_color' },
  });

const SafeFontFamilySchema = z
  .string()
  .max(160)
  .refine(isSafeFontFamily, {
    params: { code: 'invalid_font_family' },
  });

const PlainTextSchema = z
  .string()
  .max(2000)
  .refine(isSafePlainText, {
    params: { code: 'invalid_custom_property' },
  });

function isSafeMultilineText(value: string): boolean {
  return isSafePlainText(value.replace(/[\r\n\t]/g, ' '));
}

const ContentTextSchema = z
  .string()
  .max(2000)
  .refine(isSafeMultilineText, {
    params: { code: 'invalid_custom_property' },
  });

const FontWeightSchema = z.union([
  z.literal(100),
  z.literal(200),
  z.literal(300),
  z.literal(400),
  z.literal(500),
  z.literal(600),
  z.literal(700),
  z.literal(800),
  z.literal(900),
]);

const BorderStyleSchema = z.enum(['solid', 'dashed', 'dotted', 'double', 'none']);
const ShadowSchema = z.enum(['none', 'sm', 'md', 'lg', 'custom']);
const TextTransformSchema = z.enum(['none', 'uppercase', 'capitalize']);
const TextAlignSchema = z.enum(['left', 'center', 'right']);

function createTokenOrValueSchema<T extends z.ZodTypeAny>(valueSchema: T) {
  return z.union([
    z.object({ source: z.literal('global'), tokenId: CssIdentifierSchema }),
    z.object({ source: z.literal('custom'), value: valueSchema }),
  ]);
}

const ResponsiveLengthSchema = z.object({
  desktop: CssLengthSchema,
  tablet: CssLengthSchema.optional(),
  mobile: CssLengthSchema.optional(),
});

const ResponsiveAlignSchema = z.object({
  desktop: TextAlignSchema,
  tablet: TextAlignSchema.optional(),
  mobile: TextAlignSchema.optional(),
});

const TypographyValueSchema = z.object({
  font: createTokenOrValueSchema(SafeFontFamilySchema),
  size: ResponsiveLengthSchema,
  weight: FontWeightSchema,
  lineHeight: CssUnitlessOrLengthSchema,
  letterSpacing: CssLengthSchema,
  transform: TextTransformSchema.optional(),
  align: ResponsiveAlignSchema.optional(),
});

const SpacingValueSchema = z.object({
  top: CssLengthSchema,
  right: CssLengthSchema,
  bottom: CssLengthSchema,
  left: CssLengthSchema,
});

const MarginValueSchema = z.object({
  top: CssLengthOrAutoSchema,
  right: CssLengthOrAutoSchema,
  bottom: CssLengthOrAutoSchema,
  left: CssLengthOrAutoSchema,
});

const GradientSchema = z.object({
  from: createTokenOrValueSchema(SafeColorSchema),
  to: createTokenOrValueSchema(SafeColorSchema),
  angle: z.number().refine((val) => val >= 0 && val <= 360, {
    params: { code: 'out_of_range' },
  }),
});

const GlobalBackgroundSchema = z.object({
  color: createTokenOrValueSchema(SafeColorSchema).optional(),
  gradient: GradientSchema.optional(),
});

const HoverStylePropsSchema = z.object({
  color: createTokenOrValueSchema(SafeColorSchema).optional(),
  backgroundColor: createTokenOrValueSchema(SafeColorSchema).optional(),
  gradient: GradientSchema.optional(),
  borderRadius: CssLengthSchema.optional(),
  border: z
    .object({
      width: CssLengthSchema,
      style: BorderStyleSchema,
      color: createTokenOrValueSchema(SafeColorSchema),
    })
    .optional(),
  shadow: ShadowSchema.optional(),
  opacity: z
    .number()
    .refine((val) => val >= 0 && val <= 1, {
      params: { code: 'out_of_range' },
    })
    .optional(),
});

const TransitionEasingSchema = z.enum(['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out']);

const TransitionSchema = z.object({
  duration: z.number().refine((value) => Number.isFinite(value) && value >= 0 && value <= 5000, {
    params: { code: 'out_of_range' },
  }),
  easing: TransitionEasingSchema,
  delay: z
    .number()
    .refine((value) => Number.isFinite(value) && value >= 0 && value <= 5000, {
      params: { code: 'out_of_range' },
    })
    .optional(),
});

const StylePropsSchema = z.object({
  color: createTokenOrValueSchema(SafeColorSchema).optional(),
  backgroundColor: createTokenOrValueSchema(SafeColorSchema).optional(),
  gradient: GradientSchema.optional(),
  typography: TypographyValueSchema.optional(),
  padding: SpacingValueSchema.optional(),
  margin: MarginValueSchema.optional(),
  borderRadius: CssLengthSchema.optional(),
  border: z
    .object({
      width: CssLengthSchema,
      style: BorderStyleSchema,
      color: createTokenOrValueSchema(SafeColorSchema),
    })
    .optional(),
  shadow: ShadowSchema.optional(),
  opacity: z
    .number()
    .refine((val) => val >= 0 && val <= 1, {
      params: { code: 'out_of_range' },
    })
    .optional(),
  transition: TransitionSchema.optional(),
  hover: HoverStylePropsSchema.optional(),
});

const AdvancedPropsSchema = z.object({
  customClass: z
    .string()
    .max(200)
    .refine(
      (val) => {
        const tokens = val
          .trim()
          .split(/\s+/)
          .filter((t) => t.length > 0);
        return (
          tokens.length <= 20 &&
          tokens.every((token) => isCssIdentifier(token) && !token.startsWith('sb-'))
        );
      },
      {
        params: { code: 'invalid_custom_class' },
      },
    )
    .optional(),
  visibility: z
    .object({
      hideOnTablet: z.boolean().optional(),
      hideOnMobile: z.boolean().optional(),
    })
    .optional(),
  animation: z.enum(['none', 'fade-up', 'fade-in']).optional(),
  anchorId: CssIdentifierSchema.optional(),
});

const ImageValueSchema = z.object({
  src: z.string().refine(isSafeHttpsUrl, { params: { code: 'invalid_image' } }),
  alt: z
    .string()
    .min(1)
    .max(500)
    .refine(isSafePlainText, { params: { code: 'invalid_image' } }),
  width: z.number().positive().max(20000),
  height: z.number().positive().max(20000),
});

const GlobalColorItemSchema = z.object({
  id: CssIdentifierSchema,
  name: PlainTextSchema,
  value: SafeColorSchema,
});

const GlobalFontItemSchema = z.object({
  id: CssIdentifierSchema,
  name: PlainTextSchema,
  family: SafeFontFamilySchema,
  fallback: SafeFontFamilySchema,
  weights: z.array(FontWeightSchema).max(9),
});

type ParsedBlock = {
  id: string;
  type: string;
  content: Record<string, unknown>;
  styles?: StyleProps | undefined;
  responsive?:
    | {
        tablet?: StyleProps | undefined;
        mobile?: StyleProps | undefined;
      }
    | undefined;
  advanced?: AdvancedProps | undefined;
  customCss?: string | undefined;
  children?: ParsedBlock[] | undefined;
};

const BlockSchemaZod = z.lazy(() =>
  z.object({
    id: CssIdentifierSchema,
    type: z.string().max(64),
    content: z.record(z.string(), z.unknown()).refine((value) => Object.keys(value).length <= 200, {
      params: { code: 'out_of_range' },
    }),
    styles: StylePropsSchema.optional(),
    responsive: z
      .object({
        tablet: StylePropsSchema.optional(),
        mobile: StylePropsSchema.optional(),
      })
      .optional(),
    advanced: AdvancedPropsSchema.optional(),
    customCss: z.string().optional(),
    children: z.array(BlockSchemaZod).max(MAX_CHILDREN_PER_CONTAINER).optional(),
  }),
) as unknown as z.ZodType<ParsedBlock>;

function contentIssueCode(issue: { code: string; params?: unknown }): ValidationCode {
  if (issue.code === 'unrecognized_keys') return 'unknown_property';
  if (issue.code === 'too_big' || issue.code === 'too_small') return 'invalid_length';

  const params = isRecord(issue.params) ? issue.params : {};
  const code = params['code'];
  if (typeof code === 'string' && isValidationCode(code)) return code;

  return 'invalid_page';
}

function buildPropertySchema(property: PropertySchema): z.ZodTypeAny {
  switch (property.type) {
    case 'text':
    case 'textarea':
      return z.union([ContentTextSchema, z.array(ContentTextSchema).max(50)]).optional();
    case 'url':
      return z
        .string()
        .refine(isSafeUrl, { params: { code: 'invalid_scheme' } })
        .optional();
    case 'number': {
      const schema =
        property.name === 'headingLevel'
          ? z.number().int().min(1).max(6)
          : z.number().int().min(0).max(20000);
      return schema.optional();
    }
    case 'boolean':
      return z.boolean().optional();
    case 'select':
      return z
        .string()
        .max(200)
        .refine((value) => (property.options ?? []).includes(value), {
          params: { code: 'out_of_range' },
        })
        .optional();
    case 'length':
      return CssLengthSchema.optional();
    case 'icon':
      return z
        .string()
        .max(64)
        .refine(isCssIdentifier, { params: { code: 'invalid_identifier' } })
        .optional();
    case 'image':
      return z.union([ImageValueSchema, z.null()]).optional();
    case 'richtext':
      return z.unknown().optional();
    case 'container-responsive': {
      const override = z
        .object({
          direction: z.enum(CONTAINER_DIRECTIONS).optional(),
          contentWidth: z.enum(CONTAINER_CONTENT_WIDTHS).optional(),
          width: CssLengthSchema.optional(),
          minHeight: CssLengthSchema.optional(),
          justifyContent: z.enum(CONTAINER_JUSTIFY_CONTENT).optional(),
          alignItems: z.enum(CONTAINER_ALIGN_ITEMS).optional(),
          alignContent: z.enum(CONTAINER_ALIGN_CONTENT).optional(),
          gapRow: CssLengthSchema.optional(),
          gapColumn: CssLengthSchema.optional(),
          wrap: z.enum(CONTAINER_WRAPS).optional(),
        })
        .strict();
      return z
        .object({
          tablet: override.optional(),
          mobile: override.optional(),
        })
        .strict()
        .optional();
    }
    case 'repeater': {
      const itemShape: Record<string, z.ZodTypeAny> = {
        id: CssIdentifierSchema.optional(),
      };
      for (const field of property.itemFields ?? []) {
        itemShape[field.name] = buildPropertySchema(field);
      }
      return z.array(z.object(itemShape).strict()).max(50).optional();
    }
    default:
      return z.unknown().optional();
  }
}

function isValidCoordinate(value: unknown, min: number, max: number): boolean {
  if (typeof value !== 'string' || !/^-?\d{1,3}(?:\.\d{1,6})?$/.test(value.trim())) {
    return false;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= min && parsed <= max;
}

function buildContentSchema(
  type: string,
  schema: BlockSchema | undefined,
  cache: Map<string, z.ZodTypeAny>,
): z.ZodTypeAny {
  const cached = cache.get(type);
  if (cached) return cached;
  if (!schema) return z.record(z.string(), z.unknown());

  const shape: Record<string, z.ZodTypeAny> = {};
  for (const property of schema.properties) {
    shape[property.name] = buildPropertySchema(property);
  }
  const built = z.object(shape).strict();
  cache.set(type, built);
  return built;
}

const GlobalButtonStylesSchema = z
  .object({
    color: createTokenOrValueSchema(SafeColorSchema).optional(),
    backgroundColor: createTokenOrValueSchema(SafeColorSchema).optional(),
    borderRadius: NonNegativeCssLengthSchema.optional(),
    paddingY: NonNegativeCssLengthSchema.optional(),
    paddingX: NonNegativeCssLengthSchema.optional(),
  })
  .strict();

const GlobalSettingsSchema = z.object({
  colors: z.array(GlobalColorItemSchema).max(32),
  fonts: z.array(GlobalFontItemSchema).max(16),
  typographyPresets: z.object({
    heading: TypographyValueSchema,
    body: TypographyValueSchema,
    accent: TypographyValueSchema,
    h1: TypographyValueSchema.optional(),
    h2: TypographyValueSchema.optional(),
    h3: TypographyValueSchema.optional(),
    h4: TypographyValueSchema.optional(),
    h5: TypographyValueSchema.optional(),
    h6: TypographyValueSchema.optional(),
    button: TypographyValueSchema.optional(),
  }),
  layout: z.object({
    containerWidth: z.number().positive(),
    sectionGap: CssLengthSchema,
    breakpoints: z
      .object({
        tablet: z.number().positive(),
        mobile: z.number().positive(),
      })
      .refine((value) => value.tablet > value.mobile, {
        params: { code: 'out_of_range' },
      }),
  }),
  borderRadius: CssLengthSchema,
  background: GlobalBackgroundSchema.optional(),
  buttons: GlobalButtonStylesSchema.optional(),
});

const JsonLdTextSchema = z
  .string()
  .min(1)
  .max(2000)
  .refine(isSafeMultilineText, { params: { code: 'invalid_json_ld' } });

const DayOfWeekSchema = z.enum([
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]);

const TimeOfDaySchema = z.string().refine((value) => TIME_OF_DAY_REGEX.test(value), {
  params: { code: 'invalid_json_ld' },
});

const OpeningHoursSchema = z.object({
  dayOfWeek: z.array(DayOfWeekSchema).min(1).max(7),
  opens: TimeOfDaySchema,
  closes: TimeOfDaySchema,
});

const FaqQuestionSchema = z.object({
  '@type': z.literal('Question'),
  name: JsonLdTextSchema,
  acceptedAnswer: z.object({
    '@type': z.literal('Answer'),
    text: JsonLdTextSchema,
  }),
});

const JsonLdContextSchema = z.literal('https://schema.org');

const FaqPageSchema = z.object({
  '@context': JsonLdContextSchema.optional(),
  '@type': z.literal('FAQPage'),
  mainEntity: z.array(FaqQuestionSchema).max(100),
});

const LocalBusinessSchema = z.object({
  '@context': JsonLdContextSchema.optional(),
  '@type': z.enum(['ExerciseGym', 'HealthClub']),
  name: JsonLdTextSchema,
  address: JsonLdTextSchema.optional(),
  telephone: JsonLdTextSchema.optional(),
  openingHoursSpecification: z.array(OpeningHoursSchema).max(14).optional(),
});

const JsonLdNodeSchema = z.union([FaqPageSchema, LocalBusinessSchema]);

const SeoSchema = z.object({
  title: PlainTextSchema,
  description: PlainTextSchema,
  og: z.object({
    title: PlainTextSchema,
    description: PlainTextSchema,
    image: z
      .string()
      .refine(isSafeHttpsUrl, { params: { code: 'invalid_image' } })
      .optional(),
  }),
  jsonLd: z.array(JsonLdNodeSchema).max(50),
  canonical: z
    .string()
    .refine(isSafeHttpsUrl, { params: { code: 'invalid_scheme' } })
    .optional(),
  language: z
    .string()
    .refine((value) => /^[a-z]{2}(?:-[A-Z]{2})?$/.test(value), {
      params: { code: 'invalid_custom_property' },
    })
    .optional(),
});

const PageSchema = z.object({
  schemaVersion: z.any().refine((val) => val === CURRENT_SCHEMA_VERSION, {
    params: { code: 'unsupported_schema_version' },
  }),
  globalSettings: GlobalSettingsSchema,
  blocks: z.array(BlockSchemaZod).max(100),
  seo: SeoSchema,
});

type ParsedPage = z.infer<typeof PageSchema>;
type ParsedTypography = z.infer<typeof TypographyValueSchema>;
type ParsedStyleProps = z.infer<typeof StylePropsSchema>;
type ParsedAdvancedProps = z.infer<typeof AdvancedPropsSchema>;
type ParsedJsonLdNode = z.infer<typeof JsonLdNodeSchema>;

function buildTypography(parsed: ParsedTypography): TypographyValue {
  const size: Responsive<CssLength> = { desktop: parsed.size.desktop };
  if (parsed.size.tablet !== undefined) size.tablet = parsed.size.tablet;
  if (parsed.size.mobile !== undefined) size.mobile = parsed.size.mobile;

  const typography: TypographyValue = {
    font: parsed.font,
    size,
    weight: parsed.weight,
    lineHeight: parsed.lineHeight,
    letterSpacing: parsed.letterSpacing,
  };

  if (parsed.transform !== undefined) typography.transform = parsed.transform;

  if (parsed.align !== undefined) {
    const align: Responsive<TextAlign> = { desktop: parsed.align.desktop };
    if (parsed.align.tablet !== undefined) align.tablet = parsed.align.tablet;
    if (parsed.align.mobile !== undefined) align.mobile = parsed.align.mobile;
    typography.align = align;
  }

  return typography;
}

function buildOpeningHours(parsed: z.infer<typeof OpeningHoursSchema>): OpeningHoursSpecification {
  return {
    dayOfWeek: [...parsed.dayOfWeek],
    opens: parsed.opens,
    closes: parsed.closes,
  };
}

function buildJsonLdNode(parsed: ParsedJsonLdNode): JsonLdNode {
  if ('mainEntity' in parsed) {
    const questions: FaqQuestionJsonLd[] = parsed.mainEntity.map((question) => ({
      '@type': 'Question',
      name: question.name,
      acceptedAnswer: {
        '@type': 'Answer',
        text: question.acceptedAnswer.text,
      },
    }));
    return {
      ...(parsed['@context'] ? { '@context': parsed['@context'] } : {}),
      '@type': 'FAQPage',
      mainEntity: questions,
    };
  }

  const business: LocalBusinessJsonLd = {
    ...(parsed['@context'] ? { '@context': parsed['@context'] } : {}),
    '@type': parsed['@type'],
    name: parsed.name,
  };
  if (parsed.address !== undefined) business.address = parsed.address;
  if (parsed.telephone !== undefined) business.telephone = parsed.telephone;
  if (parsed.openingHoursSpecification !== undefined) {
    business.openingHoursSpecification = parsed.openingHoursSpecification.map(buildOpeningHours);
  }
  return business;
}

function buildStyleProps(parsed: ParsedStyleProps): StyleProps {
  const styles: StyleProps = {};

  if (parsed.color !== undefined) styles.color = parsed.color;
  if (parsed.backgroundColor !== undefined) styles.backgroundColor = parsed.backgroundColor;

  if (parsed.gradient !== undefined) {
    styles.gradient = {
      from: parsed.gradient.from,
      to: parsed.gradient.to,
      angle: parsed.gradient.angle,
    };
  }

  if (parsed.typography !== undefined) styles.typography = buildTypography(parsed.typography);

  if (parsed.padding !== undefined) {
    styles.padding = {
      top: parsed.padding.top,
      right: parsed.padding.right,
      bottom: parsed.padding.bottom,
      left: parsed.padding.left,
    };
  }

  if (parsed.margin !== undefined) {
    styles.margin = {
      top: parsed.margin.top,
      right: parsed.margin.right,
      bottom: parsed.margin.bottom,
      left: parsed.margin.left,
    };
  }

  if (parsed.borderRadius !== undefined) styles.borderRadius = parsed.borderRadius;

  if (parsed.border !== undefined) {
    styles.border = {
      width: parsed.border.width,
      style: parsed.border.style,
      color: parsed.border.color,
    };
  }

  if (parsed.shadow !== undefined) styles.shadow = parsed.shadow;
  if (parsed.opacity !== undefined) styles.opacity = parsed.opacity;
  if (parsed.transition !== undefined) {
    styles.transition = {
      duration: parsed.transition.duration,
      easing: parsed.transition.easing,
    };
    if (parsed.transition.delay !== undefined) {
      styles.transition.delay = parsed.transition.delay;
    }
  }
  if (parsed.hover !== undefined) {
    const hover: NonNullable<StyleProps['hover']> = {};
    if (parsed.hover.color !== undefined) hover.color = parsed.hover.color;
    if (parsed.hover.backgroundColor !== undefined) {
      hover.backgroundColor = parsed.hover.backgroundColor;
    }
    if (parsed.hover.gradient !== undefined) {
      hover.gradient = {
        from: parsed.hover.gradient.from,
        to: parsed.hover.gradient.to,
        angle: parsed.hover.gradient.angle,
      };
    }
    if (parsed.hover.borderRadius !== undefined) hover.borderRadius = parsed.hover.borderRadius;
    if (parsed.hover.border !== undefined) {
      hover.border = {
        width: parsed.hover.border.width,
        style: parsed.hover.border.style,
        color: parsed.hover.border.color,
      };
    }
    if (parsed.hover.shadow !== undefined) hover.shadow = parsed.hover.shadow;
    if (parsed.hover.opacity !== undefined) hover.opacity = parsed.hover.opacity;
    styles.hover = hover;
  }

  return styles;
}

function buildAdvancedProps(parsed: ParsedAdvancedProps): AdvancedProps {
  const advanced: AdvancedProps = {};

  if (parsed.customClass !== undefined) advanced.customClass = parsed.customClass;
  if (parsed.animation !== undefined) advanced.animation = parsed.animation;
  if (parsed.anchorId !== undefined) advanced.anchorId = parsed.anchorId;

  if (parsed.visibility !== undefined) {
    const visibility: NonNullable<AdvancedProps['visibility']> = {};
    if (parsed.visibility.hideOnTablet !== undefined)
      visibility.hideOnTablet = parsed.visibility.hideOnTablet;
    if (parsed.visibility.hideOnMobile !== undefined)
      visibility.hideOnMobile = parsed.visibility.hideOnMobile;
    advanced.visibility = visibility;
  }

  return advanced;
}

function scanContentValue(value: unknown, path: string, issues: ValidationIssue[]): void {
  if (typeof value === 'string') {
    if (looksLikeUrl(value) && !isSafeUrl(value)) {
      issues.push({
        code: 'invalid_scheme',
        path,
        message: 'Content string looks like a URL and is not allowed by the scheme allowlist',
      });
    }
    return;
  }

  if (value === null || typeof value === 'number' || typeof value === 'boolean') return;

  if (Array.isArray(value)) {
    value.forEach((item, index) => scanContentValue(item, `${path}[${index}]`, issues));
    return;
  }

  if (!isRecord(value)) return;

  if ('src' in value) {
    const image = ImageValueSchema.safeParse(value);
    if (!image.success) {
      issues.push({
        code: 'invalid_image',
        path,
        message:
          'Object with "src" must be a complete ImageValue with https src, non-empty alt and positive dimensions',
      });
    }
    return;
  }

  // Detección de nodo RichText por su discriminante "type"
  if ('type' in value && typeof value['type'] === 'string') {
    const nodeType = value['type'];
    const allowedRichTextTypes = new Set(['paragraph', 'heading', 'list', 'list-item', 'link']);
    if (allowedRichTextTypes.has(nodeType)) {
      validateRichTextNode(value, path, 0, issues);
      return;
    }
  }

  for (const [key, nested] of Object.entries(value)) {
    scanContentValue(nested, `${path}.${key}`, issues);
  }
}

function validateRichTextNode(
  node: Record<string, unknown>,
  path: string,
  depth: number,
  issues: ValidationIssue[],
): void {
  // Profundidad máxima <= 2 (bloque -> link -> span o list -> item -> link/span)
  if (depth > 2) {
    issues.push({
      code: 'invalid_richtext',
      path,
      message: 'Rich text node exceeds maximum allowed nesting depth',
    });
    return;
  }

  const nodeType = node['type'];

  if (nodeType === 'paragraph') {
    if (!Array.isArray(node['children'])) {
      issues.push({
        code: 'invalid_richtext',
        path: `${path}.children`,
        message: 'Paragraph must have children array',
      });
      return;
    }
    node['children'].forEach((child, idx) => {
      validateRichTextInline(child, `${path}.children[${idx}]`, depth + 1, issues);
    });
    return;
  }

  if (nodeType === 'heading') {
    const level = node['level'];
    if (typeof level !== 'number' || level < 2 || level > 6) {
      issues.push({
        code: 'invalid_richtext',
        path: `${path}.level`,
        message: 'Heading level must be between 2 and 6',
      });
    }
    if (!Array.isArray(node['children'])) {
      issues.push({
        code: 'invalid_richtext',
        path: `${path}.children`,
        message: 'Heading must have children array',
      });
      return;
    }
    node['children'].forEach((child, idx) => {
      validateRichTextInline(child, `${path}.children[${idx}]`, depth + 1, issues);
    });
    return;
  }

  if (nodeType === 'list') {
    if (node['ordered'] !== undefined && typeof node['ordered'] !== 'boolean') {
      issues.push({
        code: 'invalid_richtext',
        path: `${path}.ordered`,
        message: 'Ordered must be boolean',
      });
    }
    if (!Array.isArray(node['items'])) {
      issues.push({
        code: 'invalid_richtext',
        path: `${path}.items`,
        message: 'List must have items array',
      });
      return;
    }
    node['items'].forEach((item, idx) => {
      if (!isRecord(item) || item['type'] !== 'list-item') {
        issues.push({
          code: 'invalid_richtext',
          path: `${path}.items[${idx}]`,
          message: 'List item must have type "list-item"',
        });
      } else {
        validateRichTextNode(item, `${path}.items[${idx}]`, depth + 1, issues);
      }
    });
    return;
  }

  if (nodeType === 'list-item') {
    if (!Array.isArray(node['children'])) {
      issues.push({
        code: 'invalid_richtext',
        path: `${path}.children`,
        message: 'List item must have children array',
      });
      return;
    }
    node['children'].forEach((child, idx) => {
      validateRichTextInline(child, `${path}.children[${idx}]`, depth + 1, issues);
    });
    return;
  }

  if (nodeType === 'link') {
    validateRichTextInline(node, path, depth, issues);
    return;
  }

  issues.push({
    code: 'invalid_richtext',
    path: `${path}.type`,
    message: `Unknown rich text node type: ${String(nodeType)}`,
  });
}

function validateRichTextInline(
  node: unknown,
  path: string,
  depth: number,
  issues: ValidationIssue[],
): void {
  if (!isRecord(node)) {
    issues.push({ code: 'invalid_richtext', path, message: 'Inline node must be an object' });
    return;
  }

  if (node['type'] === 'link') {
    const href = node['href'];
    if (typeof href !== 'string' || !isSafeUrl(href)) {
      issues.push({
        code: 'invalid_richtext',
        path: `${path}.href`,
        message: 'Link href must be an allowed safe URL',
      });
    }
    if (!Array.isArray(node['children'])) {
      issues.push({
        code: 'invalid_richtext',
        path: `${path}.children`,
        message: 'Link must have children array',
      });
      return;
    }
    node['children'].forEach((span, idx) => {
      validateRichTextInline(span, `${path}.children[${idx}]`, depth + 1, issues);
    });
    return;
  }

  // Span de texto
  if (typeof node['text'] !== 'string') {
    issues.push({
      code: 'invalid_richtext',
      path: `${path}.text`,
      message: 'Span must contain string text',
    });
    return;
  }

  const textVal = node['text'];
  if (!isSafePlainText(textVal)) {
    issues.push({
      code: 'invalid_richtext',
      path: `${path}.text`,
      message: 'Span text must not contain HTML markup or control characters',
    });
  }

  if (node['bold'] !== undefined && typeof node['bold'] !== 'boolean') {
    issues.push({
      code: 'invalid_richtext',
      path: `${path}.bold`,
      message: 'bold property must be boolean',
    });
  }
  if (node['italic'] !== undefined && typeof node['italic'] !== 'boolean') {
    issues.push({
      code: 'invalid_richtext',
      path: `${path}.italic`,
      message: 'italic property must be boolean',
    });
  }
}

function verifyTokenReferentialIntegrity(
  token: TokenOrValue<string>,
  type: 'color' | 'font',
  path: string,
  settings: GlobalSettings,
  issues: ValidationIssue[],
): void {
  if (token.source !== 'global') return;

  const exists =
    type === 'color'
      ? settings.colors.some((color) => color.id === token.tokenId)
      : settings.fonts.some((font) => font.id === token.tokenId);

  if (!exists) {
    issues.push({
      code: 'unknown_global_token',
      path,
      message: `Global ${type} token not found in settings`,
    });
  }
}

function checkStyleTokens(
  styles: StyleProps,
  basePath: string,
  settings: GlobalSettings,
  issues: ValidationIssue[],
): void {
  if (styles.color !== undefined) {
    verifyTokenReferentialIntegrity(styles.color, 'color', `${basePath}.color`, settings, issues);
  }
  if (styles.backgroundColor !== undefined) {
    verifyTokenReferentialIntegrity(
      styles.backgroundColor,
      'color',
      `${basePath}.backgroundColor`,
      settings,
      issues,
    );
  }
  if (styles.gradient !== undefined) {
    verifyTokenReferentialIntegrity(
      styles.gradient.from,
      'color',
      `${basePath}.gradient.from`,
      settings,
      issues,
    );
    verifyTokenReferentialIntegrity(
      styles.gradient.to,
      'color',
      `${basePath}.gradient.to`,
      settings,
      issues,
    );
  }
  if (styles.typography !== undefined) {
    verifyTokenReferentialIntegrity(
      styles.typography.font,
      'font',
      `${basePath}.typography.font`,
      settings,
      issues,
    );
  }
  if (styles.border !== undefined) {
    verifyTokenReferentialIntegrity(
      styles.border.color,
      'color',
      `${basePath}.border.color`,
      settings,
      issues,
    );
  }
  if (styles.hover !== undefined) {
    if (styles.hover.color !== undefined) {
      verifyTokenReferentialIntegrity(
        styles.hover.color,
        'color',
        `${basePath}.hover.color`,
        settings,
        issues,
      );
    }
    if (styles.hover.backgroundColor !== undefined) {
      verifyTokenReferentialIntegrity(
        styles.hover.backgroundColor,
        'color',
        `${basePath}.hover.backgroundColor`,
        settings,
        issues,
      );
    }
    if (styles.hover.gradient !== undefined) {
      verifyTokenReferentialIntegrity(
        styles.hover.gradient.from,
        'color',
        `${basePath}.hover.gradient.from`,
        settings,
        issues,
      );
      verifyTokenReferentialIntegrity(
        styles.hover.gradient.to,
        'color',
        `${basePath}.hover.gradient.to`,
        settings,
        issues,
      );
    }
    if (styles.hover.border !== undefined) {
      verifyTokenReferentialIntegrity(
        styles.hover.border.color,
        'color',
        `${basePath}.hover.border.color`,
        settings,
        issues,
      );
    }
  }
}

function readNestedIssues(issue: unknown): unknown[] {
  if (!isRecord(issue)) return [];
  const groups = issue['errors'];
  if (!Array.isArray(groups)) return [];
  return groups.flatMap((group) => (Array.isArray(group) ? group : []));
}

function collectIssues(error: z.ZodError): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const seen = new Set<string>();

  const visit = (issue: unknown, inheritedPath: string): void => {
    const record = isRecord(issue) ? issue : {};
    const rawPath = record['path'];
    const ownPath = Array.isArray(rawPath) ? rawPath.join('.') : '';
    const path = ownPath.length > 0 ? ownPath : inheritedPath;

    const nested = readNestedIssues(issue);
    if (nested.length > 0) {
      for (const child of nested) visit(child, path);
      return;
    }

    const params = record['params'];
    const rawCode = isRecord(params) ? params['code'] : undefined;
    const code: ValidationCode = isValidationCode(rawCode) ? rawCode : 'unknown_property';
    const key = `${code}|${path}`;
    if (seen.has(key)) return;
    seen.add(key);
    issues.push({ code, path, message: 'Validation failed for field' });
  };

  for (const issue of error.issues) visit(issue, '');
  return issues;
}

function buildSettings(parsed: ParsedPage['globalSettings']): GlobalSettings {
  const settings: GlobalSettings = {
    colors: parsed.colors.map((color) => ({
      id: color.id,
      name: color.name,
      value: color.value,
    })),
    fonts: parsed.fonts.map((font) => ({
      id: font.id,
      name: font.name,
      family: font.family,
      fallback: font.fallback,
      weights: [...font.weights],
    })),
    typographyPresets: {
      heading: buildTypography(parsed.typographyPresets.heading),
      body: buildTypography(parsed.typographyPresets.body),
      accent: buildTypography(parsed.typographyPresets.accent),
      ...(parsed.typographyPresets.h1 ? { h1: buildTypography(parsed.typographyPresets.h1) } : {}),
      ...(parsed.typographyPresets.h2 ? { h2: buildTypography(parsed.typographyPresets.h2) } : {}),
      ...(parsed.typographyPresets.h3 ? { h3: buildTypography(parsed.typographyPresets.h3) } : {}),
      ...(parsed.typographyPresets.h4 ? { h4: buildTypography(parsed.typographyPresets.h4) } : {}),
      ...(parsed.typographyPresets.h5 ? { h5: buildTypography(parsed.typographyPresets.h5) } : {}),
      ...(parsed.typographyPresets.h6 ? { h6: buildTypography(parsed.typographyPresets.h6) } : {}),
      ...(parsed.typographyPresets.button
        ? { button: buildTypography(parsed.typographyPresets.button) }
        : {}),
    },
    layout: {
      containerWidth: parsed.layout.containerWidth,
      sectionGap: parsed.layout.sectionGap,
      breakpoints: {
        tablet: parsed.layout.breakpoints.tablet,
        mobile: parsed.layout.breakpoints.mobile,
      },
    },
    borderRadius: parsed.borderRadius,
  };

  if (parsed.background !== undefined) {
    const background: NonNullable<GlobalSettings['background']> = {};
    if (parsed.background.color !== undefined) background.color = parsed.background.color;
    if (parsed.background.gradient !== undefined) {
      background.gradient = {
        from: parsed.background.gradient.from,
        to: parsed.background.gradient.to,
        angle: parsed.background.gradient.angle,
      };
    }
    settings.background = background;
  }

  if (parsed.buttons !== undefined) {
    const buttons: NonNullable<GlobalSettings['buttons']> = {};
    if (parsed.buttons.color !== undefined) buttons.color = parsed.buttons.color;
    if (parsed.buttons.backgroundColor !== undefined) {
      buttons.backgroundColor = parsed.buttons.backgroundColor;
    }
    if (parsed.buttons.borderRadius !== undefined) {
      buttons.borderRadius = parsed.buttons.borderRadius;
    }
    if (parsed.buttons.paddingY !== undefined) buttons.paddingY = parsed.buttons.paddingY;
    if (parsed.buttons.paddingX !== undefined) buttons.paddingX = parsed.buttons.paddingX;
    settings.buttons = buttons;
  }

  return settings;
}

function buildBlock(parsed: ParsedBlock): Block {
  const block: Block = {
    id: parsed.id,
    type: parsed.type,
    content: { ...parsed.content },
  };
  if (parsed.styles !== undefined) block.styles = buildStyleProps(parsed.styles);
  if (parsed.responsive !== undefined) {
    const responsive: Block['responsive'] = {};
    if (parsed.responsive.tablet !== undefined) {
      responsive.tablet = buildStyleProps(parsed.responsive.tablet);
    }
    if (parsed.responsive.mobile !== undefined) {
      responsive.mobile = buildStyleProps(parsed.responsive.mobile);
    }
    block.responsive = responsive;
  }
  if (parsed.advanced !== undefined) block.advanced = buildAdvancedProps(parsed.advanced);
  if (parsed.customCss !== undefined) {
    const parsedCustomCss = parseCustomCss(parsed.customCss);
    if (parsedCustomCss.ok && parsedCustomCss.declarations.length > 0) {
      block.customCss = serializeCustomCss(parsedCustomCss.declarations);
    }
  }
  if (parsed.children !== undefined && parsed.children.length > 0) {
    block.children = parsed.children.map(buildBlock);
  }
  return block;
}

export function validatePage(input: unknown, options?: ValidatePageOptions): ValidatedPage {
  if (!isRecord(input)) {
    throw new PageValidationError([
      { code: 'invalid_page', path: '', message: 'Page data must be a non-null plain object' },
    ]);
  }

  const parseResult = PageSchema.safeParse(input);
  if (!parseResult.success) {
    throw new PageValidationError(collectIssues(parseResult.error));
  }

  const parsed = parseResult.data;
  const issues: ValidationIssue[] = [];
  const settings = buildSettings(parsed.globalSettings);
  const resolveSchema = options?.blocks ? createBlockSchemaLookup(options.blocks) : getBlockSchema;
  const contentSchemaCache = new Map<string, z.ZodTypeAny>();

  checkStyleTokens(
    { typography: settings.typographyPresets.heading },
    'globalSettings.typographyPresets.heading',
    settings,
    issues,
  );
  checkStyleTokens(
    { typography: settings.typographyPresets.body },
    'globalSettings.typographyPresets.body',
    settings,
    issues,
  );
  checkStyleTokens(
    { typography: settings.typographyPresets.accent },
    'globalSettings.typographyPresets.accent',
    settings,
    issues,
  );

  for (const role of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'button'] as const) {
    const typography = settings.typographyPresets[role];
    if (typography) {
      checkStyleTokens(
        { typography },
        `globalSettings.typographyPresets.${role}`,
        settings,
        issues,
      );
    }
  }

  if (settings.background?.color !== undefined) {
    verifyTokenReferentialIntegrity(
      settings.background.color,
      'color',
      'globalSettings.background.color',
      settings,
      issues,
    );
  }
  if (settings.background?.gradient !== undefined) {
    verifyTokenReferentialIntegrity(
      settings.background.gradient.from,
      'color',
      'globalSettings.background.gradient.from',
      settings,
      issues,
    );
    verifyTokenReferentialIntegrity(
      settings.background.gradient.to,
      'color',
      'globalSettings.background.gradient.to',
      settings,
      issues,
    );
  }
  if (settings.buttons?.color !== undefined) {
    verifyTokenReferentialIntegrity(
      settings.buttons.color,
      'color',
      'globalSettings.buttons.color',
      settings,
      issues,
    );
  }
  if (settings.buttons?.backgroundColor !== undefined) {
    verifyTokenReferentialIntegrity(
      settings.buttons.backgroundColor,
      'color',
      'globalSettings.buttons.backgroundColor',
      settings,
      issues,
    );
  }

  const blocks: Block[] = [];
  const seenBlockIds = new Set<string>();
  const headingSequence: Array<{ level: number; path: string }> = [];
  let totalBlocks = 0;

  const validateBlock = (parsedBlock: ParsedBlock, basePath: string, depth: number): void => {
    totalBlocks += 1;
    if (totalBlocks > MAX_TOTAL_BLOCKS) {
      if (totalBlocks === MAX_TOTAL_BLOCKS + 1) {
        issues.push({
          code: 'out_of_range',
          path: basePath,
          message: `Page cannot contain more than ${MAX_TOTAL_BLOCKS} blocks`,
        });
      }
      return;
    }

    if (depth > MAX_BLOCK_DEPTH) {
      issues.push({
        code: 'out_of_range',
        path: basePath,
        message: `Block nesting cannot exceed ${MAX_BLOCK_DEPTH} levels`,
      });
      return;
    }

    if (seenBlockIds.has(parsedBlock.id)) {
      issues.push({
        code: 'duplicate_block_id',
        path: `${basePath}.id`,
        message: 'Duplicate block id detected',
      });
    } else {
      seenBlockIds.add(parsedBlock.id);
    }

    const blockSchema = resolveSchema(parsedBlock.type);
    if (!blockSchema) {
      issues.push({
        code: 'unknown_block_type',
        path: `${basePath}.type`,
        message: `Unknown block type: ${parsedBlock.type}`,
      });
      return;
    }

    const contentResult = buildContentSchema(
      parsedBlock.type,
      blockSchema,
      contentSchemaCache,
    ).safeParse(parsedBlock.content);
    if (!contentResult.success) {
      for (const issue of contentResult.error.issues) {
        issues.push({
          code: contentIssueCode(issue),
          path: `${basePath}.content.${issue.path.join('.')}`,
          message: 'Invalid block content',
        });
      }
    }

    if (parsedBlock.type === 'video') {
      const source = parsedBlock.content['source'];
      if (source === 'youtube-nocookie' || source === 'vimeo') {
        const videoId = parsedBlock.content['videoId'];
        if (typeof videoId !== 'string' || !/^[A-Za-z0-9_-]{6,64}$/.test(videoId)) {
          issues.push({
            code: 'invalid_embed',
            path: `${basePath}.content.videoId`,
            message: 'Video embed id must match ^[A-Za-z0-9_-]{6,64}$',
          });
        }
      }
    }

    if (parsedBlock.type === 'map' && parsedBlock.content['source'] === 'openstreetmap') {
      if (!isValidCoordinate(parsedBlock.content['latitude'], -90, 90)) {
        issues.push({
          code: 'invalid_coordinates',
          path: `${basePath}.content.latitude`,
          message: 'Latitude must be a decimal between -90 and 90',
        });
      }
      if (!isValidCoordinate(parsedBlock.content['longitude'], -180, 180)) {
        issues.push({
          code: 'invalid_coordinates',
          path: `${basePath}.content.longitude`,
          message: 'Longitude must be a decimal between -180 and 180',
        });
      }
      const zoom = parsedBlock.content['zoom'];
      if (typeof zoom !== 'number' || !Number.isInteger(zoom) || zoom < 1 || zoom > 19) {
        issues.push({
          code: 'invalid_coordinates',
          path: `${basePath}.content.zoom`,
          message: 'Zoom must be an integer between 1 and 19',
        });
      }
    }

    if (parsedBlock.type === 'lead_form') {
      const action = parsedBlock.content['action'];
      if (typeof action === 'string' && !isSafeHttpsUrl(action)) {
        issues.push({
          code: 'invalid_scheme',
          path: `${basePath}.content.action`,
          message: 'lead_form action must be an HTTPS URL',
        });
      }
      const fields = parsedBlock.content['fields'];
      if (Array.isArray(fields)) {
        fields.forEach((field, fieldIndex) => {
          if (!isRecord(field)) return;
          const fieldType = field['type'];
          if (
            typeof fieldType === 'string' &&
            !['text', 'email', 'tel', 'textarea'].includes(fieldType)
          ) {
            issues.push({
              code: 'unknown_property',
              path: `${basePath}.content.fields[${fieldIndex}].type`,
              message: 'Unsupported lead form field type',
            });
          }
        });
      }
    }

    if (parsedBlock.styles !== undefined) {
      checkStyleTokens(buildStyleProps(parsedBlock.styles), `${basePath}.styles`, settings, issues);
    }

    if (parsedBlock.responsive?.tablet !== undefined) {
      checkStyleTokens(
        buildStyleProps(parsedBlock.responsive.tablet),
        `${basePath}.responsive.tablet`,
        settings,
        issues,
      );
    }
    if (parsedBlock.responsive?.mobile !== undefined) {
      checkStyleTokens(
        buildStyleProps(parsedBlock.responsive.mobile),
        `${basePath}.responsive.mobile`,
        settings,
        issues,
      );
    }

    if (parsedBlock.customCss !== undefined) {
      const parsedCustomCss = parseCustomCss(parsedBlock.customCss);
      if (!parsedCustomCss.ok) {
        issues.push({
          code: 'invalid_custom_css',
          path: `${basePath}.customCss`,
          message: parsedCustomCss.message,
        });
      } else {
        for (const tokenId of extractCustomCssColorTokens(parsedCustomCss.declarations)) {
          if (!settings.colors.some((color) => color.id === tokenId)) {
            issues.push({
              code: 'unknown_global_token',
              path: `${basePath}.customCss`,
              message: `Global color token not found in settings: ${tokenId}`,
            });
          }
        }
      }
    }

    if ('headingLevel' in parsedBlock.content && parsedBlock.content.headingLevel !== undefined) {
      const hl = parsedBlock.content.headingLevel;
      if (typeof hl !== 'number' || !Number.isInteger(hl) || hl < 1 || hl > 6) {
        issues.push({
          code: 'invalid_heading_level',
          path: `${basePath}.content.headingLevel`,
          message: 'headingLevel must be an integer between 1 and 6',
        });
      }
    }

    const explicitHeading = parsedBlock.content['headingLevel'];
    const defaultHeading = blockSchema?.defaults['headingLevel'];
    const headingLevel =
      typeof explicitHeading === 'number'
        ? explicitHeading
        : typeof defaultHeading === 'number'
          ? defaultHeading
          : null;
    if (
      headingLevel !== null &&
      Number.isInteger(headingLevel) &&
      headingLevel >= 1 &&
      headingLevel <= 6
    ) {
      headingSequence.push({ level: headingLevel, path: `${basePath}.content.headingLevel` });
    }

    scanContentValue(parsedBlock.content, `${basePath}.content`, issues);

    const children = parsedBlock.children ?? [];
    if (children.length > 0 && !blockSchema?.allowsChildren) {
      issues.push({
        code: 'invalid_page',
        path: `${basePath}.children`,
        message: `Block type "${parsedBlock.type}" cannot contain children`,
      });
    }

    children.forEach((child, childIndex) => {
      validateBlock(child, `${basePath}.children[${childIndex}]`, depth + 1);
    });
  };

  parsed.blocks.forEach((parsedBlock, index) => {
    validateBlock(parsedBlock, `blocks[${index}]`, 0);
  });

  blocks.push(...parsed.blocks.map(buildBlock));

  // Page-level hierarchy. Rich-text headings inside FAQ answers are content
  // within a section and are intentionally not part of the page outline.
  if (blocks.length > 0) {
    const h1Count = headingSequence.filter((entry) => entry.level === 1).length;
    if (h1Count !== 1) {
      issues.push({
        code: 'invalid_heading_level',
        path: 'blocks',
        message: 'Page must contain exactly one h1',
      });
    }
    if (h1Count > 0 && headingSequence.length > 0 && headingSequence[0]!.level !== 1) {
      issues.push({
        code: 'invalid_heading_level',
        path: headingSequence[0]!.path,
        message: 'Page must start with an h1',
      });
    }
    for (let index = 1; index < headingSequence.length; index += 1) {
      const previous = headingSequence[index - 1]!.level;
      const current = headingSequence[index]!.level;
      if (current > previous + 1) {
        issues.push({
          code: 'invalid_heading_level',
          path: headingSequence[index]!.path,
          message: `Heading level skipped from h${previous} to h${current}`,
        });
      }
    }
  }

  if (issues.length > 0) {
    throw new PageValidationError(issues);
  }

  const seo: SeoResult = {
    title: parsed.seo.title,
    description: parsed.seo.description,
    og: {
      title: parsed.seo.og.title,
      description: parsed.seo.og.description,
    },
    jsonLd: parsed.seo.jsonLd.map(buildJsonLdNode),
  };
  if (parsed.seo.og.image !== undefined) seo.og.image = parsed.seo.og.image;
  if (parsed.seo.canonical !== undefined) seo.canonical = parsed.seo.canonical;
  if (parsed.seo.language !== undefined) seo.language = parsed.seo.language;

  const validated: SavedPage = {
    schemaVersion: parsed.schemaVersion,
    globalSettings: settings,
    blocks,
    seo,
  };

  return validated as ValidatedPage;
}
