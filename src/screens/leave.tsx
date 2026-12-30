import { router } from 'expo-router';

import { Coverage, RatesFooter } from '@/components/notices';
import { Screen } from '@/components/screen';
import { Btn, Card, ListItem, Txt } from '@/components/ui';
import { fmt, formatDate, formatNumber } from '@/lib/i18n';
import { leaveBalance } from '@/lib/pay';
import { useStore, useToday } from '@/lib/store';

export function LeaveScreen() {
  const { state, t } = useStore();
  const b = leaveBalance(state, useToday());
  if (!b || !state.job) return null;
  const date = (d: string) => formatDate(state.lang, d);
  const entries = [...state.leave].sort((x, y) => y.date.localeCompare(x.date));

  const balance = (title: string, section: string, { earned, taken }: { earned: number; taken: number }) => {
    const left = earned - taken;
    return (
      <Card>
        <Txt style={{ fontWeight: '600' }}>{`${title} · ${fmt(t.section, { s: section })}`}</Txt>
        <Txt style={{ fontSize: 24, fontWeight: '700' }}>
          {fmt(left < 0 ? t.daysOver : t.daysLeft, { n: formatNumber(Math.abs(left)) })}
        </Txt>
        <Txt color="muted">{fmt(t.earnedTaken, { a: formatNumber(earned), b: formatNumber(taken) })}</Txt>
      </Card>
    );
  };

  return (
    <Screen title={t.tabLeave}>
      {b.reason ? (
        <Card tone="accentSoft">
          <Txt>{b.reason === 'high' ? t.leaveHigh : t.leavePublic}</Txt>
        </Card>
      ) : (
        <>
          <Coverage />
          <Txt color="muted">{fmt(t.leaveYear, { a: date(b.yearStart), b: date(b.yearEnd) })}</Txt>
          {b.stage !== 'full' && <Txt>{t[`stage_${b.stage}`]}</Txt>}
          {b.stage !== 'notStarted' && b.stage !== 'firstSix' && (
            <>
              {balance(t.leave_annual, '45', b.annual)}
              {balance(t.leave_sick, '46', b.sick)}
              {state.job.partTime && <Txt kind="small" color="muted">{t.stage_part}</Txt>}
              <Txt kind="small" color="muted">{t.sickCarry}</Txt>
            </>
          )}
          {b.vacation && (
            <Card>
              <Txt style={{ fontWeight: '600' }}>{`${t.leave_vacation} · ${fmt(t.section, { s: '47' })}`}</Txt>
              <Txt color="muted">{fmt(t.vacationDue, { d: date(b.vacation.from) })}</Txt>
            </Card>
          )}
        </>
      )}
      <Btn kind="main" icon="add" label={t.addLeave} onPress={() => router.push('/leave-form')} />
      <Card>
        {entries.length === 0 && <Txt color="muted">{t.noLeave}</Txt>}
        {entries.map((l) => (
          <ListItem
            key={l.id}
            title={date(l.date)}
            detail={t[`leave_${l.type}`]}
            value={fmt(t.daysShort, { n: formatNumber(l.days) })}
            onPress={() => router.push({ pathname: '/leave-form', params: { id: l.id } })}
          />
        ))}
      </Card>
      <RatesFooter />
    </Screen>
  );
}
