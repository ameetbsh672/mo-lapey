// All calculations and the shape of the saved data. No React or native imports.
import { BONUS_EXCLUDED, MINIMUM_WAGES, RULES, SECTORS, WAGE_REVIEW_FROM, type Sector, type WageRate } from './rules.ts';

export type Lang = 'en' | 'fr' | 'mfe';
export type OtType = 'ot15' | 'ot2' | 'ot3';
export const OT_TYPES: OtType[] = ['ot15', 'ot2', 'ot3'];
/** workpay counts towards the bonus (s. 2 "earnings"), allowance does not. */
export const EXTRA_TYPES = ['workpay', 'allowance', 'deduction'] as const;
export type ExtraType = (typeof EXTRA_TYPES)[number];
export type LineType = 'basic' | OtType | ExtraType | 'bonus' | 'net';
const LINE_TYPES: LineType[] = ['basic', ...OT_TYPES, ...EXTRA_TYPES, 'bonus', 'net'];
export const LEAVE_TYPES = ['annual', 'sick', 'vacation', 'other'] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

export type Job = {
  employer: string;
  startDate: string;
  endDate: string | null;
  endReason: 'ended' | 'resigned';
  /** Days in a normal full-time week at this workplace. */
  weekType: 5 | 6;
  partTime: boolean;
  /** Part-time only. */
  partDays: number;
  partHours: number;
  role: 'standard' | 'garde';
  employerType: 'private' | 'public';
  sector: Sector;
  agreement: 'yes' | 'no' | 'unsure';
  migrant: boolean;
  /** Present on every working day of the first six months. */
  fullAttendance: boolean;
  /** s. 24(5): hours a month the agreement says are already in the pay. */
  includedOvertime: number;
  includedHoliday: number;
};
export type PayRate = { id: string; basicCents: number; effectiveDate: string };
export type PayslipLine = { type: LineType; label: string; hours: number | null; cents: number };
export type Payslip = {
  id: string;
  /** YYYY-MM */
  month: string;
  photo: string | null;
  daysPresent: number | null;
  leaveTaken: number | null;
  /** Line 9A of the prescribed payslip. */
  leaveAccumulated: number | null;
  lines: PayslipLine[];
};
export type OvertimeNote = { id: string; date: string; hours: number; type: OtType; note: string };
export type LeaveEntry = { id: string; date: string; type: LeaveType; days: number };

export type State = {
  lang: Lang;
  job: Job | null;
  payRates: PayRate[];
  payslips: Payslip[];
  overtime: OvertimeNote[];
  leave: LeaveEntry[];
  /** Minimum wages the user added. */
  wages: WageRate[];
};

export const emptyState = (lang: Lang): State => ({
  lang,
  job: null,
  payRates: [],
  payslips: [],
  overtime: [],
  leave: [],
  wages: [],
});

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Adds the item, or replaces the one with the same id. */
export const put = <T extends { id: string }>(list: T[], item: T) => [...list.filter((x) => x.id !== item.id), item];
export const drop = <T extends { id: string }>(list: T[], id: string) => list.filter((x) => x.id !== id);

// ---- Dates ----

const pad = (n: number) => String(n).padStart(2, '0');
export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Noon, so no clock change can move it to another day. */
export function fromKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
const isKey = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && toKey(fromKey(v)) === v;
const isMonth = (v: unknown): v is string => typeof v === 'string' && isKey(`${v}-01`);
export const validDate = isKey;

