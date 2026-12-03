import { router } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsGuest } from '@/features/auth';
import { spacing } from '@/theme/tokens';
import { Backdrop, Button, EmptyState, TAB_BAR_HEIGHT } from '@/ui';

// Placeholder until its feature lands (see docs/spec/09-roadmap.md).
export default function AlertsTab() {
  const guest = useIsGuest();
  const insets = useSafeAreaInsets();
  return (
    <Backdrop>
      <SafeAreaView className="flex-1" edges={['top']}>
        {/* Centred in the space above the floating tab bar, not the whole screen, so it looks
            centred to the eye. */}
        <View
          className="flex-1 justify-center"
          style={{ paddingBottom: insets.bottom + TAB_BAR_HEIGHT + spacing.space4 }}
        >
          {guest ? (
            <EmptyState
              icon="bell"
              title="Ride updates show up here"
              body="Sign in to hear when someone joins your ride, messages you, or it’s time to leave."
              action={
                <Button variant="sky" onPress={() => router.push('/welcome')}>
                  Sign in
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon="bell"
              title="You’re all caught up!"
              body={'You’ll be alerted here if people join\nyour ride or message you.'}
            />
          )}
        </View>
      </SafeAreaView>
    </Backdrop>
  );
}
