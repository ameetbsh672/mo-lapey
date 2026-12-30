import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Coverage, RatesFooter } from '@/components/notices';
import { Screen } from '@/components/screen';
import { Btn, Card, ListItem, Txt } from '@/components/ui';
import { shareReport } from '@/lib/files';
import { fmt, formatMoney, formatMonth } from '@/lib/i18n';
import { checkPayslip, differing, totalPay } from '@/lib/pay';
import { useStore } from '@/lib/store';

export function PayslipsScreen() {
  const { state, t } = useStore();
  const [busy, setBusy] = useState(false);
  const slips = [...state.payslips].sort((a, b) => b.month.localeCompare(a.month));

  const share = async () => {
    setBusy(true);
    try {
      await shareReport(t, state);
    } catch {
      Alert.alert(t.failed);
    }
    setBusy(false);
  };

  return (
    <Screen title={t.tabPayslips}>
      <Coverage />
      {slips.length === 0 && (
        <Card>
          <Txt kind="heading">{t.noPayslips}</Txt>
          <Txt color="muted">{t.noPayslipsText}</Txt>
        </Card>
      )}
      <Btn kind="main" icon="add" label={t.addPayslip} onPress={() => router.push('/payslip-form')} />
      {slips.length > 0 && (
        <Card>
          {slips.map((p) => {
            const n = differing(checkPayslip(state, p));
            return (
              <ListItem
                key={p.id}
                icon={n ? 'flag' : 'check_circle'}
                color={n ? 'warn' : 'ok'}
                title={formatMonth(state.lang, p.month)}
                detail={n ? fmt(t.differs, { n }) : t.allMatch}
                value={formatMoney(totalPay(p))}
                onPress={() => router.push({ pathname: '/payslip', params: { id: p.id } })}
              />
            );
          })}
        </Card>
      )}
      {slips.length > 0 && <Btn icon="picture_as_pdf" label={t.exportPdf} disabled={busy} onPress={share} />}
      {slips.length > 0 && <RatesFooter />}
    </Screen>
  );
}
