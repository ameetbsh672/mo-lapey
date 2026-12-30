/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addMonths, bonusFor, checkPayslip, checkState, differing, emptyState, firstBonusDue, hourlyRate, leaveBalance,
  makeBackup, overtimeCents, parseMoney, parseNumber, readBackup, wholeMonths,
  type Check, type Job, type Payslip, type PayslipLine, type State,
} from './pay.ts';

const job = (over: Partial<Job> = {}): Job => ({
  employer: 'Test Ltd', startDate: '2024-03-15', endDate: null, endReason: 'ended', weekType: 5, partTime: false,
  partDays: 3, partHours: 6, role: 'standard', employerType: 'private', sector: 'none', agreement: 'no',
  migrant: false, fullAttendance: true, includedOvertime: 0, includedHoliday: 0, ...over,
});
const state = (over: Partial<State> = {}, basicCents = 1774500): State => ({
  ...emptyState('en'), job: job(), payRates: [{ id: 'r', basicCents, effectiveDate: '2024-03-15' }], ...over,
});
const line = (type: PayslipLine['type'], cents: number, hours: number | null = null): PayslipLine => ({ type, cents, hours, label: '' });
const slip = (month: string, lines: PayslipLine[], over: Partial<Payslip> = {}): Payslip => ({
  id: month, month, photo: null, daysPresent: null, leaveTaken: null, leaveAccumulated: null, lines, ...over,
});
const get = (checks: Check[], key: Check['key']) => checks.find((c) => c.key === key);
const keys = (c?: Check) => c?.notes.map((n) => n.key);

test('worked example: Rs 17,745', () => {
  const rate = hourlyRate(job(), 1774500);
  assert.equal(rate, 9100);
  assert.equal(overtimeCents(rate, 'ot15', 10), 136500);
  assert.equal(overtimeCents(rate, 'ot2', 8), 145600);
  assert.equal(overtimeCents(rate, 'ot3', 2), 54600);
});

test('worked example: Rs 30,000, rounded only at the end', () => {
  const rate = hourlyRate(job(), 3000000);
  assert.equal(Math.round(rate), 15385);
  assert.deepEqual([overtimeCents(rate, 'ot15', 1), overtimeCents(rate, 'ot2', 1), overtimeCents(rate, 'ot3', 1)], [23077, 30769, 46154]);
  // 100 hours of the rounded amount would be Rs 23,077.00.
  assert.equal(overtimeCents(rate, 'ot15', 100), 2307692);
});

test('garde malade and part-time hourly rates', () => {
  assert.equal(hourlyRate(job({ role: 'garde' }), 3120000), 10000);
  // 7,800 x 12 / (52 x 3 x 6) = 100
  assert.equal(hourlyRate(job({ partTime: true }), 780000), 10000);
});

test('payslip lines are compared with the minimum', () => {
  const s = state();
  const c = checkPayslip(s, slip('2026-05', [line('basic', 1774500), line('ot15', 136450, 10), line('ot2', 100000, 8), line('ot3', 60000, 2)]));
  assert.equal(get(c, 'basic')?.status, 'match');
  assert.equal(get(c, 'wage')?.status, 'match');
  assert.equal(get(c, 'ot15')?.status, 'match'); // 50 cents off
  assert.deepEqual([get(c, 'ot2')?.status, get(c, 'ot2')?.diff], ['less', -45600]);
  assert.deepEqual(keys(get(c, 'ot2')), ['holidayBasic', 'timeOff']);
  assert.equal(get(c, 'ot3')?.status, 'more');
  assert.equal(differing(c), 1);
});

test('a difference of exactly Rs 1 is not a match', () => {
  const at = (cents: number) => get(checkPayslip(state(), slip('2026-05', [line('basic', 1774500), line('ot15', cents, 10)])), 'ot15')?.status;
  assert.equal(at(136401), 'match');
  assert.equal(at(136400), 'less');
});

test('hours in the notes but not on the payslip', () => {
  const s = state({ overtime: [{ id: 'a', date: '2026-05-31', hours: 4, type: 'ot15', note: '' }, { id: 'b', date: '2026-06-01', hours: 9, type: 'ot15', note: '' }] });
  const c = get(checkPayslip(s, slip('2026-05', [line('basic', 1774500)])), 'ot15');
  assert.deepEqual(c?.notes[0], { key: 'noted', hours: 4, cents: 54600 });
  assert.deepEqual([c?.paid, c?.expected], [0, 0]);
  assert.equal(c && differing([c]), 1);
});

test('an amount without hours is not judged', () => {
  const c = get(checkPayslip(state(), slip('2026-05', [line('basic', 1774500), line('ot15', 5000)])), 'ot15');
  assert.deepEqual([c?.status, keys(c)], ['none', ['noHours']]);
});

