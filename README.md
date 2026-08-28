# Estonian OÜ Salary Calculator

A simple, single-page calculator for estimating your **take-home pay** from an Estonian
private limited company (OÜ), when you pay yourself with a mix of **monthly salary** and
**dividends** (paid out yearly or bi-yearly).

👉 **Live:** https://th0masl.github.io/estonia-ou-salary-calculator/

Everything runs in your browser — no backend, no tracking, no data leaves your machine.

## What it does

You enter:

- the **annual company funds available** after VAT and business expenses, and
- the **share paid as salary** (the rest goes to dividends).

It shows the full breakdown — employer taxes, gross/net wage, dividend tax — and your
**final yearly and monthly take-home**, plus your effective tax & contribution rate.

Options:

- **Basic exemption** — the 2026 flat €700/mo (€8,400/yr) tax-free allowance.
- **VAT illustration** — shows 24% VAT on top for a standard-rated domestic supply (actual VAT treatment depends on registration, supply type and place-of-supply rules).
- **Minimum social tax** — applies the employment-contract minimum and can be disabled when a statutory exception applies.
- **II-pillar rate** — supports 0%, 2%, 4% and 6% employee contribution rates.

**Shareable links:** every input is captured in the page URL — use the **Copy shareable link** button to send a pre-filled calculation to someone.

## Tax rates (2026)

All rates live in the `R = { ... }` object near the top of the `<script>` in
[`index.html`](index.html) — edit there to update for a new tax year.

| Item | Rate |
|---|---|
| Employer social tax | 33% |
| Employer / employee unemployment | 0.8% / 1.6% |
| Funded pension (II pillar) | 0%, 2%, 4% or 6% |
| Personal income tax | 22% |
| Dividend tax (22/78 system) | 22% of gross |
| Basic exemption | €8,400 / yr |
| Standard Estonian VAT | 24% |

The model assumes a regular Estonian employment contract paid evenly through the year. A
management-board fee, cross-border social-security coverage, statutory minimum-social-tax
exceptions, or non-resident status can produce a different result. Dividends must come from
distributable profit and must not replace commercially appropriate remuneration for active work.

## Run locally

It's a single static file — just open `index.html` in a browser, or serve it:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Disclaimer

Estimates only, based on Estonian tax rules effective 2026. The funded pension (II pillar)
is withheld from salary — it lowers take-home cash here but is your own retirement savings,
not a tax. This is **not tax advice** — verify with the
[Estonian Tax and Customs Board](https://www.emta.ee/en) or your accountant.
