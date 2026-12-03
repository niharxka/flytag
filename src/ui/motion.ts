import {
  cubicBezier,
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  ReduceMotion,
} from 'react-native-reanimated';

// One strong ease-out for all UI motion: it moves fast at the start, where the eye is
// watching, and settles gently. The built-in Easing.out curves are too weak for this.
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
// The same curve in the form Reanimated's CSS-style transitions take.
export const EASE_OUT_CSS = cubicBezier(0.23, 1, 0.32, 1);

/**
 * Content that appears or disappears in the middle of a screen fades rather than popping.
 * Fades still run with Reduce Motion on (ReduceMotion.Never): an opacity change doesn't move
 * anything, and it still shows what changed.
 */
export const fadeIn = (duration = 220, delay = 0) =>
  FadeIn.duration(duration).delay(delay).easing(EASE_OUT).reduceMotion(ReduceMotion.Never);
// Exits are faster than entrances: once something is going away, nobody wants to wait for it.
export const fadeOut = (duration = 150) =>
  FadeOut.duration(duration).easing(EASE_OUT).reduceMotion(ReduceMotion.Never);

/**
 * Put on the views BELOW something that appears or disappears, so they slide to their new spot
 * instead of jumping. The movement is skipped with Reduce Motion on (ReduceMotion.System).
 */
export const reflow = LinearTransition.duration(220).easing(EASE_OUT).reduceMotion(ReduceMotion.System);
