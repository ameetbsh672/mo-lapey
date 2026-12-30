// Sample data for the expo-screenshots skill. All of it is made up.
const pad = (n) => String(n).padStart(2, '0');
const today = new Date();
/** Month `n` months ago, as YYYY-MM. */
const month = (n) => {
  const d = new Date(today.getFullYear(), today.getMonth() - n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const line = (type, rupees, hours = null, label = '') => ({ type, label, hours, cents: rupees * 100 });

// Basic pay of Rs 19,500 is Rs 100 an hour, so the right amounts are easy to see.
const payslip = (n, overtime, extra, net) => ({
  id: `slip-${n}`, month: month(n), photo: null, daysPresent: 25, leaveTaken: 1, leaveAccumulated: null,
  lines: [line('basic', 19500), ...overtime, ...extra, line('net', net)],
});
const transport = line('allowance', 1200, null, 'Transport');

const state = {
  lang: 'en',
  job: {
    employer: 'Example Ltd', startDate: `${month(30)}-01`, endDate: null, endReason: 'ended', weekType: 6,
    partTime: false, partDays: 6, partHours: 8, role: 'standard', employerType: 'private', sector: 'retail',
    agreement: 'no', migrant: false, fullAttendance: true, includedOvertime: 0, includedHoliday: 0,
  },
  payRates: [{ id: 'rate-1', basicCents: 1950000, effectiveDate: `${month(30)}-01` }],
  payslips: [
    payslip(1, [line('ot15', 1200, 10)], [transport], 21900),
    payslip(2, [line('ot15', 1200, 8)], [transport], 21900),
    payslip(3, [], [transport], 20700),
  ],
  overtime: [
    { id: 'ot-1', date: `${month(1)}-05`, hours: 4, type: 'ot15', note: 'Stock count' },
    { id: 'ot-2', date: `${month(1)}-12`, hours: 6, type: 'ot15', note: '' },
    { id: 'ot-3', date: `${month(2)}-09`, hours: 8, type: 'ot15', note: 'Late delivery' },
  ],
  leave: [
    { id: 'leave-1', date: `${month(1)}-20`, type: 'annual', days: 1 },
    { id: 'leave-2', date: `${month(2)}-16`, type: 'sick', days: 1 },
    { id: 'leave-3', date: `${month(3)}-14`, type: 'annual', days: 1 },
  ],
  wages: [],
};

export default {
  storage: { 'mo-lapey/state': state },
  shots: [
    { name: 'payslips', path: '/', readme: 'Every payslip, checked' },
    { name: 'payslip', path: '/payslip?id=slip-1', height: 1420, readme: 'What does not match, and why' },
    { name: 'overtime', path: '/overtime', readme: 'Your own overtime notes' },
    { name: 'leave', path: '/leave', height: 1060, readme: 'Leave earned and taken' },
    { name: 'bonus', path: '/bonus', readme: 'The year-end bonus to expect' },
    { name: 'settings', path: '/settings', height: 1500 },
    { name: 'welcome', path: '/welcome', storage: {}, height: 1700 },
    { name: 'job', path: '/job', height: 1700 },
    { name: 'payslip-form', path: '/payslip-form', height: 1640 },
    { name: 'overtime-form', path: '/overtime-form?id=ot-1' },
    { name: 'leave-form', path: '/leave-form?id=leave-1' },
    { name: 'rate-form', path: '/rate-form' },
    { name: 'wage-form', path: '/rate-form?kind=wage' },
  ],
};
