# Estonian OÜ Salary Calculator

A simple, single-page calculator for estimating your **take-home pay** from an Estonian
private limited company (OÜ), when you pay yourself with a mix of **monthly salary** and
**dividends** (paid out yearly or bi-yearly).

👉 **Live:** https://th0masl.github.io/estonia-ou-salary-calculator/

Calculations run in the browser. Shared URLs contain your inputs, which can appear in
browser history and hosting logs when a link is opened or reloaded.

## What it does

You enter:

- the **payment year** (2027 by default, with 2025 and 2026 selectable),
- **annual revenue excluding VAT** and **operating expenses** excluding your payroll and recoverable VAT, and
- either a **salary cost percentage** or a **monthly gross wage**. Remaining funds are allocated to dividends.

It shows the full breakdown — employer taxes, gross/net wage, dividend tax — and your
**final yearly and monthly take-home**, plus your effective tax & contribution rate on funds after expenses.
The state’s 4% II-pillar allocation for members is included in social tax and is shown separately.
On phones, choose year, month, day or hour above the breakdown.

The year comparison applies all three years’ rules to the same inputs. Pin one scenario
to compare it with your live results. The pin lasts until cleared or reloaded and is
excluded from shared links.

Options:

- **Basic exemption** — up to €654/mo in 2025 and a flat €700/mo from 2026.
  The [2025 annual exemption](https://www.emta.ee/en/private-client/taxes-and-payment/tax-incentives/calculation-basic-exemption)
  is €7,848 through €14,400 of annual income and decreases linearly to zero at €25,200.
  The estimate assumes a person below pensionable age whose only income is the modeled
  gross salary and net dividends received that year. Monthly figures average the annual
  result after tax reconciliation and may differ from payroll withholding.
- **VAT illustration** — assumes evenly earned revenue in 2025 ([22% through June, 24% from July](https://www.emta.ee/en/business-client/taxes-and-payment/value-added-tax/vat-rates-and-supply-exempt-tax/standard-vat-rate)) and shows 24% from 2026 for a standard-rated domestic supply (actual VAT treatment depends on registration, supply type and place-of-supply rules).
- **Minimum social tax** — applies the employment-contract minimum and can be disabled when a statutory exception applies.
- **II-pillar rate** — supports 0%, 2%, 4% and 6% employee contribution rates.

**Shareable links:** new links include the selected year. Older links with calculator inputs but no year keep their original 2026 rates.
For links created before expenses were added, the amount already represents available
funds. Leave expenses at zero to avoid subtracting them twice. VAT is illustrated on revenue.

## Tax rates (2025–2027)

The [2025 full-time minimum wage](https://www.riigiteataja.ee/akt/121122024026) was €886/month.
See [EMTA’s 2025 rates](https://www.emta.ee/en/business-client/taxes-and-payment/income-and-social-taxes/tax-rates) and [2026–2027 rates](https://emta.ee/eraklient/maksud-ja-tasumine/tulu-deklareerimine/maksumaarad).
The calculator splits the budget in cents and estimates annual totals before monthly
payroll rounding. It suppresses results for unfunded scenarios, including a positive
salary allocation that cannot cover €0.01 gross per month plus employer taxes.
The [2027 wage agreement](https://employers.ee/2027-aasta-alampalk-on-997-eurot/)
of €997/month is advisory here. It does not change the [€946 social tax base](https://www.emta.ee/uudised/maksumuudatused-2027-aastal).

| Item | Rate |
|---|---|
| Employer social tax | 33% |
| Monthly minimum social tax (2025 / 2026 / 2027) | €270.60 / €292.38 / €312.18 |
| Employer / employee unemployment | 0.8% / 1.6% |
| Funded pension (II pillar) | 0%, 2%, 4% or 6% |
| Personal income tax | 22% |
| Dividend tax (22/78 system) | 22% of gross |
| Basic exemption | Up to €7,848 in 2025, €8,400 / yr from 2026 |
| Standard Estonian VAT | 22% through June 2025, then 24% |

The model assumes a regular Estonian employment contract paid evenly through the year. A
management-board fee, cross-border social-security coverage, statutory minimum-social-tax
exceptions, or non-resident status can produce a different result. Dividends must come from
distributable profit and must not replace commercially appropriate remuneration for active work.

## Run locally

Keep `tokens.css` beside `index.html`. Open the HTML directly or serve the folder locally:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Run `node --test calculator.test.cjs browser.test.cjs` with Node.js 22+ and Google Chrome.
Set `CHROME` to an alternative Chromium executable if needed. The calculator tests alone
require only Node.js.

## Disclaimer

Estimates only, based on Estonian tax rules for the selected payment year. The funded pension (II pillar)
is withheld from salary — it lowers take-home cash here but is your own retirement savings,
not a tax. This is **not tax advice** — verify with the
[Estonian Tax and Customs Board](https://www.emta.ee/en) or your accountant.
