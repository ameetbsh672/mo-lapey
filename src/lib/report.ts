import { fmt, formatDate, formatMoney, formatMonth, formatNumber, type Strings } from './i18n';
import { bonusFor, checkPayslip, monthOf, toKey, type Check, type Note, type State } from './pay';
import { CHECKED_ON } from './rules';

export const checkTitle = (t: Strings, c: Check) => (c.key === 'ot15' || c.key === 'ot2' || c.key === 'ot3' ? t[c.key] : t[`check_${c.key}`]);
export const checkValue = (t: Strings, c: Check, n: number) => (c.key === 'leaveDays' ? fmt(t.daysShort, { n: formatNumber(n) }) : formatMoney(n));
export function noteText(t: Strings, n: Note) {
  if (n.key === 'included') return fmt(t.note_included, { h: formatNumber(n.hours) });
  if (n.key !== 'noted') return t[`note_${n.key}`];
  const h = formatNumber(n.hours);
  return n.cents === null ? fmt(t.note_noted, { h }) : fmt(t.note_notedPay, { h, x: formatMoney(n.cents) });
}
export const statusText = (t: Strings, c: Check) =>
  c.diff === null ? t.none : fmt(t[c.status], { x: checkValue(t, c, Math.abs(c.diff)) });

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const table = (heads: string[], rows: string[][]) =>
  `<table><thead><tr>${heads.map((h) => `<th>${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${escape(c)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;

/** Payslips, notes and differences, month by month. */
export function reportHtml(t: Strings, s: State) {
  const months = [...new Set([...s.payslips.map((p) => p.month), ...s.overtime.map((n) => monthOf(n.date)), ...s.leave.map((l) => monthOf(l.date))])].sort();
  const body = months.map((month) => {
    const slip = s.payslips.find((p) => p.month === month);
    const inMonth = <T extends { date: string }>(list: T[]) => list.filter((x) => monthOf(x.date) === month).sort((a, b) => a.date.localeCompare(b.date));
    const overtime = inMonth(s.overtime);
    const leave = inMonth(s.leave);
    const parts = [`<h2>${escape(formatMonth(s.lang, month))}</h2>`];
    if (!slip) parts.push(`<p>${escape(t.noPayslips)}</p>`);
    else {
      parts.push(
        table(
          [t.pdfLine, t.onPayslip, t.against_minimum, t.difference, t.pdfSection],
          checkPayslip(s, slip).map((c) => [
            checkTitle(t, c) + (c.formula?.hours ? ` (${formatNumber(c.formula.hours)} h × ${formatMoney(c.formula.rate)} × ${c.formula.times})` : ''),
            checkValue(t, c, c.paid),
            c.expected === null ? t.none : checkValue(t, c, c.expected) + (c.against === 'minimum' ? '' : ` (${t[`against_${c.against}`]})`),
            c.diff === null ? '' : checkValue(t, c, c.diff),
            c.section ?? '',
          ]),
        ),
      );
      const extras = slip.lines.filter((l) => l.type === 'workpay' || l.type === 'allowance' || l.type === 'deduction' || l.type === 'bonus');
      if (extras.length) {
        parts.push(
          table(
            [t.extraTitle, t.type, t.amount],
            extras.map((l) => {
              const kind = l.type === 'bonus' ? t.tabBonus : t[l.type as 'workpay' | 'allowance' | 'deduction'];
              return [l.label || kind, kind, formatMoney(l.cents)];
            }),
          ),
        );
      }
    }
    if (overtime.length) {
      parts.push(table([t.overtimeNote, t.hours, t.type, t.note], overtime.map((n) => [formatDate(s.lang, n.date), formatNumber(n.hours), t[`type_${n.type}`], n.note])));
    }
    if (leave.length) {
      parts.push(table([t.leaveEntry, t.days, t.type], leave.map((l) => [formatDate(s.lang, l.date), formatNumber(l.days), t[`leave_${l.type}`]])));
    }
    return parts.join('');
  });
  const bonuses = [...new Set(s.payslips.map((p) => p.month.slice(0, 4)))].sort().map((y) => {
    const b = bonusFor(s, Number(y));
    if (!b) return '';
    const rows = b.reason
      ? [[fmt(t[`bonus_${b.reason}`], { y }), '']]
      : [
          [t.projected, formatMoney(b.projected)],
          [`${t.soFar} (${fmt(t.payslipsEntered, { a: b.entered, b: b.expected })})`, formatMoney(b.soFar)],
          [t.bonusOnPayslips, formatMoney(b.paid)],
        ];
    return `<h2>${escape(fmt(t.bonusTitle, { y }))}</h2>${table([t.pdfLine, t.amount], rows)}`;
  });
  return `<!doctype html><html lang="${s.lang}"><head><meta charset="utf-8"><style>
    @page { margin: 16mm }
    body { font-family: sans-serif; font-size: 10pt; color: #111 }
    h1 { font-size: 18pt; margin: 0 0 4pt } h2 { font-size: 13pt; margin: 16pt 0 4pt; break-after: avoid } p { margin: 0 0 6pt; color: #444 }
    table { width: 100%; border-collapse: collapse; margin-bottom: 8pt }
    th, td { text-align: left; padding: 4pt 5pt; border-bottom: 1px solid #ccc; vertical-align: top }
    thead { display: table-header-group } tr { break-inside: avoid }
  </style></head><body>
    <h1>${escape(t.pdfTitle)}</h1>
    <p>${escape([s.job?.employer, fmt(t.pdfMade, { d: formatDate(s.lang, toKey(new Date())) }), fmt(t.ratesChecked, { d: formatDate(s.lang, CHECKED_ON) })].filter(Boolean).join(' · '))}</p>
    <p>${escape(t.pdfNote)}</p>
    ${body.join('')}${bonuses.join('')}
  </body></html>`;
}
