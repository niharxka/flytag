import { Text, View } from 'react-native';

export type StepState = 'done' | 'current' | 'next';

type Props = { steps: { label: string; state?: StepState }[]; label?: string };

// Dots, not pills: pills read as buttons people tried to tap. Sizes are the dot's own geometry.
const DOT: Record<StepState, string> = {
  done: 'h-[12px] w-[12px] bg-sky-deep',
  // A ring around a filled centre: "you are here", without looking pressable.
  current: 'h-[18px] w-[18px] border-[4px] border-sky bg-sky-deep',
  next: 'h-[12px] w-[12px] border-[2px] border-line-strong bg-surface',
};
const LABEL: Record<StepState, string> = {
  done: 'text-ink',
  current: 'font-700 text-ink',
  next: 'text-ink-muted',
};
const SPOKEN: Record<StepState, string> = { done: 'done', current: 'current step', next: 'not yet' };

const reached = (s?: StepState) => s === 'done' || s === 'current';

/**
 * Ride progress as a line with dots: filled = done, ringed = now, hollow = still to come. The
 * line between two dots fills in once the later step is reached. Each step takes an equal
 * share of the width, so the dots stay evenly spaced whatever the words are.
 */
export function Timeline({ steps, label = 'Ride progress' }: Props) {
  return (
    <View className="flex-row" accessibilityLabel={label} accessibilityRole="summary">
      {steps.map((s, i) => {
        const state = s.state ?? 'next';
        const first = i === 0;
        const last = i === steps.length - 1;
        return (
          <View
            key={s.label}
            className="flex-1 items-center gap-space-2"
            accessible
            accessibilityLabel={`${s.label}, ${SPOKEN[state]}`}
          >
            {/* Two half-lines meet at each dot; the outer halves of the ends are left clear. */}
            <View className="h-[18px] flex-row items-center self-stretch">
              <View
                className={`h-[2px] flex-1 ${first ? '' : reached(state) ? 'bg-sky-deep' : 'bg-line-strong'}`}
              />
              <View className={`rounded-pill ${DOT[state]}`} />
              <View
                className={`h-[2px] flex-1 ${last ? '' : reached(steps[i + 1]?.state) ? 'bg-sky-deep' : 'bg-line-strong'}`}
              />
            </View>
            <Text
              className={`type-body-sm text-center ${LABEL[state]}`}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {s.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
