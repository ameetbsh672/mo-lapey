import { NativeTabs } from 'expo-router/native-tabs';

import { useStore } from '@/lib/store';
import { useTheme } from '@/theme';

export default function TabsLayout() {
  const theme = useTheme();
  const { t } = useStore();
  return (
    <NativeTabs
      backgroundColor={theme.card}
      indicatorColor={theme.accentSoft}
      iconColor={{ default: theme.muted, selected: theme.accent }}
      labelStyle={{ default: { color: theme.muted }, selected: { color: theme.ink } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t.tabPayslips}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="receipt_long" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="overtime">
        <NativeTabs.Trigger.Label>{t.tabOvertime}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="more_time" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="leave">
        <NativeTabs.Trigger.Label>{t.tabLeave}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="event_available" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="bonus">
        <NativeTabs.Trigger.Label>{t.tabBonus}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="redeem" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>{t.tabSettings}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
