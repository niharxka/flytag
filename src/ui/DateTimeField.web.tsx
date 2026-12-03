import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { Text, View } from 'react-native';

import { radius, size, spacing } from '@/theme/tokens';
import { useThemeColors, useThemeMode } from '@/theme/useThemeMode';

// Web version of DateTimeField (Metro picks *.web.tsx for the browser build). The native picker
// has no web support, so this uses the browser's own <input type="date|time">, which shows
// a proper picker on phones and laptops alike. Same props and contract as the native file.

type Props = {
  label: string;
  value: Date | null;
  /** null when the field is cleared (web only: the browser's Clear / Reset). */
  onChange: (value: Date | null) => void;
  mode: 'date' | 'time';
  format: (value: Date) => string;
  timeZoneName?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  error?: string;
  /** Adds " *" to the label (and "required" for screen readers). */
  required?: boolean;
};

const LOCAL_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
// Same as DATE_TIME_PLACEHOLDER in the native file (imported files differ per platform).
const PLACEHOLDER = { date: '--/--/----', time: '--:-- --' } as const;

export function DateTimeField({
  label,
  value,
  onChange,
  mode,
  timeZoneName,
  minimumDate,
  maximumDate,
  error,
  required = false,
}: Props) {
  const c = useThemeColors();
  const { theme } = useThemeMode();
  const tz = timeZoneName ?? LOCAL_TZ;
  // The input speaks wall-clock strings ("2026-03-18", "11:00") in the ride's time zone.
  const pattern = mode === 'date' ? 'yyyy-MM-dd' : 'HH:mm';
  const toInput = (d: Date) => formatInTimeZone(d, tz, pattern);

  const handle = (raw: string) => {
    // The browser's Clear / Reset sends an empty string. Pass that on as "no value", or the field
    // (which always shows what the form holds) snaps straight back to the old date.
    if (!raw) {
      onChange(null);
      return;
    }
    // Hand back an instant whose wall-clock day (or time) in `tz` is what was picked. Noon for
    // dates, so no time zone shift can roll it into another day.
    const day = mode === 'date' ? raw : formatInTimeZone(value ?? new Date(), tz, 'yyyy-MM-dd');
    const time = mode === 'date' ? '12:00' : raw;
    onChange(fromZonedTime(`${day}T${time}:00`, tz));
  };

  return (
    <View className="gap-[6px]">
      <Text className="type-body-sm font-600 text-ink" aria-hidden>
        {label}
        {required && ' *'}
      </Text>
      {/* Browsers draw an empty date/time input their own way (blank on iPhone Safari), so an
          empty field gets our placeholder on top; taps go through it to the input. */}
      <View>
        <input
          type={mode}
          aria-label={required ? `${label}, required` : label}
          aria-required={required}
          aria-invalid={Boolean(error)}
          value={value ? toInput(value) : ''}
          min={mode === 'date' && minimumDate ? toInput(minimumDate) : undefined}
          max={mode === 'date' && maximumDate ? toInput(maximumDate) : undefined}
          step={mode === 'time' ? 300 : undefined}
          onChange={(e) => handle(e.target.value)}
          style={{
            // Same box as TextField (h-control-md, pill, px-space-5). iPhone Safari gives date and
            // time inputs their own look with a minimum width that ignores ours, so they spilled
            // off the screen; appearance: none hands the sizing back to us.
            appearance: 'none',
            WebkitAppearance: 'none',
            display: 'block',
            minWidth: 0,
            margin: 0,
            height: size.controlMd,
            lineHeight: `${size.controlMd}px`,
            borderRadius: radius.pill,
            border: `1.5px solid ${error ? c.danger : c.lineStrong}`,
            padding: `0 ${spacing.space5}px`,
            textAlign: 'left',
            background: c.surface,
            color: c.ink,
            fontFamily: 'OpenSauceOne-Regular',
            fontSize: 16,
            // The browser's picker popup follows the app's theme, not the computer's.
            colorScheme: theme,
            // Hide the browser's own empty-state text under our placeholder.
            ...(value ? null : { color: 'transparent' }),
            width: '100%',
            boxSizing: 'border-box',
          }}
        />
        {!value && (
          <View pointerEvents="none" className="absolute inset-0 justify-center px-space-5">
            <Text className="type-body text-ink-muted">{PLACEHOLDER[mode]}</Text>
          </View>
        )}
      </View>
      {error && <Text className="pl-space-5 font-400 text-[13px] leading-[16px] text-danger">{error}</Text>}
    </View>
  );
}
