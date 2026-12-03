import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsGuest, useRequireSignIn, useSession } from '@/features/auth';
import { useAvatarUrl, useMyProfile } from '@/features/profile';
import { formatRideDateTime } from '@/lib/dates';
import { size, spacing } from '@/theme/tokens';
import { useThemeMode } from '@/theme/useThemeMode';
import {
  AppHeader,
  Avatar,
  Backdrop,
  Fab,
  fadeIn,
  fadeOut,
  IconButton,
  reflow,
  SegmentedControl,
  TAB_BAR_HEIGHT,
} from '@/ui';

import { RideList } from './RideList';
import { RideOutcomePrompt } from './RideOutcomePrompt';
import { usePendingRideOutcome } from './rides.hooks';
import { useRidesUi } from './rides.store';

const DIRECTIONS = ['to_airport', 'to_campus'] as const;

/** Screen 03 (§9.4). */
export function RidesScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const profile = useMyProfile(session?.user.id);
  const photo = useAvatarUrl(profile.data?.avatarPath);
  const { direction, setDirection } = useRidesUi();
  const { theme, toggleTheme } = useThemeMode();
  const guest = useIsGuest();
  const requireSignIn = useRequireSignIn();
  const postRide = () => requireSignIn(() => router.push('/rides/new'));
  // "Did you ride together?" for your latest unanswered past ride. "Not now" hides it until the
  // app is next opened; answering moves on to the next one, if any.
  const pending = usePendingRideOutcome();
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const pendingRide = pending.data && pending.data.id !== dismissedId ? pending.data : null;

  // The tab bar floats space-4 above the bottom inset; the FAB sits space-4 above the tab bar.
  const fabBottom = insets.bottom + spacing.space4 + TAB_BAR_HEIGHT + spacing.space4;

  return (
    <Backdrop>
      <SafeAreaView className="flex-1" edges={['top']}>
        <AppHeader
          // The direction is what changes when you flip the toggle, so it's the big word.
          eyebrow="UCSD"
          title={direction === 'to_airport' ? 'From Campus' : 'To Campus'}
          // lg, not xl: small enough to share the row with the theme button and avatar.
          titleSize="lg"
          trailing={
            <View className="flex-row items-center gap-space-2">
              {/* The icon shows where the tap takes you: moon → dark, sun → light. */}
              <IconButton
                icon={theme === 'dark' ? 'sun' : 'moon'}
                label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                variant="glass"
                onPress={toggleTheme}
              />
              {guest ? (
                <IconButton
                  icon="user"
                  label="Sign in"
                  variant="glass"
                  onPress={() => router.push('/welcome')}
                />
              ) : (
                <Avatar
                  name={profile.data?.displayName}
                  src={photo.data}
                  size={48}
                  onPress={() => router.push('/profile')}
                  buttonLabel="Open profile"
                />
              )}
            </View>
          }
        />
        {pendingRide && (
          // Arrives after the screen (it waits on a query) and leaves on "Not now" or an answer:
          // it fades, and the toggle and list below slide (reflow) rather than jump. Keyed by
          // ride, so answering one and getting the next reads as one card leaving, one arriving.
          <Animated.View
            key={pendingRide.id}
            entering={fadeIn(240)}
            exiting={fadeOut(160)}
            style={{ paddingHorizontal: spacing.space4, paddingBottom: spacing.space3 }}
          >
            <RideOutcomePrompt
              ride={pendingRide}
              eyebrow={`Your ride on ${formatRideDateTime(pendingRide.departAt)}`}
              onDismiss={() => setDismissedId(pendingRide.id)}
            />
          </Animated.View>
        )}
        <Animated.View layout={reflow} style={{ paddingHorizontal: spacing.space4 }}>
          <SegmentedControl
            label="Direction"
            options={[
              { label: 'To airport', icon: 'plane-depart' },
              { label: 'To campus', icon: 'plane-land' },
            ]}
            value={DIRECTIONS.indexOf(direction)}
            onChange={(i) => setDirection(DIRECTIONS[i])}
          />
        </Animated.View>
        <Animated.View layout={reflow} style={{ flex: 1 }}>
          <RideList
            direction={direction}
            onPostRide={postRide}
            bottomInset={fabBottom + size.controlLg + spacing.space4}
          />
        </Animated.View>
      </SafeAreaView>
      <View
        className="absolute left-0 right-0 items-center"
        style={{ bottom: fabBottom }}
        pointerEvents="box-none"
      >
        <Fab label="Post a ride" onPress={postRide} />
      </View>
    </Backdrop>
  );
}
