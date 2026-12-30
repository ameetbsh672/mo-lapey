import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { moneyError, numberError, useLeaveGuard } from '@/lib/forms';
import { newId, parseMoney, parseNumber, toKey, validDate, type Job } from '@/lib/pay';
import { SECTORS } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { DateField } from './date-field';
import { LanguageChoice } from './language-choice';
import { Screen } from './screen';
import { Btn, Choices, Field, Toggle, Txt } from './ui';

const fresh = (): Job => ({
  employer: '', startDate: toKey(new Date()), endDate: null, endReason: 'ended', weekType: 5, partTime: false,
  partDays: 3, partHours: 6, role: 'standard', employerType: 'private', sector: 'unsure', agreement: 'unsure',
  migrant: false, fullAttendance: true, includedOvertime: 0, includedHoliday: 0,
});
const textOf = (j: Job) => ({
  basic: '',
  days: String(j.partDays),
  hours: String(j.partHours),
  overtime: String(j.includedOvertime),
  holiday: String(j.includedHoliday),
});

/** First-run setup, and later editing of the same answers. */
export function JobForm({ first }: { first: boolean }) {
  const { state, t, update } = useStore();
  const [initial] = useState(() => state.job ?? fresh());
  const [job, setJob] = useState(initial);
  const [text, setText] = useState(() => textOf(initial));
  const [allIn, setAllIn] = useState(initial.includedOvertime > 0 || initial.includedHoliday > 0);
  const [tried, setTried] = useState(false);
  const dirty = !first && JSON.stringify([job, text]) !== JSON.stringify([initial, textOf(initial)]);
  const leave = useLeaveGuard(t, dirty);

  const set = (change: Partial<Job>) => setJob((j) => ({ ...j, ...change }));
  const type = (k: keyof typeof text) => (v: string) => setText((x) => ({ ...x, [k]: v }));

  const errors = {
    start: validDate(job.startDate) ? null : t.badDate,
    basic: first ? moneyError(t, text.basic) ?? (parseMoney(text.basic) ? null : t.badMoney) : null,
    days: job.partTime ? numberError(t, text.days, 0.5, 7) : null,
    hours: job.partTime ? numberError(t, text.hours, 0.5, 24) : null,
    overtime: allIn ? numberError(t, text.overtime, 0, 300) : null,
    holiday: allIn ? numberError(t, text.holiday, 0, 300) : null,
    end: job.endDate === null ? null : !validDate(job.endDate) ? t.badDate : job.endDate < job.startDate ? t.endBeforeStart : null,
  };
  const show = (e: string | null) => (tried ? e : null);

  const save = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    const next: Job = {
      ...job,
      employer: job.employer.trim(),
      partDays: job.partTime ? parseNumber(text.days)! : job.partDays,
      partHours: job.partTime ? parseNumber(text.hours)! : job.partHours,
      includedOvertime: allIn ? parseNumber(text.overtime)! : 0,
      includedHoliday: allIn ? parseNumber(text.holiday)! : 0,
    };
    update((s) => ({
      ...s,
      job: next,
      payRates: first ? [{ id: newId(), basicCents: parseMoney(text.basic)!, effectiveDate: next.startDate }] : s.payRates,
    }));
    // On first run, having a job swaps this screen for the tabs (see the guards in _layout).
    if (!first) leave();
  };

  return (
    <Screen footer={<Btn kind="main" label={first ? t.start : t.save} onPress={save} />}>
      {first && (
        <>
          <LanguageChoice />
          <Txt color="muted">{t.welcomeText}</Txt>
        </>
      )}
      <Field label={t.employer} value={job.employer} onChange={(employer) => set({ employer })} numeric={false} />
      <DateField label={t.startDate} value={job.startDate} onChange={(startDate) => set({ startDate })} error={show(errors.start)} />
      {first && <Field label={t.basicPay} value={text.basic} onChange={type('basic')} hint={t.basicPayHint} error={show(errors.basic)} />}

      <Group label={t.hoursType}>
        <Choices
          label={t.hoursType}
          value={job.partTime ? 'part' : 'full'}
          onChange={(v) => set({ partTime: v === 'part' })}
          options={[{ value: 'full', label: t.fullTime }, { value: 'part', label: t.partTime }]}
        />
      </Group>
      {job.partTime && (
        <>
          <Field label={t.partDays} value={text.days} onChange={type('days')} error={show(errors.days)} />
          <Field label={t.partHours} value={text.hours} onChange={type('hours')} error={show(errors.hours)} />
        </>
      )}
      <Group label={t.weekType}>
        <Choices
          label={t.weekType}
          value={job.weekType}
          onChange={(weekType) => set({ weekType })}
          options={[{ value: 5, label: t.week5 }, { value: 6, label: t.week6 }]}
        />
      </Group>
      {!job.partTime && (
        <Toggle label={t.garde} hint={t.gardeHint} value={job.role === 'garde'} onChange={(v) => set({ role: v ? 'garde' : 'standard' })} />
      )}

      <Txt kind="heading" accessibilityRole="header">{t.coverageTitle}</Txt>
      <Group label={t.employerType}>
        <Choices
          label={t.employerType}
          value={job.employerType}
          onChange={(employerType) => set({ employerType })}
          options={[{ value: 'private', label: t.private }, { value: 'public', label: t.public }]}
        />
      </Group>
      <Group label={t.sectorAsk}>
        <Choices
          label={t.sectorAsk}
          value={job.sector}
          onChange={(sector) => set({ sector })}
          options={SECTORS.map((s) => ({ value: s, label: t[`sector_${s}`] }))}
        />
      </Group>
      <Group label={t.agreementAsk}>
        <Choices
          label={t.agreementAsk}
          value={job.agreement}
          onChange={(agreement) => set({ agreement })}
          options={[{ value: 'yes', label: t.yes }, { value: 'no', label: t.no }, { value: 'unsure', label: t.unsure }]}
        />
      </Group>
      <Toggle label={t.allIn} hint={t.allInHint} value={allIn} onChange={setAllIn} />
      {allIn && (
        <>
          <Field label={t.includedOvertime} value={text.overtime} onChange={type('overtime')} error={show(errors.overtime)} />
          <Field label={t.includedHoliday} value={text.holiday} onChange={type('holiday')} error={show(errors.holiday)} />
        </>
      )}
      <Toggle label={t.migrant} value={job.migrant} onChange={(migrant) => set({ migrant })} />
      <Toggle label={t.fullAttendance} hint={t.fullAttendanceHint} value={job.fullAttendance} onChange={(fullAttendance) => set({ fullAttendance })} />
      {!first && (
        <Toggle label={t.jobEnded} value={job.endDate !== null} onChange={(v) => set({ endDate: v ? toKey(new Date()) : null })} />
      )}
      {job.endDate !== null && (
        <>
          <DateField label={t.endDate} value={job.endDate} onChange={(endDate) => set({ endDate })} error={show(errors.end)} />
          <Group label={t.endReason}>
            <Choices
              label={t.endReason}
              value={job.endReason}
              onChange={(endReason) => set({ endReason })}
              options={[{ value: 'resigned', label: t.resigned }, { value: 'ended', label: t.ended }]}
            />
          </Group>
        </>
      )}
      {tried && Object.values(errors).some(Boolean) && (
        <Txt kind="small" color="warn">{Object.values(errors).find(Boolean)}</Txt>
      )}
    </Screen>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt style={{ fontWeight: '600' }}>{label}</Txt>
      {children}
    </View>
  );
}
