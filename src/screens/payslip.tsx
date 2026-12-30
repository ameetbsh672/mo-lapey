import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { View } from 'react-native';

import { Coverage, RatesFooter } from '@/components/notices';
import { Screen } from '@/components/screen';
import { Btn, Card, Icon, Row, Txt } from '@/components/ui';
import { confirm } from '@/lib/forms';
import { fmt, formatMoney, formatMonth, formatNumber } from '@/lib/i18n';
import { checkPayslip, differing, drop, needsLook, type Check } from '@/lib/pay';
import { deletePhoto, photoUri } from '@/lib/photos';
import { checkTitle, checkValue, noteText, statusText } from '@/lib/report';
import { useStore } from '@/lib/store';

export function PayslipScreen({ id }: { id?: string }) {
  const { state, t, update } = useStore();
  const slip = state.payslips.find((p) => p.id === id);
  if (!slip) return null;
  const checks = checkPayslip(state, slip);
  const n = differing(checks);

  const remove = () =>
    confirm(t, t.deleteAsk, t.cannotUndo, t.delete, () => {
      router.back();
      update((s) => ({ ...s, payslips: drop(s.payslips, slip.id) }));
      deletePhoto(slip.photo);
    });

  return (
    <>
      <Stack.Screen options={{ title: formatMonth(state.lang, slip.month) }} />
      <Screen>
        <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name={n ? 'flag' : 'check_circle'} color={n ? 'warn' : 'ok'} size={28} />
          <Txt kind="heading" style={{ flex: 1 }}>{n ? fmt(t.differs, { n }) : t.allMatch}</Txt>
        </View>
        <Coverage />
        {checks.map((c) => <CheckCard key={c.key} check={c} />)}
        {slip.photo && (
          <Image
            source={{ uri: photoUri(slip.photo) }}
            accessibilityLabel={t.photo}
            contentFit="contain"
            style={{ width: '100%', aspectRatio: 0.75, borderRadius: 12 }}
          />
        )}
        <RatesFooter />
        <Btn icon="edit" label={t.edit} onPress={() => router.push({ pathname: '/payslip-form', params: { id: slip.id } })} />
        <Btn kind="danger" label={t.delete} onPress={remove} />
      </Screen>
    </>
  );
}

function CheckCard({ check: c }: { check: Check }) {
  const { t } = useStore();
  const look = needsLook(c);
  const color = c.status === 'none' ? 'muted' : look ? 'warn' : 'ok';
  // Equal amounts are not a match when the notes say hours are missing.
  const onlyNotes = look && c.status === 'match';
  return (
    <Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12 }}>
        <Txt kind="heading" accessibilityRole="header" style={{ flexShrink: 1 }}>{checkTitle(t, c)}</Txt>
        {c.section && <Txt kind="small" color="muted">{fmt(t.section, { s: c.section })}</Txt>}
      </View>
      <View style={{ gap: 6 }}>
        <Row label={t.onPayslip} value={checkValue(t, c, c.paid)} />
        {c.expected !== null && <Row label={t[`against_${c.against}`]} value={checkValue(t, c, c.expected)} />}
        {!!c.formula?.hours && (
          <Txt kind="small" color="muted">
            {`${formatNumber(c.formula.hours)} h × ${formatMoney(c.formula.rate)} × ${c.formula.times}`}
          </Txt>
        )}
        {c.diff !== null && <Row label={t.difference} value={checkValue(t, c, c.diff)} strong color={color} />}
      </View>
      {!onlyNotes && <Txt color={color} style={{ fontWeight: '600' }}>{statusText(t, c)}</Txt>}
      {c.notes.map((n) => (
        <Txt key={n.key} kind="small" color={n.key === 'noted' ? 'ink' : 'muted'}>{noteText(t, n)}</Txt>
      ))}
    </Card>
  );
}
