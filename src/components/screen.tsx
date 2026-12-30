import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';
import { Card, Txt } from './ui';

/** The web preview floats its tab bar over the page. Android does not. */
export const webTabBar = process.env.EXPO_OS === 'web' ? 64 : 0;

/** A scrolling page. `title` is for tabs; pushed screens use the stack header. */
export function Screen({ title, footer, children }: { title?: string; footer?: ReactNode; children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t, saveFailed } = useStore();
  return (
    <KeyboardAvoidingView behavior="padding" enabled={!!footer} style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 16,
          paddingTop: (title ? insets.top + webTabBar : 0) + 16,
          paddingBottom: 32,
          gap: 16,
          width: '100%',
          maxWidth: 640,
          alignSelf: 'center',
        }}>
        {title && (
          <Txt kind="title" accessibilityRole="header">
            {title}
          </Txt>
        )}
        {saveFailed && (
          <Card tone="warnSoft">
            <Txt accessibilityLiveRegion="polite">{t.saveFailed}</Txt>
          </Card>
        )}
        {children}
      </ScrollView>
      {footer && (
        <View
          style={{
            padding: 16,
            paddingBottom: insets.bottom + 12,
            gap: 8,
            borderTopWidth: 1,
            borderTopColor: theme.line,
            backgroundColor: theme.bg,
          }}>
          {footer}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
