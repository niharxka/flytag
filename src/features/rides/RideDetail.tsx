import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useIsGuest, useRequireSignIn } from '@/features/auth';
import { confirmAction } from '@/lib/confirm';
import { formatRideDate, formatRideTime } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { useThemeColors } from '@/theme/useThemeMode';
import {
  AppHeader,
  Backdrop,
  Button,
  EmptyState,
  GlassView,
  IconButton,
  Timeline,
} from '@/ui';

import type { Ride } from './rides.api';
import { RidersPanel } from './RidersPanel';
import { RideOutcomePrompt } from './RideOutcomePrompt';
import { useCancelRide, useJoinRide, useLeaveRide, useMyRideOutcome, useRide } from './rides.hooks';
import { fareSummary, formatSeats, rideTimeline } from './rides.logic';


function Detail({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <View className="gap-space-1">
      <Text className="type-label text-ink-muted">{label}</Text>
      <Text className="type-body text-ink">{value}</Text>
      {sub && <Text className="type-body-sm text-ink-muted">{sub}</Text>}
    </View>
  );
}

type ChatSlot = (ride: Ride) => ReactNode;

/** What a guest gets in place of the riders panel: how full it is, not who's in it. */
function GuestRiders({ ride }: { ride: Ride }) {
  return (
    <GlassView className="gap-space-1 rounded-lg p-space-4">
      <Text className="type-label px-space-1 text-ink-muted" accessibilityRole="header">
        Riders · {formatSeats(ride.seatsTaken, ride.seatsMax)}
      </Text>
      <Text className="type-body-sm px-space-1 text-ink-muted">Sign in to see who’s going.</Text>
    </GlassView>
  );
}

/**
 * Screen 05 (§9.6). `renderChat` is the chat panel, passed in by the route so rides doesn't
 * import the chat feature (chat already depends on rides).
 */
export function RideDetail({ rideId, renderChat }: { rideId: string; renderChat?: ChatSlot }) {
  const c = useThemeColors();
  const ride = useRide(rideId);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (ride.isPending) {
    return (
      <Backdrop>
        <ActivityIndicator className="mt-space-8" color={c.inkMuted} accessibilityLabel="Loading ride" />
      </Backdrop>
    );
  }
  if (ride.isError) {
    return (
      <Backdrop>
        <SafeAreaView className="flex-1">
          <AppHeader title="Ride" onBack={back} trailing={null} />
          <EmptyState icon="search" title="Couldn’t load this ride" body={errorMessage(ride.error)} />
        </SafeAreaView>
      </Backdrop>
    );
  }
  return <Loaded ride={ride.data} back={back} renderChat={renderChat} />;
}

