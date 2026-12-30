import { Host, Switch as NativeSwitch } from '@expo/ui';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ReactNode } from 'react';
import { Pressable, Text, TextInput, View, type TextProps, type TextStyle } from 'react-native';

import { useTheme, type Theme } from '@/theme';

type AndroidIcon = Extract<NonNullable<Extract<SymbolViewProps['name'], object>['android']>, string>;

const sizes = {
  title: { fontSize: 24, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 16 },
  small: { fontSize: 14 },
} satisfies Record<string, TextStyle>;

export function Txt({
  kind = 'body',
  color = 'ink',
  style,
  ...rest
}: TextProps & { kind?: keyof typeof sizes; color?: keyof Theme }) {
  const theme = useTheme();
  return <Text {...rest} style={[sizes[kind], { color: theme[color] }, style]} />;
}

export function Icon({ name, color = 'ink', size = 24 }: { name: AndroidIcon; color?: keyof Theme; size?: number }) {
  const theme = useTheme();
  return (
    <SymbolView name={{ android: name, web: name }} tintColor={theme[color]} size={size} />
  );
}

export function Card({ children, tone = 'card' }: { children: ReactNode; tone?: 'card' | 'warnSoft' | 'accentSoft' }) {
  const theme = useTheme();
  return (
    <View style={{ backgroundColor: theme[tone], borderRadius: 16, padding: 16, gap: 12 }}>
      {children}
    </View>
  );
}

export function Btn({
  label,
  onPress,
  kind = 'plain',
  icon,
  disabled,
  grow,
}: {
  label: string;
  onPress: () => void;
  kind?: 'main' | 'plain' | 'danger';
  icon?: AndroidIcon;
  disabled?: boolean;
  grow?: boolean;
}) {
  const theme = useTheme();
  const color = kind === 'main' ? 'onAccent' : kind === 'danger' ? 'warn' : 'accent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: theme.line }}
      style={{
        minHeight: 48,
        flexGrow: grow ? 1 : 0,
        flexShrink: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 24,
        overflow: 'hidden',
        opacity: disabled ? 0.45 : 1,
        borderWidth: kind === 'main' ? 0 : 1,
        borderColor: kind === 'danger' ? theme.warn : theme.line,
        backgroundColor: kind === 'main' ? theme.accent : theme.card,
      }}>
      {icon && <Icon name={icon} color={color} size={20} />}
      <Txt color={color} style={{ fontWeight: '600', flexShrink: 1, textAlign: 'center' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** One choice out of several. */
export function Choices<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T | null;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => (
        <Chip key={o.value} role="radio" on={o.value === value} label={o.label} onPress={() => onChange(o.value)} />
      ))}
    </View>
  );
}

export function Chip({
  label,
  on,
  onPress,
  role = 'checkbox',
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  role?: 'checkbox' | 'radio';
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={{
        minHeight: 48,
        minWidth: 48,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 14,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: on ? theme.accent : theme.line,
        backgroundColor: on ? theme.accent : theme.card,
      }}>
      <Txt color={on ? 'onAccent' : 'ink'} style={{ fontWeight: on ? '600' : '400' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChange,
  hint,
  error,
  numeric = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  error?: string | null;
  numeric?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Txt style={{ fontWeight: '600' }}>{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        inputMode={numeric ? 'decimal' : 'text'}
        maxLength={numeric ? 12 : 200}
        style={{
          minHeight: 50,
          fontSize: 18,
          color: theme.ink,
          backgroundColor: theme.card,
          borderWidth: 1,
          borderColor: error ? theme.warn : theme.line,
          borderRadius: 12,
          paddingHorizontal: 14,
        }}
      />
      {error ? (
        <Txt kind="small" color="warn" accessibilityLiveRegion="polite">
          {error}
        </Txt>
      ) : hint ? (
        <Txt kind="small" color="muted">
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

export function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: '600' }}>{label}</Txt>
        {hint && (
          <Txt kind="small" color="muted">
            {hint}
          </Txt>
        )}
      </View>
      <View importantForAccessibility="no-hide-descendants">
        <Host matchContents seedColor={theme.accent}>
          <NativeSwitch value={value} onValueChange={onChange} />
        </Host>
      </View>
    </Pressable>
  );
}

/** A label with its value. They wrap onto two lines when the text is large. */
export function Row({ label, value, strong, color = 'ink' }: { label: string; value: string; strong?: boolean; color?: keyof Theme }) {
  return (
    <View accessible style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16 }}>
      <Txt color="muted" style={{ flexShrink: 1 }}>
        {label}
      </Txt>
      <Txt color={color} style={{ fontWeight: strong ? '700' : '500', fontVariant: ['tabular-nums'] }}>
        {value}
      </Txt>
    </View>
  );
}

/** A record in a list that opens when tapped. */
export function ListItem({ title, detail, value, icon, color, onPress }: {
  title: string;
  detail?: string;
  value?: string;
  icon?: AndroidIcon;
  color?: keyof Theme;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      android_ripple={{ color: theme.line }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.line }}>
      {icon && <Icon name={icon} color={color} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: '600' }}>{title}</Txt>
        {!!detail && (
          <Txt kind="small" color="muted">
            {detail}
          </Txt>
        )}
      </View>
      {value && <Txt style={{ fontWeight: '600', fontVariant: ['tabular-nums'], flexShrink: 1 }}>{value}</Txt>}
      <Icon name="chevron_right" color="muted" size={20} />
    </Pressable>
  );
}

/** Steps through months or years. */
export function Stepper({ value, onPrevious, onNext, labels }: {
  value: string;
  onPrevious?: () => void;
  onNext?: () => void;
  labels: { previous: string; next: string };
}) {
  const theme = useTheme();
  const arrow = (name: AndroidIcon, label: string, onPress?: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', opacity: onPress ? 1 : 0.3 }}>
      <Icon name={name} color="accent" />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: theme.line, borderRadius: 12, backgroundColor: theme.card }}>
      {arrow('chevron_left', labels.previous, onPrevious)}
      <Txt accessibilityLiveRegion="polite" style={{ flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '600' }}>
        {value}
      </Txt>
      {arrow('chevron_right', labels.next, onNext)}
    </View>
  );
}
