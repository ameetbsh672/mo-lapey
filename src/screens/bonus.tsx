import { useState } from 'react';

import { Coverage, RatesFooter } from '@/components/notices';
import { Screen } from '@/components/screen';
import { Card, Row, Stepper, Txt } from '@/components/ui';
import { fmt, formatDate, formatMoney } from '@/lib/i18n';
import { bonusFor } from '@/lib/pay';
import { useStore, useToday } from '@/lib/store';

export function BonusScreen() {
  const { state, t } = useStore();
  const thisYear = Number(useToday().slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const b = bonusFor(state, year);
  if (!b) return null;
  const date = (d: string) => formatDate(state.lang, d);
  return (
    <Screen title={fmt(t.bonusTitle, { y: year })}>
      <Stepper
        value={String(year)}
        labels={{ previous: t.previous, next: t.next }}
        onPrevious={() => setYear(year - 1)}
        onNext={year < thisYear ? () => setYear(year + 1) : undefined}
      />
      {b.reason ? (
        <Card tone="accentSoft">
          <Txt>{fmt(t[`bonus_${b.reason}`], { y: year })}</Txt>
        </Card>
      ) : (
        <>
          <Coverage />
          <Card>
            <Txt color="muted">{t.projected}</Txt>
            <Txt style={{ fontSize: 28, fontWeight: '800' }}>{formatMoney(b.projected)}</Txt>
            {b.entered < b.expected && <Txt kind="small" color="muted">{t.projectedHint}</Txt>}
            <Row label={t.soFar} value={formatMoney(b.soFar)} />
            <Txt kind="small" color="muted">{fmt(t.payslipsEntered, { a: b.entered, b: b.expected })}</Txt>
            {b.paid > 0 && <Row label={t.bonusOnPayslips} value={formatMoney(b.paid)} />}
          </Card>
          <Card>
            {b.firstDue && <Row label={t.firstPart} value={date(b.firstDue)} />}
            <Row label={b.firstDue ? t.secondPart : t.allBy} value={date(b.lastDue)} />
          </Card>
        </>
      )}
      <Txt color="muted">{t.bonusRule}</Txt>
      <RatesFooter />
    </Screen>
  );
}
