import { router } from 'expo-router';
import { useState } from 'react';

import { DateField } from '@/components/date-field';
import { Screen } from '@/components/screen';
import { Btn, Choices, Field } from '@/components/ui';
import { confirm, numberError } from '@/lib/forms';
import { drop, LEAVE_TYPES, newId, parseNumber, put, toKey, validDate, type LeaveType } from '@/lib/pay';
import { useStore } from '@/lib/store';

export function LeaveForm({ id }: { id?: string }) {
  const { state, t, update } = useStore();
  const old = state.leave.find((l) => l.id === id);
  const [date, setDate] = useState(old?.date ?? toKey(new Date()));
  const [days, setDays] = useState(old ? String(old.days) : '1');
  const [type, setType] = useState<LeaveType>(old?.type ?? 'annual');
  const [tried, setTried] = useState(false);
  const daysError = numberError(t, days, 0.1, 200);

  const save = () => {
    setTried(true);
    if (daysError || !validDate(date)) return;
    const item = { id: old?.id ?? newId(), date, type, days: parseNumber(days)! };
    update((s) => ({ ...s, leave: put(s.leave, item) }));
    router.back();
  };
  const remove = () =>
    confirm(t, t.deleteAsk, t.cannotUndo, t.delete, () => {
      update((s) => ({ ...s, leave: drop(s.leave, id!) }));
      router.back();
    });

  return (
    <Screen
      footer={
        <>
          <Btn kind="main" label={t.save} onPress={save} />
          {old && <Btn kind="danger" label={t.delete} onPress={remove} />}
        </>
      }>
      <Choices label={t.type} value={type} onChange={setType} options={LEAVE_TYPES.map((v) => ({ value: v, label: t[`leave_${v}`] }))} />
      <DateField label={t.date} value={date} onChange={setDate} error={tried && !validDate(date) ? t.badDate : null} />
      <Field label={t.days} value={days} onChange={setDays} error={tried ? daysError : null} />
    </Screen>
  );
}
