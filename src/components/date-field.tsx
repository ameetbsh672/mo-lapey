import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { formatDate } from '@/lib/i18n';
import { fromKey, toKey } from '@/lib/pay';
import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';
import { Field, Icon, Txt } from './ui';

/** Shows a date and opens the phone's own picker. Value is "YYYY-MM-DD". */
export function DateField({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string | null }) {
  const theme = useTheme();
  const { state, t } = useStore();
  const [open, setOpen] = useState(false);
  // The native picker does not exist on web, which is only used for previews.
  if (process.env.EXPO_OS === 'web') {
    return <Field label={label} value={value} onChange={onChange} numeric={false} error={error} />;
  }
  const shown = formatDate(state.lang, value);
  return (
    <View style={{ gap: 6 }}>
      <Txt style={{ fontWeight: '600' }}>{label}</Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown}`}
        onPress={() => setOpen(true)}
        style={{
          minHeight: 50,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          backgroundColor: theme.card,
          borderWidth: 1,
          borderColor: error ? theme.warn : theme.line,
          borderRadius: 12,
          paddingHorizontal: 14,
        }}>
        <Txt style={{ fontSize: 18, flexShrink: 1 }}>{shown}</Txt>
        <Icon name="calendar_today" color="accent" size={20} />
      </Pressable>
      {!!error && (
        <Txt kind="small" color="warn" accessibilityLiveRegion="polite">
          {error}
        </Txt>
      )}
      {open && (
        <DateTimePicker
          value={fromKey(value)}
          mode="date"
          presentation="dialog"
          accentColor={theme.accent}
          positiveButton={{ label: 'OK' }}
          negativeButton={{ label: t.cancel }}
          onValueChange={(_, picked) => {
            setOpen(false);
            onChange(toKey(picked));
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </View>
  );
}
