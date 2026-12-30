import { router, Stack } from 'expo-router';
import { useState } from 'react';

import { DateField } from '@/components/date-field';
import { Screen } from '@/components/screen';
import { Btn, Field } from '@/components/ui';
import { confirm, moneyError } from '@/lib/forms';
import { moneyText } from '@/lib/i18n';
import { drop, newId, parseMoney, put, toKey, validDate } from '@/lib/pay';
import { MINIMUM_WAGES } from '@/lib/rules';
import { useStore } from '@/lib/store';

/** A dated amount: the worker's own basic pay, or a newer national minimum wage. */
export function RateForm({ id, kind }: { id?: string; kind: 'pay' | 'wage' }) {
  const { state, t, update } = useStore();
  const pay = kind === 'pay' ? state.payRates.find((r) => r.id === id) : undefined;
  const wage = kind === 'wage' ? state.wages.find((r) => r.id === id) : undefined;
  const old = pay ?? wage;
  const [amount, setAmount] = useState(pay ? moneyText(pay.basicCents) : wage ? moneyText(wage.cents) : '');
  const [date, setDate] = useState(old?.effectiveDate ?? toKey(new Date()));
  const [source, setSource] = useState(wage?.source ?? '');
  const [tried, setTried] = useState(false);

  const others = (kind === 'pay' ? state.payRates : [...MINIMUM_WAGES, ...state.wages]).filter((r) => r.id !== id);
  const amountError = moneyError(t, amount) ?? (parseMoney(amount) ? null : t.badMoney);
  const dateError = !validDate(date) ? t.badDate : others.some((r) => r.effectiveDate === date) ? t.rateTaken : null;

  const save = () => {
    setTried(true);
    if (amountError || dateError) return;
    const cents = parseMoney(amount)!;
    const key = old?.id ?? newId();
    update((s) =>
      kind === 'pay'
        ? { ...s, payRates: put(s.payRates, { id: key, basicCents: cents, effectiveDate: date }) }
        : { ...s, wages: put(s.wages, { id: key, cents, effectiveDate: date, source: source.trim() }) },
    );
    router.back();
  };
  const remove = () =>
    confirm(t, t.deleteAsk, t.cannotUndo, t.delete, () => {
      update((s) => (kind === 'pay' ? { ...s, payRates: drop(s.payRates, id!) } : { ...s, wages: drop(s.wages, id!) }));
      router.back();
    });
  // Every comparison needs at least one basic pay.
  const canDelete = !!old && (kind === 'wage' || state.payRates.length > 1);

  return (
    <>
      <Stack.Screen options={{ title: kind === 'pay' ? t.payChange : t.wages }} />
      <Screen
        footer={
          <>
            <Btn kind="main" label={t.save} onPress={save} />
            {canDelete && <Btn kind="danger" label={t.delete} onPress={remove} />}
          </>
        }>
        <Field label={kind === 'pay' ? t.basicPay : t.amount} value={amount} onChange={setAmount} error={tried ? amountError : null} />
        <DateField label={t.from} value={date} onChange={setDate} error={tried ? dateError : null} />
        {kind === 'wage' && <Field label={t.source} value={source} onChange={setSource} numeric={false} />}
      </Screen>
    </>
  );
}