test('hours an all-in agreement includes are taken off', () => {
  const s = state({ job: job({ includedOvertime: 6, includedHoliday: 9 }) });
  const c = checkPayslip(s, slip('2026-05', [line('basic', 1774500), line('ot15', 54600, 10), line('ot2', 0, 8), line('ot3', 27300, 2)]));
  assert.deepEqual((['ot15', 'ot2', 'ot3'] as const).map((k) => get(c, k)?.status), ['match', 'match', 'match']);
});

test('overtime rules stop above Rs 600,000 a year and for public officers', () => {
  const lines = [line('basic', 5000000), line('ot15', 100, 10)];
  assert.equal(get(checkPayslip(state({}, 5000000), slip('2026-05', lines)), 'ot15')?.status, 'less');
  const high = checkPayslip(state({}, 5000001), slip('2026-05', lines));
  assert.deepEqual([get(high, 'ot15')?.status, keys(get(high, 'ot15'))], ['none', ['high']]);
  const pub = checkPayslip(state({ job: job({ employerType: 'public' }) }), slip('2026-05', lines));
  assert.deepEqual(keys(get(pub, 'ot15')), ['public']);
  assert.equal(get(pub, 'wage'), undefined);
});

test('the pay rate and minimum wage in force that month are used', () => {
  const s = state({ payRates: [{ id: '1', basicCents: 1711000, effectiveDate: '2024-03-15' }, { id: '2', basicCents: 2000000, effectiveDate: '2026-02-01' }] });
  const expected = (m: string, k: Check['key']) => get(checkPayslip(s, slip(m, [line('basic', 1711000)])), k)?.expected;
  assert.equal(expected('2025-12', 'wage'), 1711000);
  assert.equal(expected('2026-01', 'wage'), 1774500);
  assert.equal(expected('2026-01', 'basic'), 1711000);
  assert.equal(expected('2026-02', 'basic'), 2000000);
  assert.equal(expected('2024-05', 'wage'), undefined);
});

test('from January 2027 the built-in minimum wage is flagged until a newer one is added', () => {
  const p = slip('2027-01', [line('basic', 1774500)]);
  assert.deepEqual(keys(get(checkPayslip(state(), p), 'wage')), ['oldWage']);
  const s = state({ wages: [{ id: 'n', cents: 1874500, effectiveDate: '2027-01-01', source: '' }] });
  assert.deepEqual(keys(get(checkPayslip(s, p), 'wage')), ['absence']);
});

test('part of a month is not compared with a full month of pay', () => {
  const c = checkPayslip(state(), slip('2024-03', [line('basic', 900000)]));
  assert.equal(get(c, 'basic')?.status, 'none');
});

test('net pay and leave days', () => {
  const s = state({ leave: [{ id: 'l', date: '2026-05-04', type: 'annual', days: 2 }] });
  const c = checkPayslip(s, slip('2026-05', [line('basic', 1774500), line('allowance', 100000), line('deduction', 50000), line('net', 1814500)], { leaveTaken: 3 }));
  assert.deepEqual([get(c, 'net')?.expected, get(c, 'net')?.diff], [1824500, -10000]);
  assert.deepEqual([get(c, 'leaveDays')?.status, get(c, 'leaveDays')?.diff], ['more', 1]);
});

test('bonus: a twelfth of earnings, without transport and meals', () => {
  const months = Array.from({ length: 12 }, (_, i) => slip(`2026-${String(i + 1).padStart(2, '0')}`, [line('basic', 1774500), line('allowance', 200000), line('deduction', 9900)]));
  months[4].lines.push(line('ot15', 136500, 10), line('workpay', 100000));
  months[11].lines.push(line('bonus', 1000000));
  const b = bonusFor(state({ payslips: months }), 2026);
  assert.equal(b?.reason, null);
  assert.equal(b?.earnings, 12 * 1774500 + 236500);
  assert.equal(b?.soFar, Math.round((12 * 1774500 + 236500) / 12));
  assert.equal(b?.projected, b?.soFar);
  assert.equal(b?.paid, 1000000);
});

test('bonus: missing months are filled with basic pay', () => {
  const b = bonusFor(state({ payslips: [slip('2026-01', [line('basic', 1774500)])] }), 2026);
  assert.deepEqual([b?.entered, b?.expected, b?.soFar, b?.projected], [1, 12, 147875, 1774500]);
  const started = bonusFor(state({ job: job({ startDate: '2026-11-16' }) }), 2026);
  assert.deepEqual([started?.expected, started?.projected], [2, 221813]); // 1.5 months / 12
});

