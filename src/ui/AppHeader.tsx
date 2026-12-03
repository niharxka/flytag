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
   * Back button and actions on a row of their own, with eyebrow and title underneath at full
   * width. For titles too long to share a row with buttons, like "Meet at 11:45 AM".
   */
  stacked?: boolean;
  /**
   * xl (44 px) for short titles ("Chats"). lg (32 px) fits ~220 px, the room left beside the
   * Rides tab's two buttons: "From Campus" is 214. md (28 px) for long stacked titles.
   */
  titleSize?: 'xl' | 'lg' | 'md';
};

const TITLE = { xl: 'type-title-xl', lg: 'type-title-lg', md: 'type-title' } as const;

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
  // Eyebrow right on top of the title (mb-space-1), the same in every layout.
  const heading = (
    <View className="min-w-0 flex-1">
      {eyebrow && <Text className="type-label mb-space-1 text-ink-muted">{eyebrow}</Text>}
      <Text
        className={`${TITLE[titleSize]} text-ink`}
        accessibilityRole="header"
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {title}
      </Text>
    </View>
  );

  if (stacked) {
    return (
      <View className={`gap-space-3 pb-space-4 ${padding}`}>
        <View className="min-h-control-md flex-row items-center justify-between gap-space-4">
          {back ?? <View />}
          {end}
        </View>
        {heading}
      </View>
    );
  }

  return (
    <View className={`flex-row items-end justify-between gap-space-4 pb-space-4 ${padding}`}>
      <View className="min-w-0 flex-1 flex-row items-center gap-space-3">
        {back}
        {heading}
      </View>
      {end}
    </View>
  );
}