export const monthOf = (date: string) => date.slice(0, 7);
export function addMonth(month: string, n: number) {
  const [y, m] = month.split('-').map(Number);
  return monthOf(toKey(new Date(y, m - 1 + n, 1, 12)));
}
export function monthEnd(month: string) {
  const [y, m] = month.split('-').map(Number);
  return toKey(new Date(y, m, 0, 12));
}
/** The same day n months later, or the last day of a shorter month. */
export function addMonths(date: string, n: number) {
  const month = addMonth(monthOf(date), n);
  const last = monthEnd(month);
  const same = `${month}-${date.slice(8)}`;
  return same > last ? last : same;
}
export function wholeMonths(from: string, to: string) {
  let n = (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7));
  if (addMonths(from, n) > to) n -= 1;
  return n;
}
function addDays(date: string, n: number) {
  const d = fromKey(date);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

// ---- Numbers ----

/** Reads "17,745", "17 745.50" and "17745,50". null when it is not a positive number or zero. */
export function parseNumber(text: string): number | null {
  let s = text.replace(/[\s\u00a0\u202f]/g, '');
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
export function parseMoney(text: string): number | null {
  const n = parseNumber(text);
  return n === null || n > 9_999_999 ? null : roundCents(n * 100);
}
/** Half a cent goes up, even when binary arithmetic lands a hair below it. */
const roundCents = (n: number) => Math.round(n + 1e-6);

// ---- Rates in force ----

const inForce = <T extends { effectiveDate: string }>(rates: T[], date: string): T | null =>
  rates.reduce<T | null>((best, r) => (r.effectiveDate <= date && (!best || r.effectiveDate >= best.effectiveDate) ? r : best), null);

/** Basic pay on a date. Before the first one entered, that first one is used. */
export function basicOn(s: State, date: string): number | null {
  const first = [...s.payRates].sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))[0];
  return (inForce(s.payRates, date) ?? first)?.basicCents ?? null;
}
export const wageOn = (s: State, date: string) => inForce([...MINIMUM_WAGES, ...s.wages], date);

/** Why the general sections do not cover this worker, if they do not. */
export function notCovered(s: State, date: string): 'public' | 'high' | null {
  if (s.job?.employerType === 'public') return 'public';
  const basic = basicOn(s, date);
  return basic !== null && basic * 12 > RULES.coveredYearlyCents ? 'high' : null;
}

/** s. 25. In cents, not rounded: only the final amount of a line is. */
export function hourlyRate(job: Pick<Job, 'role' | 'partTime' | 'partDays' | 'partHours'>, basicCents: number) {
  if (job.partTime) return (basicCents * 12) / (52 * job.partDays * job.partHours);
  return basicCents / RULES.monthHours[job.role];
}
export const overtimeCents = (rate: number, type: OtType, hours: number) =>
  roundCents(rate * hours * RULES.overtime[type].times);

// ---- Payslip check ----

export type Note =
  | { key: 'public' | 'high' | 'partMonth' | 'absence' | 'raise' | 'oldWage' | 'noHours' | 'timeOff' | 'holidayBasic' | 'cutOff' }
  | { key: 'included'; hours: number }
  | { key: 'noted'; hours: number; cents: number | null };
export type Check = {
  key: 'basic' | 'wage' | OtType | 'leaveDays' | 'net';
  /** What the payslip is compared with. */
  against: 'agreed' | 'minimum' | 'notes' | 'sum';
  section: string | null;
  /** Cents, or days for leaveDays. */
  paid: number;
  expected: number | null;
  diff: number | null;
  status: 'match' | 'more' | 'less' | 'none';
  formula: { hours: number; rate: number; times: number } | null;
  notes: Note[];
};

export const amountOf = (p: Payslip, type: LineType) =>
  p.lines.reduce((sum, l) => (l.type === type ? sum + l.cents : sum), 0);
const lineOf = (p: Payslip, type: LineType) => p.lines.find((l) => l.type === type);
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

export const notedHours = (s: State, month: string, type: OtType) =>
  sum(s.overtime.filter((n) => n.type === type && monthOf(n.date) === month).map((n) => n.hours));
const notedLeave = (s: State, month: string) =>
  sum(s.leave.filter((l) => monthOf(l.date) === month).map((l) => l.days));

/** Basic, overtime, bonus and allowances: line 13 of the prescribed payslip. */
export const totalPay = (p: Payslip) =>
  sum(p.lines.filter((l) => l.type !== 'deduction' && l.type !== 'net').map((l) => l.cents));

