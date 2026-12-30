# Mo Lapey

Offline payslip checker for Mauritius, based on the Workers' Rights Act 2019.

- `npx expo start --go --lan` runs it in Expo Go (SDK 58)
- `npm test` checks the calculations
- `npm run typecheck` and `npm run lint`

`src/lib/pay.ts` holds all the calculations and the saved data shape. `src/lib/rules.ts` holds every number that comes from the law.

<!-- screenshots:start -->
<table>
  <tr>
    <td align="center" valign="top"><img src="docs/screenshots/payslips.png" width="240" alt="Every payslip, checked"><br>Every payslip, checked</td>
    <td align="center" valign="top"><img src="docs/screenshots/payslip.png" width="240" alt="What does not match, and why"><br>What does not match, and why</td>
    <td align="center" valign="top"><img src="docs/screenshots/overtime.png" width="240" alt="Your own overtime notes"><br>Your own overtime notes</td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/screenshots/leave.png" width="240" alt="Leave earned and taken"><br>Leave earned and taken</td>
    <td align="center" valign="top"><img src="docs/screenshots/bonus.png" width="240" alt="The year-end bonus to expect"><br>The year-end bonus to expect</td>
  </tr>
</table>

<sub>Rendered in a browser. System controls look different on a phone.</sub>
<!-- screenshots:end -->

## How open questions were settled

- **Sundays** count as 1.5x. Section 2 defines "week day" as any day other than a public holiday.
- **Bonus earnings** (section 2) include basic pay, overtime and pay for work such as commission or productivity pay. Transport, meal and similar allowances are left out. Wage orders can count more.
- **All-in contracts:** setup asks for the maximum hours in the agreement (section 24(5)) and takes them off.
- **Public holidays for monthly-paid staff:** not settled. The app shows the full 2x and says basic pay may cover part of it.
- **Sector wage orders** were not read. The app says a sector may have better terms.
- Sections 24, 25 and 45 to 47 stop at basic pay of Rs 600,000 a year. Section 54 has its own limit of Rs 100,000 a month.

## Before a release build

- Have someone who knows Mauritian labour law check the answers above and the worked cases.
- Have a fluent speaker check the Kreol in `src/lib/i18n.ts`.
- The minimum wages come from a secondary source. Check them, and review `rules.ts` each January and July.
- `app.json` blocks the `INTERNET` permission. A development build needs it to reach Metro, so remove that line for one.