test('bonus: who it does not cover', () => {
  const reason = (over: Partial<Job>, basic = 1774500) => bonusFor(state({ job: job(over) }, basic), 2026)?.reason;
  assert.equal(reason({}, 10000000), null);
  assert.equal(reason({}, 10000001), 'over');
  assert.equal(reason({ sector: 'agriculture' }), 'sector');
  assert.equal(reason({ employerType: 'public' }), 'public');
  assert.equal(reason({ startDate: '2026-01-10', endDate: '2026-08-31', endReason: 'resigned' }), 'resigned');
  assert.equal(reason({ startDate: '2026-01-10', endDate: '2026-09-10', endReason: 'resigned' }), null);
  assert.equal(reason({ startDate: '2026-01-10', endDate: '2026-02-10' }), null);
  assert.equal(reason({ startDate: '2027-01-10' }), 'notYet');
});

test('bonus: due dates', () => {
  // 25 December 2026 is a Friday. Clear days: 24, 23, 22, 21, 18.
  assert.equal(firstBonusDue(job(), 2026), '2026-12-17');
  assert.equal(firstBonusDue(job({ weekType: 6 }), 2026), '2026-12-18');
  assert.equal(bonusFor(state(), 2026)?.lastDue, '2026-12-31');
  assert.equal(bonusFor(state(), 2028)?.lastDue, '2028-12-29'); // 31 is a Sunday
  const left = bonusFor(state({ job: job({ endDate: '2026-05-12' }) }), 2026);
  assert.deepEqual([left?.firstDue, left?.lastDue], [null, '2026-05-29']);
});

test('leave in the first year', () => {
  const at = (date: string, over: Partial<Job> = {}) => leaveBalance(state({ job: job({ startDate: '2026-01-15', ...over }) }), date);
  assert.deepEqual([at('2026-07-14')?.stage, at('2026-07-14')?.annual.earned], ['firstSix', 0]);
  assert.equal(at('2026-07-15')?.annual.earned, 1);
  assert.equal(at('2027-01-14')?.sick.earned, 6);
  assert.equal(at('2026-12-20', { fullAttendance: false })?.annual.earned, 0);
  assert.equal(at('2026-12-20', { partTime: true })?.annual.earned, 0);
  assert.deepEqual([at('2027-01-15')?.annual.earned, at('2027-01-15')?.sick.earned], [22, 15]);
  assert.equal(at('2026-01-01')?.stage, 'notStarted');
});

test('leave taken counts in its own year of service', () => {
  const s = state({ leave: [
    { id: '1', date: '2026-03-14', type: 'annual', days: 5 },
    { id: '2', date: '2026-03-15', type: 'annual', days: 1.5 },
    { id: '3', date: '2026-08-01', type: 'sick', days: 2 },
  ] });
  const b = leaveBalance(s, '2026-12-30');
  assert.deepEqual([b?.yearStart, b?.yearEnd, b?.annual.taken, b?.sick.taken], ['2026-03-15', '2027-03-14', 1.5, 2]);
});

test('part-time leave is in proportion', () => {
  const b = leaveBalance(state({ job: job({ partTime: true, partDays: 3 }) }), '2026-12-30');
  assert.deepEqual([b?.annual.earned, b?.sick.earned], [14, 9]);
});

test('vacation leave counts from the start of the Act', () => {
  const at = (over: Partial<Job>) => leaveBalance(state({ job: job(over) }), '2026-12-30')?.vacation;
  assert.deepEqual(at({ startDate: '2010-01-01' }), { from: '2024-10-24', due: true, taken: 0 });
  assert.equal(at({ startDate: '2022-02-01' })?.due, false);
  assert.equal(at({ migrant: true }), null);
});

test('dates', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(wholeMonths('2026-01-31', '2026-02-28'), 1);
  assert.equal(wholeMonths('2026-01-15', '2026-07-14'), 5);
});

test('typed numbers', () => {
  assert.equal(parseMoney('17,745'), 1774500);
  assert.equal(parseMoney('17 745.50'), 1774550);
  assert.equal(parseMoney('17745,5'), 1774550);
  assert.equal(parseMoney('1,365.00'), 136500);
  assert.equal(parseNumber('7.5'), 7.5);
  for (const bad of ['', '-5', '1.2.3', 'abc', '.']) assert.equal(parseNumber(bad), null);
});

test('backup gives back the same records', () => {
  const s = state({ payslips: [slip('2026-05', [line('basic', 1774500)], { photo: 'a1.jpg' })] });
  assert.deepEqual(readBackup(makeBackup(s, { 'a1.jpg': 'AAAA' })), { state: s, photos: { 'a1.jpg': 'AAAA' } });
  assert.equal(readBackup(makeBackup(s, {})).state.payslips[0].photo, null);
  assert.throws(() => readBackup('{"app":"other"}'));
  assert.throws(() => readBackup(makeBackup(s, { '../../x.jpg': 'AAAA' })));
  assert.throws(() => checkState({ ...s, payslips: [s.payslips[0], { ...s.payslips[0], id: 'z' }] }));
  assert.throws(() => checkState({ ...s, payRates: [{ id: 'r', basicCents: 1.5, effectiveDate: '2026-01-01' }] }));
});
