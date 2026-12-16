// core/types/styles.ts

export type CssIdentifier = string; // validatePage: ^-?[_a-zA-Z][_a-zA-Z0-9-]*$
export type CssLength = string; // validatePage: ^-?(\d+(\.\d+)?|\.\d+)(px|rem|em|%|vh|vw|ch|ex)$
export type CssLengthOrAuto = CssLength | 'auto'; // SOLO donde CSS lo permite (margin/width/height/inset)
export type CssUnitless = string; // validatePage: ^-?\d+(\.\d+)?$ | 'normal'
export type CssAngle = number; // 0..360
export type CssColor = string; // hex | rgb() | hsl() | var(--sb-c-*)
export type CssFontFamily = string; // escapado al emitir (NO regex)

export type FontWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
export type BorderStyle = 'solid' | 'dashed' | 'dotted' | 'double' | 'none';
export type Shadow = 'none' | 'sm' | 'md' | 'lg' | 'custom';
export type TextTransform = 'none' | 'uppercase' | 'capitalize';
export type TextAlign = 'left' | 'center' | 'right';

export type TokenOrValue<T extends string = string> =
  { source: 'global'; tokenId: CssIdentifier } | { source: 'custom'; value: T };

export interface Responsive<T> {
  desktop: T;
  tablet?: T;
  mobile?: T;
}

export interface TypographyValue {
  font: TokenOrValue<CssFontFamily>;
  size: Responsive<CssLength>;
  weight: FontWeight;
  lineHeight: CssUnitless | CssLength;
  letterSpacing: CssLength;
  transform?: TextTransform;
  align?: Responsive<TextAlign>;
}

// padding: SIN 'auto' (CSS no lo permite). Solo CssLength.
export interface SpacingValue {
  top: CssLength;
  right: CssLength;
  bottom: CssLength;
  left: CssLength;
}

// margin: 'auto' válido por lado (CSS sí lo permite).
export interface MarginValue {
  top: CssLengthOrAuto;
  right: CssLengthOrAuto;
  bottom: CssLengthOrAuto;
  left: CssLengthOrAuto;
}

export type TransitionEasing = 'ease' | 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';

export interface TransitionProps {
  duration: number; // ms, 0..5000
  easing: TransitionEasing;
  delay?: number; // ms, 0..5000
}

export interface HoverStyleProps {
  color?: TokenOrValue<CssColor>;
  backgroundColor?: TokenOrValue<CssColor>;
  gradient?: { from: TokenOrValue<CssColor>; to: TokenOrValue<CssColor>; angle: CssAngle };
  borderRadius?: CssLength;
  border?: { width: CssLength; style: BorderStyle; color: TokenOrValue<CssColor> };
  shadow?: Shadow;
  opacity?: number;
}

export interface StyleProps {
  color?: TokenOrValue<CssColor>;
  backgroundColor?: TokenOrValue<CssColor>;
  gradient?: { from: TokenOrValue<CssColor>; to: TokenOrValue<CssColor>; angle: CssAngle };
  typography?: TypographyValue;
  padding?: SpacingValue;
  margin?: MarginValue;
  borderRadius?: CssLength;
  border?: { width: CssLength; style: BorderStyle; color: TokenOrValue<CssColor> };
  shadow?: Shadow;
  opacity?: number; // 0..1
  transition?: TransitionProps;
  hover?: HoverStyleProps;
}

export interface AdvancedProps {
  customClass?: string; // identificadores CSS válidos, nunca raw
  visibility?: { hideOnTablet?: boolean; hideOnMobile?: boolean };
  animation?: 'none' | 'fade-up' | 'fade-in';
  anchorId?: CssIdentifier;
}
