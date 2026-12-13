const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

// Exercise the actual offline page script without a browser dependency.
const html = readFileSync(__dirname + "/index.html", "utf8");
const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), m => new vm.Script(m[1]));
function page(search = "", copy = false) {
  const elements = {};
  for (const [, id] of html.matchAll(/id="([^"]+)"/g)) {
    elements[id] = {
      style: {}, classList: { toggle() {}, remove() {} },
      addEventListener(event, fn) { this[event] = fn; },
      replaceChildren() { this.innerHTML = ""; }
    };
  }
  const e = elements;
  Object.assign(e.bill, { value: "100000", max: "999999999999" });
  e.salaryPct.value = e.salaryPctNum.value = "100";
  e.basicEx.checked = e.socialMinimum.checked = true;
  e.showVat.checked = false;
  e.pensionRate.value = "0.02";
  const context = vm.createContext({
    document: {
      getElementById: id => e[id], querySelectorAll: () => [],
      createElement: () => ({ select() {} }), body: { appendChild() {}, removeChild() {} },
      execCommand: () => copy
    },
    location: { href: "https://example.org/" + search, search },
    URLSearchParams, history: { replaceState() {} }, navigator: {}, clearTimeout, setTimeout() {}
  });
  scripts.at(-1).runInContext(context);
  return { e, ...context };
}

test("2027 by default, with explicit and legacy 2026 links preserved", () => {
  const p = page();
  assert.equal(p.e.year.value, "2027");
  assert.equal(p.buildParams(), "year=2027");
  assert.equal(page("?bill=11000").e.year.value, "2026");
  p.e.year.value = "2026";
  p.render();
  assert.equal(page("?" + p.buildParams()).e.year.value, "2026");
});

test("annual estimates and dividend-only payouts", () => {
  assert.equal(page().e.finalYear.textContent, "€58,045");
  assert.equal(page("?salary=50&vat=1").e.finalYear.textContent, "€68,947");
  assert.equal(page("?salary=0").calc().finalTakeHome, 78000);
  assert.equal(page("?bill=0").calc().totalTax, 0);
});

test("minimum tax is determined by payment year and links round-trip", () => {
  for (const [year, minimum] of [[2025, 270.60], [2026, 292.38], [2027, 312.18]]) {
    const bill = ((600 + 4.8 + minimum) * 12).toFixed(2);
    const p = page(`?bill=${bill}&year=${year}`);
    const d = p.calc();
    assert.equal(d.gross.toFixed(2), "7200.00");
    assert.equal((d.netSalary / 12).toFixed(2), "578.40");
    assert.equal((d.socialTaxAmt / 12).toFixed(2), minimum.toFixed(2));
    assert.equal(page("?" + p.buildParams()).e.year.value, String(year));
    for (const offset of [-1, 0, 1, 11, 12, 13]) {
      p.e.bill.value = (Math.round(minimum * 1200) + offset) / 100;
      p.render();
      assert.equal(p.e.budgetNote.style.display, offset < 12 ? "block" : "none");
      assert.equal(p.calc().finalTakeHome === undefined, offset < 12);
      const fixed = page(`?year=${year}&bill=${p.e.bill.value}&gross=0.01`).calc();
      assert.equal(fixed.fundingGap, p.calc().fundingGap);
      if (offset === 12) assert.equal(p.calc().gross, 0.12);
    }
  }
  assert.equal(page("?bill=1000").calc().effRate, undefined);
  assert.ok(page("?bill=1000&social_min=0").calc().gross > 0);
});

