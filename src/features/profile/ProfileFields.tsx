import { Text, View } from 'react-native';

import { Menu, TextField } from '@/ui';

import { HEARD_FROM, type HeardFrom } from './profile.schemas';

// Fields shared by onboarding and Edit profile. Plain value/onChange props, so each form keeps
// its own react-hook-form setup and these stay simple.

const HEARD_FROM_LABELS: Record<HeardFrom, string> = {
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  friend: 'A friend',
  flyer: 'A flyer',
  org: 'A student org',
  other: 'Somewhere else',
};

/** Onboarding only. Tapping the chosen answer again clears it, since the question is optional. */
export function HeardFromField({
  value,
  onChange,
}: {
  value: HeardFrom | null;
  onChange: (v: HeardFrom | null) => void;
}) {
  const active = value ? HEARD_FROM.indexOf(value) : undefined;
  return (
    <View className="gap-space-2">
      <Text className="type-label text-ink-muted">How did you hear about FlyTag? (optional)</Text>
      <Menu
        label="How did you hear about FlyTag?"
        items={HEARD_FROM.map((h) => ({ label: HEARD_FROM_LABELS[h] }))}
        active={active}
        onSelect={(i) => onChange(i === active ? null : HEARD_FROM[i])}
      />
    </View>
  );
}

type PhoneProps = {
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error?: string;
};

/** Required. Always shared with co-riders (get_rider_contact), never with anyone else. */
export function PhoneField({ value, onChange, onBlur, error }: PhoneProps) {
  return (
    <TextField
      label="Phone"
      placeholder="858 555 0100"
      hint="Only shared with people in an active ride with you, so you can find each other."
      error={error}
      value={value}
      onChangeText={onChange}
      onBlur={onBlur}
      keyboardType="phone-pad"
      autoComplete="tel"
      textContentType="telephoneNumber"
    />
  );
}
