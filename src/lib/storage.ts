import { openDatabaseAsync, type SQLiteBindValue, type SQLiteDatabase } from 'expo-sqlite';

import { checkState, type State } from './pay';

const VERSION = 1;
const TABLES = ['setting', 'job', 'pay_rate', 'payslip_line', 'payslip', 'overtime_note', 'leave_entry', 'wage_rate'];
const SCHEMA = `
  CREATE TABLE setting (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE job (
    employer TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT, end_reason TEXT NOT NULL,
    week_type INTEGER NOT NULL, part_time INTEGER NOT NULL, part_days REAL NOT NULL, part_hours REAL NOT NULL,
    role TEXT NOT NULL, employer_type TEXT NOT NULL, sector TEXT NOT NULL, agreement TEXT NOT NULL,
    migrant INTEGER NOT NULL, full_attendance INTEGER NOT NULL,
    included_overtime REAL NOT NULL, included_holiday REAL NOT NULL
  );
  CREATE TABLE pay_rate (id TEXT PRIMARY KEY NOT NULL, basic_cents INTEGER NOT NULL, effective_date TEXT NOT NULL);
  CREATE TABLE payslip (
    id TEXT PRIMARY KEY NOT NULL, month TEXT NOT NULL UNIQUE, photo TEXT,
    days_present REAL, leave_taken REAL, leave_accumulated REAL
  );
  CREATE TABLE payslip_line (
    payslip TEXT NOT NULL REFERENCES payslip(id), position INTEGER NOT NULL,
    type TEXT NOT NULL, label TEXT NOT NULL, hours REAL, amount_cents INTEGER NOT NULL
  );
  CREATE TABLE overtime_note (id TEXT PRIMARY KEY NOT NULL, date TEXT NOT NULL, hours REAL NOT NULL, type TEXT NOT NULL, note TEXT NOT NULL);
  CREATE TABLE leave_entry (id TEXT PRIMARY KEY NOT NULL, date TEXT NOT NULL, type TEXT NOT NULL, days REAL NOT NULL);
  CREATE TABLE wage_rate (id TEXT PRIMARY KEY NOT NULL, amount_cents INTEGER NOT NULL, effective_date TEXT NOT NULL, source TEXT NOT NULL);
`;

let opening: Promise<SQLiteDatabase> | null = null;
function database() {
  opening ??= open().catch((e) => {
    opening = null; // so "Try again" really tries again
    throw e;
  });
  return opening;
}
async function open() {
  const db = await openDatabaseAsync('mo-lapey.db');
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const version = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  if (version > VERSION) throw new Error('Data is from a newer version of the app');
  if (version < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(SCHEMA);
      await db.execAsync(`PRAGMA user_version = ${VERSION}`);
    });
  }
  return db;
}

/** null on first launch. Throws when saved data cannot be read. */
export async function loadState(): Promise<State | null> {
  const db = await database();
  const lang = await db.getFirstAsync<{ value: string }>("SELECT value FROM setting WHERE key = 'lang'");
  if (!lang) return null;
  const job = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT employer, start_date AS startDate, end_date AS endDate, end_reason AS endReason, week_type AS weekType,
      part_time AS partTime, part_days AS partDays, part_hours AS partHours, role, employer_type AS employerType,
      sector, agreement, migrant, full_attendance AS fullAttendance,
      included_overtime AS includedOvertime, included_holiday AS includedHoliday FROM job`,
  );
  const slips = await db.getAllAsync<{ id: string }>(
    `SELECT id, month, photo, days_present AS daysPresent, leave_taken AS leaveTaken,
      leave_accumulated AS leaveAccumulated FROM payslip`,
  );
  const lines = await db.getAllAsync<{ payslip: string }>(
    'SELECT payslip, type, label, hours, amount_cents AS cents FROM payslip_line ORDER BY payslip, position',
  );
  return checkState({
    lang: lang.value,
    job: job && {
      ...job,
      partTime: job.partTime === 1,
      migrant: job.migrant === 1,
      fullAttendance: job.fullAttendance === 1,
    },
    payRates: await db.getAllAsync('SELECT id, basic_cents AS basicCents, effective_date AS effectiveDate FROM pay_rate'),
    payslips: slips.map((p) => ({
      ...p,
      lines: lines.filter((l) => l.payslip === p.id).map(({ payslip: _, ...l }) => l),
    })),
    overtime: await db.getAllAsync('SELECT id, date, hours, type, note FROM overtime_note'),
    leave: await db.getAllAsync('SELECT id, date, type, days FROM leave_entry'),
    wages: await db.getAllAsync('SELECT id, amount_cents AS cents, effective_date AS effectiveDate, source FROM wage_rate'),
  });
}

/**
 * Writes everything in one transaction: it all lands, or none of it does.
 * The records of one worker are a few hundred rows, so rewriting them is quick.
 */
export async function saveState(s: State) {
  const db = await database();
  await db.withTransactionAsync(async () => {
    for (const table of TABLES) await db.execAsync(`DELETE FROM ${table}`);
    const insert = async (table: string, rows: SQLiteBindValue[][]) => {
      if (!rows.length) return;
      const statement = await db.prepareAsync(`INSERT INTO ${table} VALUES (${rows[0].map(() => '?').join(', ')})`);
      try {
        for (const row of rows) await statement.executeAsync(row);
      } finally {
        await statement.finalizeAsync();
      }
    };
    await insert('setting', [['lang', s.lang]]);
    const j = s.job;
    if (j) {
      await insert('job', [[
        j.employer, j.startDate, j.endDate, j.endReason, j.weekType, Number(j.partTime), j.partDays, j.partHours,
        j.role, j.employerType, j.sector, j.agreement, Number(j.migrant), Number(j.fullAttendance),
        j.includedOvertime, j.includedHoliday,
      ]]);
    }
    await insert('pay_rate', s.payRates.map((r) => [r.id, r.basicCents, r.effectiveDate]));
    await insert('payslip', s.payslips.map((p) => [p.id, p.month, p.photo, p.daysPresent, p.leaveTaken, p.leaveAccumulated]));
    await insert('payslip_line', s.payslips.flatMap((p) => p.lines.map((l, i) => [p.id, i, l.type, l.label, l.hours, l.cents])));
    await insert('overtime_note', s.overtime.map((n) => [n.id, n.date, n.hours, n.type, n.note]));
    await insert('leave_entry', s.leave.map((l) => [l.id, l.date, l.type, l.days]));
    await insert('wage_rate', s.wages.map((w) => [w.id, w.cents, w.effectiveDate, w.source]));
  });
}