export function checkPayslip(s: State, p: Payslip): Check[] {
  const { job } = s;
  if (!job) return [];
  const last = monthEnd(p.month);
  const basic = basicOn(s, last);
  const outside = notCovered(s, last);
  const partMonth = job.startDate > `${p.month}-01` || (job.endDate !== null && job.endDate < last);
  const checks: Check[] = [];

  const add = (c: Pick<Check, 'key' | 'against' | 'section' | 'paid' | 'expected'> & Partial<Check>, tolerance = 100) => {
    const diff = c.expected === null ? null : c.paid - c.expected;
    const status = diff === null ? 'none' : Math.abs(diff) < tolerance ? 'match' : diff > 0 ? 'more' : 'less';
    const check: Check = { formula: null, notes: [], ...c, diff, status };
    checks.push(check);
    return check;
  };

  const paidBasic = amountOf(p, 'basic');
  const agreed = add({ key: 'basic', against: 'agreed', section: outside ? null : '27', paid: paidBasic, expected: partMonth ? null : basic });
  if (partMonth) agreed.notes.push({ key: 'partMonth' });
  if (agreed.status === 'less') agreed.notes.push({ key: 'absence' });
  if (agreed.status === 'more') agreed.notes.push({ key: 'raise' });

  const wage = wageOn(s, last);
  if (wage && !job.partTime && !partMonth && !outside) {
    const c = add({ key: 'wage', against: 'minimum', section: null, paid: paidBasic, expected: wage.cents });
    if (c.status === 'less') c.notes.push({ key: 'absence' });
    if (p.month >= WAGE_REVIEW_FROM && monthOf(wage.effectiveDate) < WAGE_REVIEW_FROM) c.notes.push({ key: 'oldWage' });
  }

  const rate = basic === null ? null : hourlyRate(job, basic);
  // Holiday hours in the agreement are used up by 2x hours first, then 3x.
  let holidayLeft = job.includedHoliday;
  for (const type of OT_TYPES) {
    const line = lineOf(p, type);
    const noted = notedHours(s, p.month, type);
    if (!line && !noted) continue;
    const hours = line ? line.hours : 0;
    const available = type === 'ot15' ? job.includedOvertime : holidayLeft;
    const included = Math.min(hours ?? 0, available);
    if (type !== 'ot15') holidayLeft -= included;
    const { times, section } = RULES.overtime[type];
    const usable = !outside && rate !== null && hours !== null;
    const c = add({
      key: type,
      against: 'minimum',
      section,
      paid: line?.cents ?? 0,
      expected: usable ? overtimeCents(rate, type, hours - included) : null,
      formula: usable ? { hours: hours - included, rate, times } : null,
    });
    if (outside) c.notes.push({ key: outside });
    else if (hours === null) c.notes.push({ key: 'noHours' });
    if (included) c.notes.push({ key: 'included', hours: included });
    if (c.status === 'less') {
      if (type !== 'ot15') c.notes.push({ key: 'holidayBasic' });
      c.notes.push({ key: 'timeOff' });
    }
    if (noted && noted !== hours) {
      const cents = outside || rate === null ? null : overtimeCents(rate, type, Math.max(0, noted - available));
      c.notes.push({ key: 'noted', hours: noted, cents }, { key: 'cutOff' });
    }
  }

  const days = notedLeave(s, p.month);
  if (p.leaveTaken !== null && (p.leaveTaken || days)) {
    add({ key: 'leaveDays', against: 'notes', section: '27(3)', paid: p.leaveTaken, expected: days }, 0.01);
  }

  const net = lineOf(p, 'net');
  if (net) add({ key: 'net', against: 'sum', section: '27(3)', paid: net.cents, expected: totalPay(p) - amountOf(p, 'deduction') });
  return checks;
}

/** A line below or different from the estimate, or whose hours differ from the notes. More than a minimum is fine. */
export const needsLook = (c: Check) =>
  c.status === 'less' || (c.status === 'more' && c.against !== 'minimum') || c.notes.some((n) => n.key === 'noted');
export const differing = (checks: Check[]) => checks.filter(needsLook).length;

/** The sector or an agreement may give better terms than the general minimum. */
export const mayHaveBetterTerms = (job: Job) => job.sector !== 'none' || job.agreement !== 'no';

// ---- Year-end bonus (s. 54) ----

export type Bonus = {
  reason: 'public' | 'over' | 'sector' | 'resigned' | 'notYet' | null;
  /** Earnings on the payslips entered. */
  earnings: number;
  entered: number;
  expected: number;
  soFar: number;
  /** soFar, with basic pay standing in for the missing months. */
  projected: number;
  paid: number;
  firstDue: string | null;
  lastDue: string;
};

const isWorkingDay = (job: Job, date: string) => {
  const day = fromKey(date).getDay();
  return day !== 0 && (job.weekType === 6 || day !== 6);
};
function lastWorkingDay(job: Job, date: string) {
  while (!isWorkingDay(job, date)) date = addDays(date, -1);
  return date;
}
/** The latest day with five clear working days between it and 25 December. */
export function firstBonusDue(job: Job, year: number) {
  let date = `${year}-12-25`;
  for (let clear = 0; clear < 5; ) {
    date = addDays(date, -1);
    if (isWorkingDay(job, date)) clear += 1;
  }
  return lastWorkingDay(job, addDays(date, -1));
}

