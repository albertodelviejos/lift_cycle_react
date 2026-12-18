import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { correctTextStyle, useTextScaleCorrection } from './textScale';
import { radius, typography, useTheme, withAlpha } from './theme';

/** Flutter's InputDecorator geometry (Material 3, theme.dart's contentPadding of 16). */
export const FIELD = {
  /** Vertical content padding. With bodyLarge's 23 pt line the field is 55 pt tall. */
  padding: 16,
  /** The prefix icon's box, at the field's start. */
  prefixBox: 48,
  /** Text after a prefix icon starts this far past its box (M3 `prefixToInputGap`). */
  prefixGap: 4,
  /** Text without a prefix, the floating label and the error text start here. */
  inset: 20,
  /** The suffix icon's box, at the field's end. */
  suffixBox: 48,
} as const;

/** The label shrinks to 75% when it floats onto the border (`_kFinalLabelScale`). */
const FLOAT_SCALE = 0.75;
/** OutlineInputBorder's gap around the floating label. */
const GAP_PADDING = 4;
/** `_kTransitionDuration` and Curves.fastOutSlowIn. */
const TRANSITION = { duration: 167, easing: Easing.bezier(0.4, 0, 0.2, 1) };

export interface InputDecoratorProps {
  label: string;
  /** The label sits on the border: the field has a value or focus. */
  floated: boolean;
  focused?: boolean;
  error?: string | null | undefined;
  disabled?: boolean;
  icon?: IconName | undefined;
  /** What fills the field's end: a 48 pt suffix icon button, or nothing. */
  suffix?: React.ReactNode;
  /** The colour behind the field, which shows through the border's gap under the label. */
  background?: string;
  children: React.ReactNode;
}

/**
 * The widest the label may be before it is cut with an ellipsis, as Flutter's _RenderDecoration
 * computes it: the field less the border's gap padding (4 pt) on each side, the prefix icon (or
 * the content padding) and the suffix icon (or the content padding). Floating, the suffix no longer
 * counts and the label may be 1/0.75 wider, since it is drawn at 75%.
 */
export function maxLabelWidth(
  fieldWidth: number,
  floated: boolean,
  hasIcon: boolean,
  hasSuffix: boolean,
): number {
  const start = hasIcon ? FIELD.prefixBox : FIELD.padding;
  const end = hasSuffix && !floated ? FIELD.suffixBox : FIELD.padding;
  const width = Math.max(0, fieldWidth - (GAP_PADDING * 2 + start + end));
  return floated ? width / FLOAT_SCALE : width;
}

/**
 * Flutter's filled, outlined InputDecorator (theme.dart's inputDecorationTheme): radius 14,
 * outline 1 pt (2 pt and primary on focus, error colour with an error), a translucent fill, and a
 * label that sits inside the empty field and floats onto the top border, cutting a gap in it.
 */
export function InputDecorator({
  label,
  floated,
  focused = false,
  error,
  disabled = false,
  icon,
  suffix,
  background,
  children,
}: InputDecoratorProps) {
  const { colors } = useTheme();
  const [progress] = useState(() => new Animated.Value(floated ? 1 : 0));
  const [labelSize, setLabelSize] = useState<{ width: number; height: number } | null>(null);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: floated ? 1 : 0,
      ...TRANSITION,
      useNativeDriver: true,
    }).start();
  }, [floated, progress]);

  const labelStyle = correctTextStyle(typography.bodyLarge, useTextScaleCorrection());
  const hasError = Boolean(error);
  const borderWidth = focused ? 2 : 1;
  const borderColor = hasError
    ? colors.error
    : focused
      ? colors.primary
      : withAlpha(colors.outlineVariant, disabled ? 0.38 : 1);
  const labelColor = disabled
    ? withAlpha(colors.onSurface, 0.38)
    : hasError
      ? colors.error
      : focused
        ? colors.primary
        : colors.onSurfaceVariant;

  // At rest the label is centred where the text goes; floating, it moves to the inset and is
  // centred on the top border.
  const restX = icon ? FIELD.prefixBox + FIELD.prefixGap : FIELD.inset;
  const lineHeight = labelSize?.height ?? typography.bodyLarge.lineHeight;
  const height = box?.height ?? FIELD.padding * 2 + lineHeight;
  const labelMaxWidth = box ? maxLabelWidth(box.width, floated, Boolean(icon), Boolean(suffix)) : 0;
  const restTop = (height - lineHeight) / 2;
  const labelTransform = [
    {
      translateX: progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, FIELD.inset - restX],
      }),
    },
    {
      translateY: progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, borderWidth / 2 - height / 2],
      }),
    },
    {
      scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, FLOAT_SCALE] }),
    },
  ];
  const gapWidth = labelSize ? labelSize.width * FLOAT_SCALE + GAP_PADDING * 2 : 0;

  return (
    <View>
      <View>
        <View
          onLayout={(event: LayoutChangeEvent) => {
            const { width, height } = event.nativeEvent.layout;
            if (box?.width !== width || box.height !== height) setBox({ width, height });
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            borderRadius: radius.input,
            backgroundColor: withAlpha(colors.surfaceContainerHighest, 0.45),
            opacity: disabled ? 0.38 : 1,
          }}
        >
          {icon ? (
            <View
              style={{
                width: FIELD.prefixBox,
                alignSelf: 'stretch',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={icon} color={colors.onSurfaceVariant} />
            </View>
          ) : null}
          <View
            style={{
              flex: 1,
              paddingLeft: icon ? FIELD.prefixGap : FIELD.inset,
              paddingRight: suffix ? 4 : FIELD.inset,
            }}
          >
            {children}
          </View>
          {suffix}
        </View>
        {/* The outline, over the content so focus can thicken it without moving the text. */}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: radius.input, borderWidth, borderColor },
          ]}
        />
        {labelSize ? (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: FIELD.inset - GAP_PADDING,
              width: gapWidth,
              height: borderWidth,
              backgroundColor: background ?? colors.surface,
              transformOrigin: 'left',
              transform: [{ scaleX: progress }],
            }}
          />
        ) : null}
        <Animated.Text
          accessible={false}
          importantForAccessibility="no"
          numberOfLines={1}
          onLayout={(event: LayoutChangeEvent) => {
            const { width, height } = event.nativeEvent.layout;
            if (labelSize?.width !== width || labelSize.height !== height) {
              setLabelSize({ width, height });
            }
          }}
          style={[
            labelStyle,
            {
              position: 'absolute',
              top: restTop,
              left: restX,
              ...(box ? { maxWidth: labelMaxWidth } : { opacity: 0 }),
              color: labelColor,
              transformOrigin: 'left center',
              transform: labelTransform,
            },
          ]}
        >
          {label}
        </Animated.Text>
      </View>
      {hasError ? (
        <AppText
          variant="bodySmall"
          color="error"
          accessibilityRole="alert"
          style={{ marginTop: 4, paddingHorizontal: FIELD.inset }}
        >
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

/** A 48 pt icon button at the field's end (Flutter's `suffixIcon`); red when the field has an error. */
export function FieldSuffix({ children }: { children: React.ReactNode }) {
  return (
    <View
      style={{
        width: FIELD.suffixBox,
        alignSelf: 'stretch',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </View>
  );
}
