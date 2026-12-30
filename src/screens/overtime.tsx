import { router } from 'expo-router';

import { Screen } from '@/components/screen';
import { Btn, Card, ListItem, Txt } from '@/components/ui';
import { formatDate, formatMonth, formatNumber } from '@/lib/i18n';
import { monthOf } from '@/lib/pay';
import { useStore } from '@/lib/store';

export function OvertimeScreen() {
  const { state, t } = useStore();
  const notes = [...state.overtime].sort((a, b) => b.date.localeCompare(a.date));
  const months = [...new Set(notes.map((n) => monthOf(n.date)))];
  return (
    <Screen title={t.tabOvertime}>
      {notes.length === 0 && (
        <Card>
          <Txt kind="heading">{t.noOvertime}</Txt>
          <Txt color="muted">{t.noOvertimeText}</Txt>
        </Card>
      )}
      <Btn kind="main" icon="add" label={t.addOvertime} onPress={() => router.push('/overtime-form')} />
      {months.map((month) => {
        const own = notes.filter((n) => monthOf(n.date) === month);
        return (
          <Card key={month}>
            <Txt kind="heading" accessibilityRole="header">
              {`${formatMonth(state.lang, month)} · ${formatNumber(own.reduce((sum, n) => sum + n.hours, 0))} h`}
            </Txt>
            {own.map((n) => (
              <ListItem
                key={n.id}
                title={formatDate(state.lang, n.date)}
                detail={[t[`type_${n.type}`], n.note].filter(Boolean).join(' · ')}
                value={`${formatNumber(n.hours)} h`}
                onPress={() => router.push({ pathname: '/overtime-form', params: { id: n.id } })}
              />
            ))}
          </Card>
        );
      })}
    </Screen>
  );
}
