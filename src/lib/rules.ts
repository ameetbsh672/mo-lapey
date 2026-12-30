// Every number that comes from the law, with where it comes from.
// Upkeep: review each January (minimum wage) and each July or August (Finance Act).

/** When these rules were last compared with the sources. */
export const CHECKED_ON = '2026-12-30';
export const ACT_URL = 'https://www.mra.mu/download/WorkersRightsAct2019.pdf';

export const RULES = {
  /** s. 25(1)(a) */
  monthHours: { standard: 195, garde: 312 },
  /** s. 24(3) and (4). "Week day" means any day other than a public holiday (s. 2), so Sundays count as 1.5x. */
  overtime: {
    ot15: { times: 1.5, section: '24(4)' },
    ot2: { times: 2, section: '24(3)(a)' },
    ot3: { times: 3, section: '24(3)(b)' },
  },
  /** s. 2, "worker" (c)(iii): sections 24, 25, 45, 46 and 47 do not cover basic pay above this a year. */
  coveredYearlyCents: 600_000_00,
  /** s. 54(4) has its own, higher limit. */
  bonusMonthlyCents: 100_000_00,
  /** s. 54(3)(c) */
  bonusResignMonths: 8,
  /** s. 45(1) and (2) */
  annualDays: 20,
  extraDays: 2,
  /** s. 46(1) */
  sickDays: 15,
  /** s. 47(1) and (5): counted from the start of the Act at the earliest. */
  vacationDays: 30,
  vacationYears: 5,
  actStart: '2019-10-24',
} as const;

export type WageRate = { id: string; cents: number; effectiveDate: string; source: string };

/** National minimum wage, full-time, a month. The user can add newer ones. */
export const MINIMUM_WAGES: WageRate[] = [
  { id: 'nmw-2025', cents: 17_110_00, effectiveDate: '2025-01-01', source: 'WageIndicator' },
  { id: 'nmw-2026', cents: 17_745_00, effectiveDate: '2026-01-01', source: 'WageIndicator' },
];
/** Payslips from this month on need a newer minimum wage than the ones above. */
export const WAGE_REVIEW_FROM = '2027-01';

/** Sectors s. 54(2) leaves out of the year-end bonus rule. */
export const BONUS_EXCLUDED: Sector[] = ['agriculture'];

export const SECTORS = [
  'unsure',
  'factory',
  'construction',
  'hospitality',
  'retail',
  'security',
  'cleaning',
  'transport',
  'domestic',
  'agriculture',
  'none',
] as const;
export type Sector = (typeof SECTORS)[number];
