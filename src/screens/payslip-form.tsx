import { Image } from 'expo-image';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Btn, Card, Choices, Field, Stepper, Txt } from '@/components/ui';
import { moneyError, numberError, useLeaveGuard } from '@/lib/forms';
import { formatMoney, formatMonth, moneyText } from '@/lib/i18n';
import {
  addMonth, basicOn, EXTRA_TYPES, monthEnd, monthOf, newId, OT_TYPES, parseMoney, parseNumber, put, toKey,
  type ExtraType, type LineType, type OtType, type Payslip, type PayslipLine, type State,
} from '@/lib/pay';
import { deletePhoto, keepPhoto, photosSupported, photoUri, takePhoto } from '@/lib/photos';
import { useStore } from '@/lib/store';

type Extra = { id: string; type: ExtraType; label: string; amount: string };
const isExtra = (l: PayslipLine): l is PayslipLine & { type: ExtraType } => (EXTRA_TYPES as readonly LineType[]).includes(l.type);

/** The latest month without a payslip. */
function freeMonth(s: State) {
  let month = monthOf(toKey(new Date()));
  while (s.payslips.some((p) => p.month === month)) month = addMonth(month, -1);
  return month;
}

function initialForm(s: State, old?: Payslip) {
  const line = (type: LineType) => old?.lines.find((l) => l.type === type);
  const amount = (type: LineType) => (line(type) ? moneyText(line(type)!.cents) : '');
  const text = (n?: number | null) => (n === null || n === undefined ? '' : String(n));
  const overtime = (type: OtType) => ({ hours: text(line(type)?.hours), amount: amount(type) });
  return {
    month: old?.month ?? freeMonth(s),
    basic: amount('basic'),
    ot15: overtime('ot15'),
    ot2: overtime('ot2'),
    ot3: overtime('ot3'),
    extras: (old?.lines ?? []).filter(isExtra).map((l): Extra => ({ id: newId(), type: l.type, label: l.label, amount: moneyText(l.cents) })),
    bonus: amount('bonus'),
    net: amount('net'),
    daysPresent: text(old?.daysPresent),
    leaveTaken: text(old?.leaveTaken),
    leaveAccumulated: text(old?.leaveAccumulated),
    /** A photo not yet copied into the app has isNew. */
    photo: old?.photo ? { value: old.photo, isNew: false } : null,
  };
}
type Form = ReturnType<typeof initialForm>;