export function bonusFor(s: State, year: number): Bonus | null {
  const { job } = s;
  if (!job) return null;
  const [jan, dec] = [`${year}-01-01`, `${year}-12-31`];
  const from = job.startDate > jan ? job.startDate : jan;
  const to = job.endDate && job.endDate < dec ? job.endDate : dec;
  let earnings = 0;
  let entered = 0;
  let expected = 0;
  let missing = 0;
  let paid = 0;
  for (let i = 1; i <= 12; i++) {
    const month = `${year}-${pad(i)}`;
    const end = monthEnd(month);
    const first = from > `${month}-01` ? from : `${month}-01`;
    const last = to < end ? to : end;
    const slip = s.payslips.find((p) => p.month === month);
    if (slip) {
      entered += 1;
      paid += amountOf(slip, 'bonus');
      earnings += sum((['basic', ...OT_TYPES, 'workpay'] as const).map((t) => amountOf(slip, t)));
    }
    if (first > last) continue;
    expected += 1;
    if (!slip) {
      const days = Number(last.slice(8)) - Number(first.slice(8)) + 1;
      missing += ((basicOn(s, end) ?? 0) * days) / Number(end.slice(8));
    }
  }
  const leftEarly = to < dec;
  const reason =
    job.employerType === 'public'
      ? 'public'
      : from > to
        ? 'notYet'
        : BONUS_EXCLUDED.includes(job.sector)
          ? 'sector'
          : (basicOn(s, to) ?? 0) > RULES.bonusMonthlyCents
            ? 'over'
            : leftEarly && job.endReason === 'resigned' && wholeMonths(job.startDate, to) < RULES.bonusResignMonths
              ? 'resigned'
              : null;
  return {
    reason,
    earnings,
    entered,
    expected,
    soFar: roundCents(earnings / 12),
    projected: roundCents((earnings + missing) / 12),
    paid,
    firstDue: leftEarly ? null : firstBonusDue(job, year),
    lastDue: lastWorkingDay(job, leftEarly ? monthEnd(monthOf(to)) : dec),
  };
}

// ---- Leave (ss. 45 to 47) ----

export type LeaveBalance = {
  reason: 'public' | 'high' | null;
  stage: 'notStarted' | 'firstSix' | 'firstYear' | 'full';
  /** The current 12 months of service. */
  yearStart: string;
  yearEnd: string;
  annual: { earned: number; taken: number };
  sick: { earned: number; taken: number };
  /** null when s. 47 does not apply. */
  vacation: { from: string; due: boolean; taken: number } | null;
};

export function leaveBalance(s: State, today: string): LeaveBalance | null {
  const { job } = s;
  if (!job) return null;
  const date = job.endDate && job.endDate < today ? job.endDate : today;
  const months = wholeMonths(job.startDate, date);
  const years = Math.max(0, Math.floor(months / 12));
  const yearStart = addMonths(job.startDate, years * 12);
  const yearEnd = addDays(addMonths(job.startDate, (years + 1) * 12), -1);
  const stage = months < 0 ? 'notStarted' : months < 6 ? 'firstSix' : months < 12 ? 'firstYear' : 'full';

  const share = job.partTime ? Math.min(1, job.partDays / job.weekType) : 1;
  // Month 7 begins once six months are complete, so it counts straight away.
  const early = stage === 'firstYear' && !job.partTime && job.fullAttendance ? months - 5 : 0;
  const taken = (type: LeaveType, from: string, to: string) =>
    sum(s.leave.filter((l) => l.type === type && l.date >= from && l.date <= to).map((l) => l.days));

  const countFrom = job.startDate > RULES.actStart ? job.startDate : RULES.actStart;
  const vacationFrom = addMonths(countFrom, RULES.vacationYears * 12);
  return {
    reason: notCovered(s, date),
    stage,
    yearStart,
    yearEnd,
    annual: {
      earned: stage === 'full' ? RULES.annualDays * share + RULES.extraDays : early,
      taken: taken('annual', yearStart, yearEnd),
    },
    sick: { earned: stage === 'full' ? RULES.sickDays * share : early, taken: taken('sick', yearStart, yearEnd) },
    vacation: job.migrant
      ? null
      : { from: vacationFrom, due: vacationFrom <= date, taken: taken('vacation', vacationFrom, '9999-12-31') },
  };
}