function Loaded({ ride: r, back, renderChat }: { ride: Ride; back: () => void; renderChat?: ChatSlot }) {
  const guest = useIsGuest();
  const requireSignIn = useRequireSignIn();
  const join = useJoinRide(r.id);
  const leave = useLeaveRide(r.id);
  const cancel = useCancelRide(r.id);
  // Read the clock once per visit (render must be pure); reopening the ride updates it.
  const [openedAt] = useState(() => Date.now());
  const departed = new Date(r.departAt).getTime() <= openedAt;
  const full = r.seatsTaken >= r.seatsMax;
  const open = !r.cancelled && !departed;
  // Ask "Did you ride together?" once a shared ride you were in has left.
  const askOutcome = departed && r.isMember && !r.cancelled && r.seatsTaken >= 2 && !guest;
  const outcome = useMyRideOutcome(r.id, askOutcome);
  const fare = fareSummary(r);
  const eyebrow = [formatRideDate(r.departAt), [r.hostName, r.hostHome].filter(Boolean).join(', ')]
    .filter(Boolean)
    .join(' · ');
  const actionError = join.error ?? leave.error ?? cancel.error;

  const confirmLeave = () =>
    confirmAction({
      title: 'Leave this ride?',
      message: r.isHost
        ? r.seatsTaken > 1
          ? 'The rider who joined first becomes the host.'
          : 'You’re the only one in it, so the ride will be cancelled.'
        : 'Your seat opens up for someone else.',
      confirmLabel: 'Leave ride',
      cancelLabel: 'Stay',
      onConfirm: () => leave.mutate(),
    });
  const confirmCancel = () =>
    confirmAction({
      title: 'Cancel this ride?',
      message: 'It disappears for everyone, including riders who joined.',
      confirmLabel: 'Cancel ride',
      cancelLabel: 'Keep ride',
      onConfirm: () => cancel.mutate(undefined, { onSuccess: back }),
    });

  return (
    <Backdrop>
      <SafeAreaView className="flex-1">
        <ScrollView contentContainerClassName="pb-space-7">
          <AppHeader
            eyebrow={eyebrow}
            // The time riders gather at the meet spot, not a flight time; spelled out so nobody
            // confuses the two. Stacked: at full width it fits on one line.
            title={`Meet at ${formatRideTime(r.departAt)}`}
            stacked
            titleSize="md"
            onBack={back}
            trailing={
              r.isHost && open ? (
                <IconButton
                  icon="pencil"
                  label="Edit ride"
                  variant="glass"
                  onPress={() => router.push({ pathname: '/rides/[rideId]/edit', params: { rideId: r.id } })}
                />
              ) : null
            }
          />
          <View className="gap-space-3 px-space-4">
            {r.cancelled && (
              <Text
                className="type-body-sm rounded-md bg-surface p-space-3 text-danger"
                accessibilityRole="alert"
              >
                This ride was cancelled.
              </Text>
            )}
            {/* Free-standing, not in a card: it's a progress line, not a panel to open. */}
            <View className="py-space-2">
              <Timeline steps={rideTimeline(r)} />
            </View>

            {guest ? <GuestRiders ride={r} /> : <RidersPanel ride={r} />}

            {(r.meetSpot || fare || r.notes) && (
              <GlassView className="gap-space-4 rounded-lg p-space-5">
                {r.meetSpot && <Detail label="Meet spot" value={r.meetSpot} />}
                {fare && <Detail label="Fare" value={fare.value} sub={fare.sub} />}
                {r.notes && <Detail label="Notes" value={r.notes} />}
              </GlassView>
            )}

            {askOutcome && outcome.isSuccess && !outcome.data && <RideOutcomePrompt ride={r} />}
            {askOutcome && outcome.data && (
              <Text className="type-body-sm px-space-1 text-ink-muted">
                {outcome.data.rodeTogether
                  ? `You rode together${
                      outcome.data.totalFareCents != null
                        ? ` · $${Math.round(outcome.data.totalFareCents / 100)} total`
                        : ''
                    }. Thanks for letting us know.`
                  : 'You said this ride didn’t happen. Thanks for letting us know.'}
              </Text>
            )}

            {actionError && (
              <Text className="type-body-sm px-space-1 text-danger" accessibilityRole="alert">
                {errorMessage(actionError)}
              </Text>
            )}

            {open && !r.isMember && (
              <View className="gap-space-3">
                <Button
                  variant="sky"
                  size="lg"
                  block
                  icon={full ? 'lock' : 'plus'}
                  disabled={full}
                  loading={join.isPending}
                  onPress={() => requireSignIn(() => join.mutate())}
                  accessibilityHint={full ? 'This ride has no seats left' : undefined}
                >
                  {full ? 'Ride full' : guest ? 'Sign in to join' : 'Join ride'}
                </Button>
              </View>
            )}

            {open && r.isMember && (
              <View className="gap-space-2">
                {r.isHost && (
                  <Button variant="secondary" block loading={cancel.isPending} onPress={confirmCancel}>
                    Cancel ride
                  </Button>
                )}
                <Button variant="ghost" block loading={leave.isPending} onPress={confirmLeave}>
                  Leave ride
                </Button>
              </View>
            )}

            {renderChat?.(r)}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Backdrop>
  );
}
