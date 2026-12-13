const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { rm } = require("node:fs/promises");
const { mkdtempSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

// Chrome DevTools Protocol over private pipes. No server or network needed.
test("offline calculator, shared URLs, themes and responsive breakdown", { timeout: 30000 }, async t => {
  const profile = mkdtempSync(join(tmpdir(), "salary-test-"));
  const chrome = spawn(process.env.CHROME || "google-chrome", [
    "--headless", "--no-first-run", "--remote-debugging-pipe", "--user-data-dir=" + profile
  ], { stdio: ["ignore", "ignore", "inherit", "pipe", "pipe"] });
  t.after(async () => {
    if (chrome.kill()) await once(chrome, "exit");
    await rm(profile, { recursive:true, force:true, maxRetries:8 });
  });
  let buffer = "", id = 0, sessionId;
  const pending = new Map();
  chrome.stdio[4].setEncoding("utf8").on("data", chunk => {
    const messages = (buffer + chunk).split("\0");
    buffer = messages.pop();
    for (const raw of messages) {
      const m = JSON.parse(raw);
      pending.get(m.id)?.(m);
      pending.delete(m.id);
    }
  });
  async function send(method, params = {}) {
    const reply = new Promise(resolve => pending.set(++id, resolve));
    chrome.stdio[3].write(JSON.stringify({ id, sessionId, method, params }) + "\0");
    const m = await reply;
    assert.ifError(m.error);
    return m.result;
  }
  const { targetId } = await send("Target.createTarget", { url:"about:blank" });
  ({ sessionId } = await send("Target.attachToTarget", { targetId, flatten:true }));
  async function evaluate(expression) {
    const r = await send("Runtime.evaluate", { expression, returnByValue:true });
    assert.ifError(r.exceptionDetails);
    return r.result.value;
  }
  async function open(url) {
    await send("Page.navigate", { url });
    for (let i = 0; i < 100; i++) {
      if (await evaluate('document.readyState === "complete" && (!!document.querySelector("#rows tr") || !!document.querySelector("#budgetNote")?.offsetWidth)')) return;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    assert.fail("Calculator did not load");
  }
  const url = pathToFileURL(join(__dirname, "index.html")).href;
  await open(url);
  assert.equal(await evaluate("year.value"), "2027");
  const change = (id, value, event = "input") => evaluate(
    `$("${id}").value = "${value}"; $("${id}").dispatchEvent(new Event("${event}"))`);
  await change("bill", 1000);
  await change("mode", "gross");
  assert.equal(await evaluate("grossInput.value"), "");
  await open(await evaluate("shareURL()"));
  assert.equal(await evaluate("grossInput.value"), "");
  assert.equal(await evaluate('$("rows").children.length'), 0);
  await change("grossInput", 0);
  assert.equal(await evaluate("calc().netDividend"), 780);
  for (const value of ["-10", "0.001"]) {
    await change("grossInput", value);
    await change("grossInput", value, "change");
    await open(await evaluate("shareURL()"));
    assert.equal(await evaluate("grossInput.value"), value);
    assert.equal(await evaluate('$("rows").children.length'), 0);
    assert.match(await evaluate('$("budgetNote").innerText'), /whole cents/);
  }
  await change("grossInput", 2000);
  await change("expenses", 1500);
  assert.match(await evaluate('$("budgetNote").innerText'), /€32,612.00/);
  await open(url + "?year=2027&bill=16858.8");
  await change("mode", "gross");
  assert.equal(await evaluate("grossInput.value"), "1050");
  assert.equal(await evaluate("calc().dividendBucket"), 0);
  await change("mode", "percent");
  await change("year", 2025);
  await change("bill", 26492.40);
  await open(await evaluate("shareURL()"));
  assert.equal(await evaluate("year.value"), "2025");
  assert.equal(await evaluate("calc().exemption.toFixed(2)"), "3924.00");
  await change("bill", 100000);
  await change("salaryPct", 50);
  assert.equal(await evaluate('salaryPctNum.value'), "50");
  await change("mode", "gross");
  assert.equal(await evaluate("grossInput.value"), "3114.1");
  await change("grossInput", 2000);
  await change("expenses", 5000);
  const shared = await evaluate("shareURL()");
  await open(shared);
  assert.equal(await evaluate("mode.value"), "gross");
  assert.equal(await evaluate("calc().dividendBucket"), 62888);
  await evaluate('$("pin").click()');
  await change("grossInput", 2500);
  assert.match(await evaluate('$("compareRows").innerText'), /24,000.*30,000/);
  for (const width of [320, 390, 600, 768, 1024, 1440]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height:900, deviceScaleFactor:1, mobile:width <= 600 });
    for (const value of ["dark", "light"]) {
      await send("Emulation.setEmulatedMedia", { features:[{ name:"prefers-color-scheme", value }] });
      await send("Runtime.evaluate", { expression:"new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))", awaitPromise:true });
      assert.equal(await evaluate("getComputedStyle(bill).colorScheme"), value);
      assert.ok(await evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth"));
      if (width <= 600) {
        for (const period of ["hour", "day", "month", "year"]) {
          await change("period", period, "change");
          assert.deepEqual(await evaluate('[...$("breakdown").querySelectorAll("th")].filter(h => h.offsetWidth).map(h => h.textContent.toLowerCase())'), ["breakdown", period]);
          assert.ok(await evaluate('$("breakdown").scrollWidth <= $("breakdown").parentNode.clientWidth'));
        }
      } else assert.equal(await evaluate('$("period").offsetWidth'), 0);
      if (process.env.SHOTS) {
        const { data } = await send("Page.captureScreenshot", { captureBeyondViewport:true });
        writeFileSync(join(process.env.SHOTS, width + "-" + value + ".png"), Buffer.from(data, "base64"));
      }
    }
  }
  await evaluate('document.querySelector("[data-theme-choice=dark]").click()');
  assert.equal(await evaluate("getComputedStyle(bill).colorScheme"), "dark");
  await change("expenses", 99999);
  assert.equal(await evaluate('$("rows").children.length'), 0);
  assert.ok(await evaluate('$("budgetNote").offsetWidth'));
});