// ---- Backup ----

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown, min = 0, max = 1e12) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const isCents = (v: unknown) => isNumber(v) && Number.isInteger(v);
const isText = (v: unknown) => typeof v === 'string';
const orNull = (test: (v: unknown) => boolean) => (v: unknown) => v === null || test(v);
const oneOf = (list: readonly unknown[]) => (v: unknown) => list.includes(v);
const isBool = oneOf([true, false]);
export const isPhotoName = (v: unknown): v is string => typeof v === 'string' && /^[\w-]+\.(jpe?g|png|webp|heic)$/i.test(v);

type Shape = Record<string, (v: unknown) => boolean>;
const fits = (shape: Shape) => (v: unknown) => isObject(v) && Object.entries(shape).every(([k, test]) => test(v[k]));
const listOf = (shape: Shape) => (v: unknown) => Array.isArray(v) && v.every(fits(shape));

const stateShape: Shape = {
  lang: oneOf(['en', 'fr', 'mfe']),
  job: orNull(
    fits({
      employer: isText,
      startDate: isKey,
      endDate: orNull(isKey),
      endReason: oneOf(['ended', 'resigned']),
      weekType: oneOf([5, 6]),
      partTime: isBool,
      partDays: (v) => isNumber(v, 0.5, 7),
      partHours: (v) => isNumber(v, 0.5, 24),
      role: oneOf(['standard', 'garde']),
      employerType: oneOf(['private', 'public']),
      sector: oneOf(SECTORS),
      agreement: oneOf(['yes', 'no', 'unsure']),
      migrant: isBool,
      fullAttendance: isBool,
      includedOvertime: (v) => isNumber(v),
      includedHoliday: (v) => isNumber(v),
    }),
  ),
  payRates: listOf({ id: isText, basicCents: isCents, effectiveDate: isKey }),
  payslips: listOf({
    id: isText,
    month: isMonth,
    photo: orNull(isPhotoName),
    daysPresent: orNull((v) => isNumber(v)),
    leaveTaken: orNull((v) => isNumber(v)),
    leaveAccumulated: orNull((v) => isNumber(v)),
    lines: listOf({ type: oneOf(LINE_TYPES), label: isText, hours: orNull((v) => isNumber(v)), cents: isCents }),
  }),
  overtime: listOf({ id: isText, date: isKey, hours: (v) => isNumber(v), type: oneOf(OT_TYPES), note: isText }),
  leave: listOf({ id: isText, date: isKey, type: oneOf(LEAVE_TYPES), days: (v) => isNumber(v) }),
  wages: listOf({ id: isText, cents: isCents, effectiveDate: isKey, source: isText }),
};

/** Throws when the data is not a state this version can use. */
export function checkState(v: unknown): State {
  if (!fits(stateShape)(v)) throw new Error('Not a valid state');
  const s = v as State;
  const unique = (list: string[]) => new Set(list).size === list.length;
  const ids = [s.payRates, s.payslips, s.overtime, s.leave, s.wages].map((l) => l.map((x) => x.id));
  if (!ids.every(unique) || !unique(s.payslips.map((p) => p.month))) throw new Error('Duplicate records');
  return s;
}

const APP = 'mo-lapey';
/** Photo contents as base64, by file name. */
export type Photos = Record<string, string>;
export const makeBackup = (state: State, photos: Photos) => JSON.stringify({ app: APP, version: 1, state, photos });
export function readBackup(text: string): { state: State; photos: Photos } {
  const data: unknown = JSON.parse(text);
  if (!isObject(data) || data.app !== APP || data.version !== 1) throw new Error('Not a backup');
  const state = checkState(data.state);
  const photos = isObject(data.photos) ? data.photos : {};
  if (!Object.entries(photos).every(([name, body]) => isPhotoName(name) && isText(body))) throw new Error('Bad photo');
  // A photo that is not in the file must not leave a broken picture behind.
  return {
    state: { ...state, payslips: state.payslips.map((p) => (p.photo && !(p.photo in photos) ? { ...p, photo: null } : p)) },
    photos: photos as Photos,
  };
}
