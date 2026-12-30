import { router } from 'expo-router';
import { useState } from 'react';

import { DateField } from '@/components/date-field';
import { Screen } from '@/components/screen';
import { Btn, Choices, Field } from '@/components/ui';
import { confirm, numberError } from '@/lib/forms';
import { drop, newId, OT_TYPES, parseNumber, put, toKey, validDate, type OtType } from '@/lib/pay';
import { useStore } from '@/lib/store';

export function OvertimeForm({ id }: { id?: string }) {
  const { state, t, update } = useStore();
  const old = state.overtime.find((n) => n.id === id);
  const [date, setDate] = useState(old?.date ?? toKey(new Date()));
  const [hours, setHours] = useState(old ? String(old.hours) : '');
  const [type, setType] = useState<OtType>(old?.type ?? 'ot15');
  const [note, setNote] = useState(old?.note ?? '');
  const [tried, setTried] = useState(false);
  const hoursError = numberError(t, hours, 0.25, 24);

  const save = () => {
    setTried(true);
    if (hoursError || !validDate(date)) return;
    const item = { id: old?.id ?? newId(), date, hours: parseNumber(hours)!, type, note: note.trim() };
    update((s) => ({ ...s, overtime: put(s.overtime, item) }));
    router.back();
  };
  const remove = () =>
    confirm(t, t.deleteAsk, t.cannotUndo, t.delete, () => {
      update((s) => ({ ...s, overtime: drop(s.overtime, id!) }));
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
      <DateField label={t.date} value={date} onChange={setDate} error={tried && !validDate(date) ? t.badDate : null} />
      <Field label={t.hours} value={hours} onChange={setHours} error={tried ? hoursError : null} />
      <Choices label={t.type} value={type} onChange={setType} options={OT_TYPES.map((v) => ({ value: v, label: t[`type_${v}`] }))} />
      <Field label={t.note} value={note} onChange={setNote} numeric={false} />
    </Screen>
  );
}