export function PayslipForm({ id }: { id?: string }) {
  const { state, t, update } = useStore();
  const old = state.payslips.find((p) => p.id === id);
  const [initial] = useState(() => initialForm(state, old));
  const [form, setForm] = useState<Omit<Form, 'photo'> & { photo: { value: string; isNew: boolean } | null }>(initial);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const leave = useLeaveGuard(t, JSON.stringify(form) !== JSON.stringify(initial));

  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));
  const setExtra = (key: string, change: Partial<Extra>) =>
    setForm((f) => ({ ...f, extras: f.extras.map((x) => (x.id === key ? { ...x, ...change } : x)) }));

  const agreed = basicOn(state, monthEnd(form.month));
  const taken = state.payslips.some((p) => p.month === form.month && p.id !== id);
  const otErrors = (type: OtType) => {
    const { hours, amount } = form[type];
    return {
      hours: numberError(t, hours, 0, 400, true),
      amount: hours.trim() && !amount.trim() ? t.needAmount : moneyError(t, amount, true),
    };
  };
  const errors = {
    basic: moneyError(t, form.basic),
    bonus: moneyError(t, form.bonus, true),
    net: moneyError(t, form.net, true),
    daysPresent: numberError(t, form.daysPresent, 0, 31, true),
    leaveTaken: numberError(t, form.leaveTaken, 0, 31, true),
    leaveAccumulated: numberError(t, form.leaveAccumulated, 0, 999, true),
  };
  const valid =
    !taken &&
    !Object.values(errors).some(Boolean) &&
    !OT_TYPES.some((k) => Object.values(otErrors(k)).some(Boolean)) &&
    !form.extras.some((x) => moneyError(t, x.amount));
  const show = (e: string | null) => (tried ? e : null);

  const addPhoto = async (from: 'camera' | 'library') => {
    try {
      const uri = await takePhoto(from);
      if (uri === 'refused') Alert.alert(t.cameraRefused);
      else if (uri) set({ photo: { value: uri, isNew: true } });
    } catch {
      Alert.alert(t.failed);
    }
  };

  const save = async () => {
    setTried(true);
    if (!valid || busy) return;
    setBusy(true);
    let photo: string | null;
    try {
      photo = form.photo?.isNew ? await keepPhoto(form.photo.value) : (form.photo?.value ?? null);
    } catch {
      setBusy(false);
      Alert.alert(t.failed);
      return;
    }
    const lines: PayslipLine[] = [];
    const add = (type: LineType, amount: string, label = '', hours: number | null = null) => {
      const cents = parseMoney(amount);
      if (cents !== null) lines.push({ type, label, hours, cents });
    };
    add('basic', form.basic);
    for (const k of OT_TYPES) add(k, form[k].amount, '', parseNumber(form[k].hours));
    for (const x of form.extras) add(x.type, x.amount, x.label.trim());
    add('bonus', form.bonus);
    add('net', form.net);
    const slip: Payslip = {
      id: old?.id ?? newId(),
      month: form.month,
      photo,
      daysPresent: parseNumber(form.daysPresent),
      leaveTaken: parseNumber(form.leaveTaken),
      leaveAccumulated: parseNumber(form.leaveAccumulated),
      lines,
    };
    update((s) => ({ ...s, payslips: put(s.payslips, slip) }));
    if (old && old.photo !== photo) deletePhoto(old.photo);
    leave(old ? undefined : { pathname: '/payslip', params: { id: slip.id } });
  };

  const half = (label: string, value: string, onChange: (v: string) => void, error: string | null) => (
    <View style={{ flexGrow: 1, flexBasis: 130 }}>
      <Field label={label} value={value} onChange={onChange} error={show(error)} />
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: old ? t.editPayslip : t.newPayslip }} />
      <Screen
        footer={
          <>
            {tried && !valid && <Txt kind="small" color="warn">{taken ? t.monthTaken : t.check}</Txt>}
            <Btn kind="main" label={t.save} disabled={busy} onPress={save} />
          </>
        }>
        <View style={{ gap: 6 }}>
          <Stepper
            value={formatMonth(state.lang, form.month)}
            labels={{ previous: t.previous, next: t.next }}
            onPrevious={() => set({ month: addMonth(form.month, -1) })}
            onNext={form.month < monthOf(toKey(new Date())) ? () => set({ month: addMonth(form.month, 1) }) : undefined}
          />
          {taken && <Txt kind="small" color="warn">{t.monthTaken}</Txt>}
        </View>
        <Txt color="muted">{t.leaveBlank}</Txt>
        <Field
          label={t.basicPay}
          value={form.basic}
          onChange={(basic) => set({ basic })}
          hint={agreed === null ? undefined : `${t.against_agreed}: ${formatMoney(agreed)}`}
          error={show(errors.basic)}
        />

        <Txt kind="heading" accessibilityRole="header">{t.overtimeTitle}</Txt>
        {OT_TYPES.map((k) => (
          <Card key={k}>
            <Txt style={{ fontWeight: '600' }}>{t[k]}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {half(t.hours, form[k].hours, (hours) => set({ [k]: { ...form[k], hours } }), otErrors(k).hours)}
              {half(t.amount, form[k].amount, (amount) => set({ [k]: { ...form[k], amount } }), otErrors(k).amount)}
            </View>
          </Card>
        ))}

        <Txt kind="heading" accessibilityRole="header">{t.extraTitle}</Txt>
        {form.extras.map((x) => (
          <Card key={x.id}>
            <Choices
              label={t.type}
              value={x.type}
              onChange={(type) => setExtra(x.id, { type })}
              options={EXTRA_TYPES.map((v) => ({ value: v, label: t[v] }))}
            />
            <Txt kind="small" color="muted">{t[`${x.type}Hint`]}</Txt>
            <Field label={t.lineName} value={x.label} onChange={(label) => setExtra(x.id, { label })} numeric={false} />
            <Field label={t.amount} value={x.amount} onChange={(amount) => setExtra(x.id, { amount })} error={show(moneyError(t, x.amount))} />
            <Btn kind="danger" label={t.removeLine} onPress={() => set({ extras: form.extras.filter((y) => y.id !== x.id) })} />
          </Card>
        ))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(['allowance', 'deduction', 'workpay'] as const).map((type) => (
            <Btn key={type} icon="add" label={t[type]} onPress={() => set({ extras: [...form.extras, { id: newId(), type, label: '', amount: '' }] })} />
          ))}
        </View>

        <Txt kind="heading" accessibilityRole="header">{t.restTitle}</Txt>
        <Field label={t.net} value={form.net} onChange={(net) => set({ net })} error={show(errors.net)} />
        <Field label={t.bonusPaid} value={form.bonus} onChange={(bonus) => set({ bonus })} error={show(errors.bonus)} />
        <Field label={t.daysPresent} value={form.daysPresent} onChange={(daysPresent) => set({ daysPresent })} error={show(errors.daysPresent)} />
        <Field label={t.leaveTaken} value={form.leaveTaken} onChange={(leaveTaken) => set({ leaveTaken })} error={show(errors.leaveTaken)} />
        <Field label={t.leaveAccumulated} value={form.leaveAccumulated} onChange={(leaveAccumulated) => set({ leaveAccumulated })} error={show(errors.leaveAccumulated)} />

        {photosSupported && (
          <Card>
            <Txt style={{ fontWeight: '600' }}>{t.photo}</Txt>
            {form.photo && (
              <Image
                source={{ uri: form.photo.isNew ? form.photo.value : photoUri(form.photo.value) }}
                accessibilityLabel={t.photo}
                contentFit="contain"
                style={{ width: '100%', aspectRatio: 1 }}
              />
            )}
            <Btn icon="photo_camera" label={t.takePhoto} onPress={() => addPhoto('camera')} />
            <Btn icon="photo_library" label={t.choosePhoto} onPress={() => addPhoto('library')} />
            {form.photo && <Btn kind="danger" label={t.removePhoto} onPress={() => set({ photo: null })} />}
          </Card>
        )}
      </Screen>
    </>
  );
}
