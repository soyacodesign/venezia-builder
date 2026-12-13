// core/types/global.ts
import type {
  TypographyValue,
  CssColor,
  CssFontFamily,
  CssLength,
  CssIdentifier,
  FontWeight,
} from './styles.js';

export interface GlobalSettings {
  colors: Array<{ id: CssIdentifier; name: string; value: CssColor }>;
  fonts: Array<{
    id: CssIdentifier;
    name: string;
    family: CssFontFamily;
    fallback: CssFontFamily;
    weights: FontWeight[];
  }>;
  typographyPresets: { heading: TypographyValue; body: TypographyValue; accent: TypographyValue };
  layout: {
    containerWidth: number; // px (unidad implícita documentada); > 0
    sectionGap: CssLength; // longitud CSS (permite rem/em/%)
    breakpoints: { tablet: number; mobile: number }; // px; > 0, tablet > mobile
  };
  borderRadius: CssLength;
}
