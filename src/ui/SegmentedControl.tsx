import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { withAlpha } from '@/theme/color';
import { radius, spacing } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeMode';

import { Icon, type IconName } from './Icon';
import { EASE_OUT_CSS } from './motion';
import { PressableScale } from './PressableScale';

type Option = string | { label: string; icon?: IconName };

type Props = {
  options: Option[];
  /** Controlled index. Leave out to let the control keep its own state. */
  value?: number;
  defaultValue?: number;
  onChange?: (index: number) => void;
  /** What the choice is about, e.g. "Direction". */
  label: string;
};

// The track's padding and the gap between options (p-space-1, gap-space-1 below).
const INSET = spacing.space1;
const PILL_SLIDE_MS = 200;

/**
 * Pill track (mist-deep) with the chosen option in sky. Options are 40 tall inside a 48 track.
 * The sky pill is one view that slides under the options, so a change reads as "moved from
 * here to there" rather than one pill vanishing and another appearing.
 */
export function SegmentedControl({ options, value, defaultValue = 0, onChange, label }: Props) {
  const c = useThemeColors();
  const reduceMotion = useReducedMotion();
  const [own, setOwn] = useState(defaultValue);
  const [trackWidth, setTrackWidth] = useState(0);
  const selected = value ?? own;

  // Options share the width equally, so the pill's size and position follow from the track's.
  const optionWidth = (trackWidth - INSET * 2 - INSET * (options.length - 1)) / options.length;

  return (
    <View
      className="flex-row gap-space-1 rounded-pill bg-mist-deep p-space-1"
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
    >
      {/* Not drawn until the track is measured: a pill at the wrong size would flash first. */}
      {trackWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          // Styles, not className: NativeWind only reads className on React Native's own views.
          style={{
            position: 'absolute',
            borderRadius: radius.pill,
            backgroundColor: c.sky,
            top: INSET,
            bottom: INSET,
            left: INSET,
            width: optionWidth,
            boxShadow: `0 2px 8px ${withAlpha(c.skyDeep, 0.18)}`,
            transform: [{ translateX: selected * (optionWidth + INSET) }],
            // A Reanimated CSS transition: it runs on the UI thread whenever translateX changes.
            // With Reduce Motion the pill moves instantly, as it did before.
            transitionProperty: 'transform',
            transitionDuration: reduceMotion ? 0 : PILL_SLIDE_MS,
            transitionTimingFunction: EASE_OUT_CSS,
          }}
        />
      )}
      {options.map((o, i) => {
        const opt = typeof o === 'string' ? { label: o } : o;
        const on = i === selected;
        // Label colours swap at once, so the new choice is readable before the pill arrives.
        const ink = on ? 'text-on-sky' : 'text-ink-muted';
        return (
          <PressableScale
            key={opt.label}
            style={{ flex: 1 }}
            onPress={() => {
              setOwn(i);
              onChange?.(i);
            }}
            accessibilityRole="radio"
            accessibilityLabel={opt.label}
            accessibilityState={{ checked: on }}
          >
            <View className="h-[40px] flex-row items-center justify-center gap-space-2 rounded-pill px-space-4">
              {opt.icon && <Icon name={opt.icon} size={18} className={ink} />}
              <Text className={`font-600 text-[15px] leading-[20px] ${ink}`} numberOfLines={1}>
                {opt.label}
              </Text>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}
