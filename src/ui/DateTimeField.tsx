import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useThemeMode } from '@/theme/useThemeMode';

import { Icon } from './Icon';
import { fadeIn, fadeOut } from './motion';
import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  /** null = nothing picked yet: the field shows a --/--/---- style placeholder. */
  value: Date | null;
  /** null when the field is cleared. Only the web version can clear; same type so both files match. */
  onChange: (value: Date | null) => void;
  mode: 'date' | 'time';
  /** How the value reads in the field, e.g. "Tue 3/18" or "11:00 AM". */
  format: (value: Date) => string;
  /** IANA zone the picker shows. FlyTag passes America/Los_Angeles so it matches the app. */
  timeZoneName?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  error?: string;
  /** Adds " *" to the label (and "required" for screen readers). */
  required?: boolean;
};

/** What an empty field shows, in the shape of the value to come. */
export const DATE_TIME_PLACEHOLDER = { date: '--/--/----', time: '--:-- --' } as const;

/**
 * A TextField-looking button that opens the native picker (§8.5). Android shows its system
 * dialog; iOS expands a spinner under the field (tap the field again to close it). An empty
 * field opens on today / now.
 */
export function DateTimeField({
  label,
  value,
  onChange,
  mode,
  format,
  timeZoneName,
  minimumDate,
  maximumDate,
  error,
  required = false,
}: Props) {
  const { theme } = useThemeMode();
  const [open, setOpen] = useState(false);
  const shown = value ? format(value) : DATE_TIME_PLACEHOLDER[mode];
  // The pickers need somewhere to start. Never earlier than the minimum, or it'd open on a
  // greyed-out day.
  const start = value ?? (minimumDate && minimumDate > new Date() ? minimumDate : new Date());

  const onPress = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: start,
        mode,
        timeZoneName,
        minimumDate,
        maximumDate,
        is24Hour: false,
        onValueChange: (_e, picked) => onChange(picked),
      });
    } else {
      // The iOS spinner only reports a change when it's turned, so opening an empty field fills
      // in what it shows; otherwise accepting the first option would leave the field blank.
      if (!open && !value) onChange(start);
      setOpen((o) => !o);
    }
  };

  const border = error ? 'border-danger' : open ? 'border-sky-deep' : 'border-line-strong';

  return (
    <View className="gap-[6px]">
      <Text className="type-body-sm font-600 text-ink" aria-hidden>
        {label}
        {required && ' *'}
      </Text>
      <PressableScale
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}${required ? ', required' : ''}, ${value ? shown : 'not set'}`}
        accessibilityHint={error ?? `Opens the ${mode} picker`}
        accessibilityState={{ expanded: Platform.OS === 'ios' ? open : undefined }}
      >
        <View
          className={`h-control-md flex-row items-center justify-between rounded-pill border-[1.5px] bg-surface px-space-5 ${border}`}
        >
          <Text className={`type-body ${value ? 'text-ink' : 'text-ink-muted'}`}>{shown}</Text>
          {mode === 'time' && <Icon name="clock" size={20} className="text-ink-muted" />}
        </View>
      </PressableScale>
      {open && Platform.OS === 'ios' && (
        // The spinner is ~200pt tall: fading it in keeps it from slamming open. The fields below
        // slide to make room on their own (the form gives them a layout transition).
        <Animated.View entering={fadeIn(200)} exiting={fadeOut(120)}>
          <DateTimePicker
            value={start}
            mode={mode}
            display="spinner"
            timeZoneName={timeZoneName}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            minuteInterval={5}
            themeVariant={theme}
            onValueChange={(_e, picked) => onChange(picked)}
          />
        </Animated.View>
      )}
      {error && <Text className="pl-space-5 font-400 text-[13px] leading-[16px] text-danger">{error}</Text>}
    </View>
  );
}