for (const [year, minimum] of [[2025, 3247.20], [2026, 3508.56], [2027, 3746.16]]) {
test(`no phantom dividends or shortfalls across ${year} salary splits`, () => {
  const { e, calc } = page("?year=" + year);
  for (let bill = 16000; bill <= 150000; bill += 1000) {
    e.bill.value = bill;
    for (let share = 0; share <= 100; share++) {
      e.salaryPct.value = share;
      const d = calc();
      if (share && bill * share / 100 <= minimum) {
        assert.ok(d.fundingGap >= 0);
        continue;
      }
      assert.equal(d.fundingGap, undefined);
      assert.equal(d.dividendBucket, bill * (100 - share) / 100);
      assert.ok(Math.abs(d.totalTax + d.finalTakeHome - bill) < 0.001);
    }
  }
});
}

test("2025 annual exemption tapers with gross wages and dividends received", () => {
  for (const [monthly, allowance] of [[1200, 7848], [1650, 3924], [2100, 0], [3000, 0]]) {
    const bill = (monthly * 12 * 1.338).toFixed(2);
    const p = page(`?year=2025&gross=${monthly}&bill=${bill}`);
    assert.equal(p.calc().exemption, allowance);
    assert.equal(page("?" + p.buildParams()).e.year.value, "2025");
    assert.equal(page(`?year=2025&bill=${bill}`).calc().exemption.toFixed(2), allowance.toFixed(2));
  }
  // €14,400 gross + €7,800 dividends received gives €22,200 of annual income.
  const mixed = page("?year=2025&gross=1200&bill=29267.2");
  assert.equal(mixed.calc().exemption, 2180);
  assert.equal(mixed.calc().incomeTaxAmt.toFixed(2), "2574.35");
  mixed.e.basicEx.checked = false;
  assert.equal(mixed.calc().exemption, 0);
  assert.equal(page("?year=2025&gross=0").calc().exemption, 0);
  assert.equal(page("?year=2025&gross=600").calc().exemption, 0);
});

test("2025 wage warning and midyear VAT change", () => {
  const p = page("?year=2025&gross=885&vat=1");
  assert.match(p.e.wageNote.textContent, /886/);
  assert.match(p.e.vatNote.innerHTML, /23,000.*22%.*24%/);
  p.e.grossInput.value = "886";
  p.render();
  assert.equal(p.e.wageNote.style.display, "none");
});

test("gross pay, expenses, VAT and pension allocations round-trip", () => {
  const p = page("?year=2027&bill=60000&expenses=10000&gross=2000&vat=1&pension_rate=0.06");
  const d = p.calc();
  assert.equal(d.salaryBucket, 32112);
  assert.equal(d.dividendBucket, 17888);
  assert.equal(d.statePension, 960);
  assert.equal(d.pensionAmt, 1440);
  assert.equal(d.netSalary, 19145.28);
  assert.match(p.e.vatNote.innerHTML, /74,400/);
  assert.equal(page("?" + p.buildParams()).buildParams(), p.buildParams());
  assert.equal(page("?gross=2000&pension_rate=0").calc().statePension, 0);
  assert.equal(page("?gross=0").calc().netDividend, 78000);
  assert.equal(page("?gross=600&bill=10900").calc().fundingGap, 103.76);
  assert.equal(page("?bill=50&expenses=51").calc().fundingGap, 1);
  assert.equal(page("?bill=50&expenses=50").calc().finalTakeHome, 0);
});

test("gross mode preserves exact wages and never defaults an invalid split to dividends", () => {
  const p = page("?year=2027&bill=16858.80");
  const { e } = p;
  function switchMode(value) {
    e.mode.value = value;
    e.mode.input();
  }
  switchMode("gross");
  assert.equal(+e.grossInput.value, 1050);
  assert.equal(p.calc().dividendBucket, 0);
  switchMode("percent");
  e.bill.value = 1000;
  e.salaryPct.value = 10;
  switchMode("gross");
  assert.equal(e.grossInput.value, "");
  assert.equal(p.calc().finalTakeHome, undefined);
  assert.equal(page("?" + p.buildParams()).calc().finalTakeHome, undefined);
  e.grossInput.change();
  assert.ok(p.calc().error);
  e.grossInput.value = "0";
  assert.equal(p.calc().netDividend, 780);
  switchMode("percent");
  e.bill.value = 10000;
  switchMode("gross");
  assert.ok(p.calc().error);
  e.grossInput.value = "0";
  switchMode("percent");
  e.salaryPct.value = 100;
  switchMode("gross");
  assert.ok(p.calc().gross > 0);
});

