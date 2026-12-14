import { StyleSheet, useWindowDimensions, type StyleProp, type TextStyle } from 'react-native';

/**
 * iOS's text size setting becomes a different text scale in each framework. For the seven standard
 * sizes they agree; for the five accessibility sizes React Native's is up to 15% larger, which made
 * titles wrap where Flutter's fit.
 *
 * React Native: RCTFontSizeMultiplier in React/Base/RCTUtils.mm (the `fontScale` JS sees).
 * Flutter: FlutterViewController's textScaleFactor, Apple's body sizes (28, 33, 40, 47, 53 pt)
 * over the default 17 pt.
 */
const FLUTTER_SCALE_FOR_RN_SCALE: readonly (readonly [rn: number, flutter: number])[] = [
  [1.786, 28 / 17],
  [2.143, 33 / 17],
  [2.643, 40 / 17],
  [3.143, 47 / 17],
  [3.571, 53 / 17],
];

/** The text scale Flutter uses for the iOS setting that gives React Native `fontScale`. */
export function flutterTextScale(fontScale: number): number {
  const match = FLUTTER_SCALE_FOR_RN_SCALE.find(([rn]) => Math.abs(rn - fontScale) < 0.01);
  return match ? match[1] : fontScale;
}

/**
 * The factor to apply to a font size and line height so that React Native's scaling lands on
 * Flutter's. `max` is the text's maxFontSizeMultiplier, Flutter's text-scale clamp: when both
 * scales reach it the factor is 1.
 */
export function textScaleCorrection(fontScale: number, max?: number): number {
  const clamp = (scale: number) => (max !== undefined && max >= 1 ? Math.min(scale, max) : scale);
  const correction = clamp(flutterTextScale(fontScale)) / clamp(fontScale);
  return Math.abs(correction - 1) < 0.001 ? 1 : correction;
}

/** Flutter's text scale for the current iOS text size setting. */
export function useFlutterTextScale(): number {
  return flutterTextScale(useWindowDimensions().fontScale);
}

export function useTextScaleCorrection(max?: number): number {
  return textScaleCorrection(useWindowDimensions().fontScale, max);
}

/**
 * `style`, flattened, with its font size and line height multiplied by `correction` (14 pt when
 * unset).
 */
export function correctTextStyle(style: StyleProp<TextStyle>, correction: number): TextStyle {
  const flat = StyleSheet.flatten(style) ?? {};
  if (correction === 1) return flat;
  return {
    ...flat,
    fontSize: (flat.fontSize ?? 14) * correction,
    ...(flat.lineHeight !== undefined ? { lineHeight: flat.lineHeight * correction } : {}),
  };
}
