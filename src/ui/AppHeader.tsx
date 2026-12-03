import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Avatar } from './Avatar';
import { IconButton } from './IconButton';

type Props = {
  title: string;
  /** Uppercase label above the title, e.g. "UCSD". */
  eyebrow?: string;
  /** Shows the round back button on the left. */
  onBack?: () => void;
  /** Right-hand slot. Leave out for the user's avatar; pass null for nothing. */
  trailing?: ReactNode | null;
  userName?: string;
  userPhoto?: string;
  onProfile?: () => void;
  /** More room above and left of the title, for tab screens whose content doesn't need to line up with it. */
  inset?: boolean;
  /**
   * Buttons on a row of their own, with the title underneath at full width. For long titles
   * ("FROM CAMPUS", "MEET AT 11:45 AM"): beside the buttons there's only ~230 px, so they'd be
   * cut off or squeezed; full width fits them on one line.
   */
  stacked?: boolean;
  /**
   * Stacked headers only. 'xl' (title-xl, 44 px) fits ~340 px of text: "FROM CAMPUS". Use
   * 'md' (title, 28 px) for longer titles like "MEET AT 11:45 AM" (~400 px at xl).
   */
  titleSize?: 'xl' | 'md';
};

/** Screen header: eyebrow + title on the left, the user's avatar (or a custom action) on the right. */
export function AppHeader({
  title,
  eyebrow,
  onBack,
  trailing,
  userName,
  userPhoto,
  onProfile,
  inset = false,
  stacked = false,
  titleSize = 'xl',
}: Props) {
  const padding = inset ? 'px-space-5 pt-space-6' : 'px-space-4 pt-space-5';
  const back = onBack && (
    <IconButton icon="chevron-left" label="Go back" variant="glass" size="sm" onPress={onBack} />
  );
  const end =
    trailing !== undefined ? (
      trailing
    ) : (
      <Avatar name={userName} src={userPhoto} size={48} onPress={onProfile} buttonLabel="Open profile" />
    );
  const eyebrowText = eyebrow && <Text className="type-label mb-space-1 text-ink-muted">{eyebrow}</Text>;

  if (stacked) {
    const titleText = (
      <Text
        className={`${titleSize === 'xl' ? 'type-title-xl' : 'type-title'} text-ink`}
        accessibilityRole="header"
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {title}
      </Text>
    );
    // No back button: the eyebrow shares the buttons' row, sitting on its bottom edge, so it
    // lands right on top of the title (same spacing as the plain header: "YOUR RIDES" / "Chats").
    if (!back) {
      return (
        <View className={`pb-space-4 ${padding}`}>
          <View className="flex-row items-end justify-between gap-space-4">
            {eyebrowText ?? <View />}
            {end}
          </View>
          {titleText}
        </View>
      );
    }
    return (
      <View className={`gap-space-3 pb-space-4 ${padding}`}>
        <View className="min-h-control-md flex-row items-center justify-between gap-space-4">
          {back}
          {end}
        </View>
        <View>
          {eyebrowText}
          {titleText}
        </View>
      </View>
    );
  }

  return (
    <View className={`flex-row items-end justify-between gap-space-4 pb-space-4 ${padding}`}>
      <View className="min-w-0 flex-1 flex-row items-center gap-space-3">
        {back}
        <View className="min-w-0 flex-1">
          {eyebrowText}
          <Text
            className="type-title-xl text-ink"
            accessibilityRole="header"
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {title}
          </Text>
        </View>
      </View>
      {end}
    </View>
  );
}
