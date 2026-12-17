// core/types/global.ts
import type {
  TypographyValue,
  CssColor,
  CssAngle,
  CssFontFamily,
  CssLength,
  CssIdentifier,
  FontWeight,
  TokenOrValue,
} from './styles.js';

export interface GlobalBackground {
  color?: TokenOrValue<CssColor>;
  gradient?: {
    from: TokenOrValue<CssColor>;
    to: TokenOrValue<CssColor>;
    angle: CssAngle;
  };
}

export interface GlobalButtonStyles {
  color?: TokenOrValue<CssColor>;
  backgroundColor?: TokenOrValue<CssColor>;
  borderRadius?: CssLength;
  paddingY?: CssLength;
  paddingX?: CssLength;
}

export interface GlobalSettings {
  colors: Array<{ id: CssIdentifier; name: string; value: CssColor }>;
  fonts: Array<{
    id: CssIdentifier;
    name: string;
    family: CssFontFamily;
    fallback: CssFontFamily;
    weights: FontWeight[];
  }>;
  typographyPresets: {
    heading: TypographyValue;
    body: TypographyValue;
    accent: TypographyValue;
    h1?: TypographyValue;
    h2?: TypographyValue;
    h3?: TypographyValue;
    h4?: TypographyValue;
    h5?: TypographyValue;
    h6?: TypographyValue;
    button?: TypographyValue;
  };
  layout: {
    containerWidth: number; // px (unidad implícita documentada); > 0
    sectionGap: CssLength; // longitud CSS (permite rem/em/%)
    breakpoints: { tablet: number; mobile: number }; // px; > 0, tablet > mobile
  };
  borderRadius: CssLength;
  background?: GlobalBackground;
  buttons?: GlobalButtonStyles;
}