test("year difference follows the selection and skips unfunded comparisons", () => {
  const p = page("?year=2025&gross=2000");
  assert.match(p.e.yearDelta.textContent, /2025 is €1,848.00 less than 2026/);
  p.e.year.value = "2026";
  p.render();
  assert.match(p.e.yearDelta.textContent, /2026 is €1,848.00 more than 2025/);
  p.e.year.value = "2027";
  p.render();
  assert.match(p.e.yearDelta.textContent, /2027 is the same as 2026/);
  p.e.bill.value = 1000;
  p.render();
  assert.doesNotMatch(p.e.yearDelta.textContent, / is |NaN/);
});

test("invalid gross wages stay invalid after blur and sharing", () => {
  const p = page("?year=2027&gross=2000");
  for (const value of ["-10", "0.001", "0.009", "1200.345", "1000000000000"]) {
    p.e.grossInput.value = value;
    p.e.grossInput.input();
    assert.equal(p.calc().finalTakeHome, undefined);
    p.e.grossInput.change();
    assert.equal(p.e.grossInput.value, value);
    assert.match(p.e.budgetNote.textContent, /gross wage/);
    assert.equal(page("?" + p.buildParams()).calc().finalTakeHome, undefined);
  }
  assert.ok(page("?gross=abc").calc().error);
  assert.equal(page("?gross=0").calc().netDividend, 78000);
  assert.equal(page("?gross=1050.01").calc().gross, 12600.12);
});

test("switching back to gross always uses the current salary allocation", () => {
  const p = page("?year=2027&gross=2000");
  for (const share of [50, 0, 100]) {
    p.e.mode.value = "percent";
    p.e.mode.input();
    p.e.salaryPct.value = share;
    p.e.salaryPct.input();
    const expected = p.calc().affordableMonthly;
    p.e.mode.value = "gross";
    p.e.mode.input();
    assert.equal(+p.e.grossInput.value, expected);
  }
});

test("shortfall includes fixed payroll even when expenses alone exceed revenue", () => {
  const query = "?year=2027&bill=1000&expenses=1500";
  assert.equal(page(query + "&gross=2000").calc().fundingGap, 32612);
  assert.equal(page(query + "&gross=600").calc().fundingGap, 11503.76);
  assert.equal(page(query + "&gross=0").calc().fundingGap, 500);
  assert.equal(page(query + "&salary=50").calc().fundingGap, 500);
});

test("year comparison and pinned results survive input changes", () => {
  const { e, render } = page("?year=2027&gross=600");
  assert.match(e.yearDelta.textContent, /185.33 less than 2026/);
  e.pin.click();
  e.bill.value = "10900";
  render();
  assert.match(e.yearDelta.textContent, /2027 · unfunded/);
  assert.match(e.compareRows.innerHTML, /100,000/);
  e.pin.click();
  assert.equal(e.comparison.hidden, true);
  e.bill.value = 100000;
  e.grossInput.value = 996.99;
  render();
  assert.match(e.wageNote.textContent, /997/);
  e.grossInput.value = 997;
  render();
  assert.equal(e.wageNote.style.display, "none");
});

test("percentage limits, legacy VAT links and clipboard fallback", async () => {
  for (const copied of [false, true]) {
    const { e } = page("?ee=1", copied);
    assert.equal(e.showVat.checked, true);
    e.salaryPctNum.value = "125";
    e.salaryPctNum.input();
    assert.equal(+e.salaryPctNum.value, 100);
    await e.shareBtn.click();
    assert.equal(e.shareText.textContent === "Link copied", copied);
  }
});
