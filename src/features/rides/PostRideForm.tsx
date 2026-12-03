import { zodResolver } from '@hookform/resolvers/zod';
import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Platform, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatRideDate, formatRideTime, RIDE_TZ, withRideTime } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { spacing } from '@/theme/tokens';
import {
  Button,
  DateTimeField,
  fadeIn,
  fadeOut,
  KeyboardScrollView,
  reflow,
  RideCard,
  SeatStepper,
  SegmentedControl,
  TextField,
} from '@/ui';

import type { Ride } from './rides.api';
import { useCreateRide, useNearbyRides, useUpdateRide } from './rides.hooks';
import { postRideSchema, type PostRide, type PostRideInput } from './rides.schemas';
import { useRidesUi } from './rides.store';

const DIRECTIONS = ['to_airport', 'to_campus'] as const;
const DAY_MS = 86_400_000;
// The form's own gap (gap-space-4), repeated inside the group that slides as one block.
const GROUP_GAP = { gap: spacing.space4 };

/**
 * Screen 04 (§9.5), shown as a native form sheet over the Rides tab. With `ride`, the same form
 * edits that ride (host only): direction is fixed once posted, and seats can't go below the
 * people already in it.
 */
export function PostRideForm({ ride }: { ride?: Ride }) {
  const insets = useSafeAreaInsets();
  const startDirection = useRidesUi((s) => s.direction);
  const editing = Boolean(ride);
  const create = useCreateRide();
  const update = useUpdateRide(ride?.id ?? '');
  // One id per open sheet: if "Post ride" is sent twice (double tap, retry after a timeout),
  // create_ride sees the same id and returns the first ride instead of making another.
  const [requestId] = useState(() => Crypto.randomUUID());

  const { control, handleSubmit, formState } = useForm<PostRideInput, unknown, PostRide>({
    resolver: zodResolver(postRideSchema),
    defaultValues: ride
      ? {
          direction: ride.direction,
          day: new Date(ride.departAt),
          time: new Date(ride.departAt),
          seatsMax: ride.seatsMax,
          meetSpot: ride.meetSpot ?? '',
          notes: ride.notes ?? '',
          estTotalCostCents: ride.estTotalCostCents == null ? '' : String(ride.estTotalCostCents / 100),
        }
      : {
          direction: startDirection,
          // Empty on purpose: a pre-filled "today, an hour from now" got posted by accident.
          day: null,
          time: null,
          seatsMax: 4,
          meetSpot: '',
          notes: '',
          estTotalCostCents: '',
        },
  });
  const direction = useWatch({ control, name: 'direction' });
  const day = useWatch({ control, name: 'day' });
  const time = useWatch({ control, name: 'time' });
  const departAt = day && time ? withRideTime(day, time) : null;
  // Suggesting other rides only makes sense while posting a new one, once there's a time.
  const nearby = useNearbyRides(direction, departAt ?? new Date(), !editing && departAt !== null);

  const onSubmit = handleSubmit((input) =>
    editing
      ? update.mutate(input, { onSuccess: () => router.back() })
      : create.mutate(
          { input, requestId },
          { onSuccess: (rideId) => router.replace({ pathname: '/rides/[rideId]', params: { rideId } }) },
        ),
  );
  const saving = editing ? update : create;
  const now = new Date();

  return (
    // The sheet's root must be the scroll view itself (a wrapper view breaks the sheet).
    <KeyboardScrollView
      className="flex-1 bg-surface"
      keyboardShouldPersistTaps="handled"
      // Drag the form down to put the keyboard away (the fare's number pad has no return key).
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      contentContainerClassName="gap-space-4 px-space-5 pt-space-6"
      contentContainerStyle={{ paddingBottom: insets.bottom + spacing.space5 }}
    >
      <Text className="type-title text-ink" accessibilityRole="header">
        {editing ? 'Edit ride' : 'Post a ride'}
      </Text>
      <Text
        className="type-body-sm -mt-space-2 text-ink-muted"
        accessibilityLabel="Fields marked with a star are required"
      >
        * Required
      </Text>

      {!editing && (
        <Controller
          control={control}
          name="direction"
          render={({ field }) => (
            <SegmentedControl
              label="Direction"
              options={[
                { label: 'To airport', icon: 'plane-depart' },
                { label: 'To campus', icon: 'plane-land' },
              ]}
              value={DIRECTIONS.indexOf(field.value)}
              onChange={(i) => field.onChange(DIRECTIONS[i])}
            />
          )}
        />
      )}

      <Controller
        control={control}
        name="day"
        render={({ field }) => (
          <DateTimeField
            label="Date"
            mode="date"
            value={field.value}
            onChange={field.onChange}
            format={formatRideDate}
            timeZoneName={RIDE_TZ}
            minimumDate={now}
            maximumDate={new Date(now.getTime() + 90 * DAY_MS)}
            error={formState.errors.day?.message}
            required
          />
        )}
      />
      {/* Everything below the date field slides when its picker opens or closes (iOS), and
          when "Ride together instead?" appears, instead of jumping by the picker's height. */}
      <Animated.View layout={reflow}>
        <Controller
          control={control}
          name="time"
          render={({ field }) => (
            <DateTimeField
              label={direction === 'to_airport' ? 'Leave campus at' : 'Meet at SAN at'}
              mode="time"
              value={field.value}
              onChange={field.onChange}
              format={formatRideTime}
              timeZoneName={RIDE_TZ}
              error={formState.errors.time?.message}
              required
            />
          )}
        />
      </Animated.View>

      <Animated.View layout={reflow}>
        <Controller
          control={control}
          name="seatsMax"
          render={({ field }) => (
            <View className="min-h-control-md flex-row items-center justify-between">
              <View>
                {/* Always set (the stepper starts at 4), but required all the same: marked to match. */}
                <Text className="type-body-sm font-600 text-ink" aria-hidden>
                  Max riders *
                </Text>
                <Text className="type-body-sm text-ink-muted">Including you</Text>
              </View>
              <SeatStepper
                label="Max riders"
                value={field.value}
                onChange={field.onChange}
                min={Math.max(2, ride?.seatsTaken ?? 1)}
                max={6}
              />
            </View>
          )}
        />
      </Animated.View>

      {nearby.data && nearby.data.length > 0 && (
        // Fades in where it lands; the fields below make room by sliding (reflow).
        <Animated.View entering={fadeIn()} exiting={fadeOut()} layout={reflow}>
          <View className="gap-space-2 rounded-lg bg-sky-soft p-space-4">
            <Text className="type-heading text-ink">Ride together instead?</Text>
            <Text className="type-body-sm text-ink-muted">
              {nearby.data.length === 1 ? 'A ride' : 'These rides'} near that time still{' '}
              {nearby.data.length === 1 ? 'has' : 'have'} seats. Joining saves everyone money.
            </Text>
            {nearby.data.map((ride) => (
              <RideCard
                key={ride.id}
                date={`${formatRideDate(ride.departAt)} · Meet at`}
                time={formatRideTime(ride.departAt)}
                seatsTaken={ride.seatsTaken}
                seatsMax={ride.seatsMax}
                riders={ride.riderNames}
                direction={ride.direction === 'to_campus' ? 'to-campus' : 'to-airport'}
                onPress={() => router.replace({ pathname: '/rides/[rideId]', params: { rideId: ride.id } })}
              />
            ))}
          </View>
        </Animated.View>
      )}

      <Animated.View layout={reflow} style={GROUP_GAP}>
        <Controller
          control={control}
          name="estTotalCostCents"
          render={({ field }) => (
            <TextField
              label="Estimated total fare"
              placeholder="$48"
              hint="Riders see their share."
              error={formState.errors.estTotalCostCents?.message}
              required
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="decimal-pad"
            />
          )}
        />
        <Controller
          control={control}
          name="meetSpot"
          render={({ field }) => (
            <TextField
              label="Meet spot"
              placeholder="Suggest a location"
              hint={direction === 'to_airport' ? 'e.g. Sixth market' : 'e.g. Terminal 2 baggage claim'}
              error={formState.errors.meetSpot?.message}
              required
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              maxLength={80}
              returnKeyType="done"
            />
          )}
        />
        <Controller
          control={control}
          name="notes"
          render={({ field }) => (
            <TextField
              // No asterisk: the only optional field.
              label="Notes"
              placeholder="Luggage, flight number, anything riders should know"
              error={formState.errors.notes?.message}
              value={field.value}
              onChangeText={field.onChange}
              maxLength={280}
              returnKeyType="done"
            />
          )}
        />

        {!editing && (
          <Text className="type-body-sm text-ink-muted">
            Your phone number will be shared with riders who join your ride, so you can find each other.
          </Text>
        )}

        {saving.error && (
          <Text className="type-body-sm text-danger" accessibilityRole="alert">
            {errorMessage(saving.error)}
          </Text>
        )}
        <View className="flex-row gap-space-3 pt-space-2">
          <View className="flex-1">
            <Button variant="ghost" block onPress={() => router.back()}>
              Cancel
            </Button>
          </View>
          <View className="flex-1">
            <Button variant="primary" block loading={saving.isPending} onPress={() => onSubmit()}>
              {editing ? 'Save changes' : 'Post ride'}
            </Button>
          </View>
        </View>
      </Animated.View>
    </KeyboardScrollView>
  );
}
