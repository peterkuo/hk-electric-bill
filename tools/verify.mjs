import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';
import { loadProfile } from './test-profile.mjs';

const require = createRequire(import.meta.url);
const { messages, matchLanguage, detectLanguage } = require('../locales.js');
const {
  LAW_META,
  isLawReviewDue,
  DEFAULT_STATE,
  PRESET_SCENARIOS,
  parseStrictQuantityInt,
  parseStrictFuelTenths,
  fmtHkdCents,
  fmtSignedHkdCents,
  fmtCentsPerKwh,
  encodeScenarioHash,
  parseScenarioHash,
  evaluateRuntimeWithDrafts,
  computeHkElectric
} = require('../app.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('R219 test scope is versioned, linked and distinguishes draft from verified coverage', t => {
  const plan = loadProfile(process.cwd());
  assert.ok(!plan.reasons.includes('missing'), 'Restore tools/test-profile.json');
  assert.match(read('docs/HANDOFF.md'), /\]\(\.\.\/tools\/test-profile\.json\)/);
  if (plan.status !== 'planned') t.diagnostic('R219 scope pending. Structural verification only. Run test-profile.mjs --require-confirmed before delivery.');
});

test('manual update instructions require a visible update control and HK data-region', () => {
  const page = read('index.html');
  assert.match(page, /<html\b[^>]*\blang="zh-Hant"[^>]*\bdata-region="HK"/);
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A) class HK region UI: zh-Hant + en locales, complete labels, safe fallback to zh-Hant', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'zh-Hant']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages['zh-Hant'])) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(matchLanguage('zh-HK'), 'zh-Hant');
  assert.equal(matchLanguage('zh-TW'), 'zh-Hant');
  assert.equal(matchLanguage('zh-Hant'), 'zh-Hant');
  assert.equal(matchLanguage('en-HK'), 'en');
  assert.equal(detectLanguage(['zh-HK']), 'zh-Hant');
  assert.equal(detectLanguage(['en-GB']), 'en');
  assert.equal(detectLanguage(['fr-FR']), 'zh-Hant');
  assert.equal(detectLanguage([], 'en-US'), 'en');
  assert.equal(detectLanguage([], 'ja-JP'), 'zh-Hant');
});

test('HK 2027 (and historical 2026) CLP Power & HK Electric residential tariff exact matrix accuracy', () => {
  // 1. Default Typical Family (350 kWh/mo, Jan 2027 FCA CLP 42.0¢, HKE 47.3¢)
  const def = computeHkElectric({});
  assert.equal(def.ok, true);
  assert.equal(def.snapshot.ruleSetId, 'hk-elec-2027-01-01');
  assert.equal(def.biMonthlyKwh, 700);
  assert.equal(def.clpBiMonthlyBasicCents, 70170);
  assert.equal(def.clpBiMonthlyRebateCents, 0);
  assert.equal(def.clpBiMonthlyFuelCents, 29400);
  assert.equal(def.clpBiMonthlyCents, 99570);
  assert.equal(def.clpMonthlyEqCents, 49785);
  assert.equal(def.hkeMonthlyBasicCents, 34030);
  assert.equal(def.hkeMonthlyFuelCents, 16555);
  assert.equal(def.hkeMonthlyCents, 50585);
  assert.equal(def.diffHkeMinusClpCents, 800);
  assert.equal(def.cheaperUtility, 'clp');

  // 2. Small Studio (150 kWh/mo -> CLP 300 kWh/2mo with 16.2¢ Energy Saving Rebate)
  const studio = computeHkElectric(PRESET_SCENARIOS['small-studio']);
  assert.equal(studio.clpRebateRateTenths, 162);
  assert.equal(studio.clpBiMonthlyRebateCents, 4860);
  assert.equal(studio.clpBiMonthlyCents, 36090);
  assert.equal(studio.clpMonthlyEqCents, 18045);
  assert.equal(studio.hkeMonthlyCents, 20190);
  assert.equal(studio.cheaperUtility, 'clp');

  // 3. Summer AC (700 kWh/mo)
  const summer = computeHkElectric(PRESET_SCENARIOS['summer-ac']);
  assert.equal(summer.clpBiMonthlyCents, 210820);
  assert.equal(summer.clpMonthlyEqCents, 105410);
  assert.equal(summer.hkeMonthlyCents, 112145);
  assert.equal(summer.cheaperUtility, 'clp');

  // 4. High-Usage Flat (1,200 kWh/mo)
  const high = computeHkElectric(PRESET_SCENARIOS['high-usage-flat']);
  assert.equal(high.clpBiMonthlyCents, 395000);
  assert.equal(high.clpMonthlyEqCents, 197500);
  assert.equal(high.hkeMonthlyCents, 214875);
  assert.equal(high.cheaperUtility, 'clp');

  // 5. CLP Rebate cliff at 400 vs 402 kWh bi-monthly (200 vs 201 kWh/mo)
  const at400 = computeHkElectric({ monthlyKwh: 200 });
  assert.equal(at400.clpRebateRateTenths, 152);
  assert.equal(at400.clpBiMonthlyCents, 48520);
  const at402 = computeHkElectric({ monthlyKwh: 201 });
  assert.equal(at402.clpRebateRateTenths, 0);
  assert.equal(at402.clpBiMonthlyCents, 54900);

  // 6. Zero kWh statutory minimum charges (2027: CLP HK$40.00 / 2 mo, HKE HK$21.50 / mo)
  const zero = computeHkElectric({ monthlyKwh: 0 });
  assert.equal(zero.clpMinApplied, true);
  assert.equal(zero.clpBiMonthlyCents, 4000);
  assert.equal(zero.clpMonthlyEqCents, 2000);
  assert.equal(zero.hkeMinApplied, true);
  assert.equal(zero.hkeMonthlyCents, 2150);
  assert.equal(zero.clpAvgRateTenths, 0);
  assert.equal(zero.hkeAvgRateTenths, 0);

  // 7. HK Electric 5% Super Saver Discount at <= 100 kWh (2027: 87.3¢ + 47.3¢ = 134.6¢ * 0.95)
  const saver = computeHkElectric({ monthlyKwh: 100 });
  assert.equal(saver.hkeSuperSaverApplied, true);
  assert.equal(saver.hkeMonthlyDiscountCents, 673);
  assert.equal(saver.hkeMonthlyCents, 12787);
  assert.equal(saver.clpMonthlyEqCents, 11930);

  // 8. Exact tie case (2027: 150 kWh/mo, CLP fuel 48.0¢, HKE fuel 39.0¢ -> both 126.3¢/kWh)
  const tie = computeHkElectric({ monthlyKwh: 150, clpFuelTenths: 480, hkeFuelTenths: 390 });
  assert.equal(tie.clpMonthlyEqCents, 18945);
  assert.equal(tie.hkeMonthlyCents, 18945);
  assert.equal(tie.biMonthlyDiffHkeMinusClpCents, 0);
  assert.equal(tie.annualDiffCents, 0);
  assert.equal(tie.cheaperUtility, 'tie');

  // 9. Exact bi-monthly winner eliminates false monthly rounding tie (2027: 101 kWh, CLP 30.2¢, HKE 21.2¢)
  const noFalseTie = computeHkElectric({ monthlyKwh: 101, clpFuelTenths: 302, hkeFuelTenths: 212 });
  assert.equal(noFalseTie.clpMonthlyEqCents, 10959);
  assert.equal(noFalseTie.hkeMonthlyCents, 10959);
  assert.equal(noFalseTie.clpBiMonthlyCents, 21917);
  assert.equal(noFalseTie.hkeBiMonthlyEqCents, 21918);
  assert.equal(noFalseTie.biMonthlyDiffHkeMinusClpCents, 1);
  assert.equal(noFalseTie.annualDiffCents, 6);
  assert.equal(noFalseTie.cheaperUtility, 'clp');

  // 10. Single-rounding 5% Super Saver Discount (2027: 38 kWh @ 51.3¢ -> HK$50.03; 17 kWh @ 53.1¢ -> HK$22.67 HKE wins by HK$0.12/yr)
  const sr38 = computeHkElectric({ monthlyKwh: 38, hkeFuelTenths: 513 });
  assert.equal(sr38.hkeMonthlyCents, 5003);
  assert.equal(sr38.hkeMonthlyDiscountCents, 263);
  const sr17 = computeHkElectric({ monthlyKwh: 17, clpFuelTenths: 561, hkeFuelTenths: 531 });
  assert.equal(sr17.hkeMonthlyCents, 2267);
  assert.equal(sr17.clpBiMonthlyCents, 4536);
  assert.equal(sr17.hkeBiMonthlyEqCents, 4534);
  assert.equal(sr17.annualDiffCents, 12);
  assert.equal(sr17.cheaperUtility, 'hke');

  // 11. Historical 2026 ruleSet preserved cleanly (evaluationDate 2026-06-01 & 2026-12-31)
  const hist2026 = computeHkElectric({ monthlyKwh: 350, clpFuelTenths: 485, hkeFuelTenths: 523, evaluationDate: '2026-06-01' });
  assert.equal(hist2026.ok, true);
  assert.equal(hist2026.snapshot.ruleSetId, 'hk-elec-2026-01-01');
  assert.equal(hist2026.hkeMonthlyBasicCents, 33680);
  assert.equal(hist2026.hkeMonthlyCents, 51985);
  assert.equal(hist2026.clpMonthlyEqCents, 52060);
  assert.equal(hist2026.cheaperUtility, 'hke');
  const histZero2026 = computeHkElectric({ monthlyKwh: 0, evaluationDate: '2026-12-31' });
  assert.equal(histZero2026.snapshot.ruleSetId, 'hk-elec-2026-01-01');
  assert.equal(histZero2026.hkeMonthlyCents, 2130);
});

test('strict integer & tenth-cent fuel parsing and formatters (no -HK$0.00)', () => {
  assert.equal(parseStrictQuantityInt('350', { min: 0, max: 10000 }).value, 350);
  assert.equal(parseStrictQuantityInt('７００', { min: 0, max: 10000 }).value, 700);
  for (const bad of ['', '-1', '350.5', '1 2', '10001']) {
    assert.equal(parseStrictQuantityInt(bad, { min: 0, max: 10000 }).ok, false, 'should reject ' + bad);
  }
  assert.equal(parseStrictFuelTenths('48.5', { min: 0, max: 2000 }).value, 485);
  assert.equal(parseStrictFuelTenths('0', { min: 0, max: 2000 }).value, 0);
  for (const bad of ['', '-1.0', '48.55', '1,00.0', '200.1']) {
    assert.equal(parseStrictFuelTenths(bad, { min: 0, max: 2000 }).ok, false, 'should reject ' + bad);
  }
  assert.equal(fmtHkdCents(52060, { lang: 'en' }), 'HK$520.60');
  assert.equal(fmtSignedHkdCents(-75, { lang: 'en' }), '−HK$0.75');
  assert.equal(fmtSignedHkdCents(0, { lang: 'en' }), 'HK$0.00');
  assert.equal(fmtSignedHkdCents(-0, { lang: 'en' }), 'HK$0.00');
  assert.equal(fmtCentsPerKwh(1487, { lang: 'en' }), '148.7¢/kWh');
  assert.equal(fmtCentsPerKwh(1487, { lang: 'zh-Hant' }), '148.7 仙／度');
});

test('draft retraction, scenario hash round-trip & default-deny privacy', () => {
  const badKwh = evaluateRuntimeWithDrafts(DEFAULT_STATE, { monthlyKwh: '10001' });
  assert.equal(badKwh.ok, false);
  assert.equal(badKwh.actionsAllowed, false);
  assert.equal(badKwh.errorDomId, 'monthlyKwhInput');

  const badFuel = evaluateRuntimeWithDrafts(DEFAULT_STATE, { clpFuelTenths: '250.0' });
  assert.equal(badFuel.ok, false);
  assert.equal(badFuel.actionsAllowed, false);
  assert.equal(badFuel.errorDomId, 'clpFuelInput');

  const hash = encodeScenarioHash({ ...PRESET_SCENARIOS['summer-ac'], billingView: 'bimonthly' });
  const parsed = parseScenarioHash(hash);
  assert.deepEqual(parsed, { ...PRESET_SCENARIOS['summer-ac'], billingView: 'bimonthly' });
  assert.equal(parseScenarioHash('#v=invalid'), null);
  assert.equal(parseScenarioHash('#k=20000'), null);

  const appCode = read('app.js');
  assert.match(appCode, /if\s*\(\s*isShareAction\s*&&\s*!includePrivateScenario\s*\)/);
  assert.match(appCode, /url:\s*baseUrl/);
  assert.match(appCode, /derivedOutputIds:\s*DERIVED_OUTPUT_IDS/);
  assert.match(appCode, /'traceRuleVal'/);
  assert.match(appCode, /'cycleHintOut'/);
});

test('LAW_META statutory metadata & Asia/Hong_Kong reviewDue boundary', () => {
  assert.equal(LAW_META.region, 'HK');
  assert.equal(LAW_META.jurisdiction, 'HK');
  assert.equal(LAW_META.taxYear, 2027);
  assert.equal(LAW_META.effectiveFrom, '2027-01-01');
  assert.equal(LAW_META.effectiveTo, '2027-12-31');
  assert.equal(LAW_META.reviewDue, '2028-01-01');
  assert.equal(LAW_META.timeZone, 'Asia/Hong_Kong');
  // HKT is UTC+8: 2027-12-31T15:59:59Z is 23:59:59 HKT; 16:00:00Z is 2028-01-01T00:00:00 HKT
  assert.equal(isLawReviewDue(new Date('2027-12-31T15:59:59Z')), false);
  assert.equal(isLawReviewDue(new Date('2027-12-31T16:00:00Z')), true);
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  const release = read('version.js').trim().match(/^const RELEASE = '(v(?:\d{3}|[1-9]\d{3,}))';$/)?.[1];
  assert.ok(release, 'Unrecognized version.js');
  assert.ok(html.includes(read('version.js').trim()));
  const homeUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/?$/;
  const feedbackUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?/;
  const staticHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.slice(0, m.indexOf('>') + 1))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const badRefs = [];
  for (const m of staticHtml.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    for (const am of m[2].matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const val = (am[2] ?? am[3] ?? am[4] ?? '').trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || val.startsWith('blob:')) continue;
      if (tag === 'a' && am[1].toLowerCase() === 'href' && (homeUrlRe.test(val) || feedbackUrlRe.test(val))) continue;
      badRefs.push(`${tag}[${am[1]}=${val}]`);
    }
  }
  assert.deepEqual(badRefs, [], 'Unexpected external/local href or src in offline.html');
  assert.doesNotMatch(staticHtml, /google-site-verification/i);
  assert.doesNotMatch(html, /goatcounter/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=zh-Hant"/);
  const indexHtml = read('index.html');
  const fbVerMatch = /https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"'<>]*?(?:\?|&amp;|&)v=(v\d{3,})/.exec(indexHtml);
  if (fbVerMatch) assert.equal(fbVerMatch[1], release, 'feedback ?v= must match version.js (R142)');
  assert.match(indexHtml, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(indexHtml.replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(indexHtml, /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {
    document: {
      addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
      getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
    }
  });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.equal(messages.en.checkUpdate, 'Check for updates and install');
  assert.equal(messages['zh-Hant'].checkUpdate, '檢查並安裝更新');
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
  assert.match(messages.en.fixedVersion, /never updates itself/);
  assert.match(messages['zh-Hant'].fixedVersion, /不會自動更新/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true, false]) {
    const link = { href: './offline.html' };
    const urls = [];
    runInNewContext(read('version.js') + '\n' + read('download.js'), {
      document: { getElementById: () => link, addEventListener() {} },
      installedMode: true, window: { caches: {} }, navigator: { serviceWorker: { ready: Promise.resolve({ scope: 'https://example.org/app/' }) } },
      caches: {
        match: async (url, options) => {
          assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
          return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
        }
      },
      URL: { createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; } }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match: async () => version(installed),
    addAll: async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {
    registration: { scope: 'https://example.org/app/' },
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting() {}, clients: { claim() {} }
  };
  runInNewContext(read('sw.js'), {
    self, Request: class {},
    caches: { open: async () => cache, keys: async () => ['webapp:https://example.org/other/:manual'] },
    fetch: async url => { calls.push(url); return version(online); }
  });
  let ready;
  const event = { waitUntil(p) { ready = p; }, ports: [{ postMessage: n => replies.push(n) }] };
  for (const stage of ['install', 'activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2, 3, 4]) {
    events.message({ ...event, data: 'check-and-update' });
    await ready;
  }
  assert.deepEqual(calls, ['./version.js', './version.js', 'install', './version.js', 'install']);
  assert.deepEqual(replies, [2, 3, null]);
  assert.equal(installed, 3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const [guard, expected] of [[undefined, 0], [() => true, 1], [() => false, 0], [() => { throw Error('busy'); }, 0]]) {
    let checks = 0, reloads = 0;
    const hint = { dataset: { text: 'browserUpdates' } };
    const elements = { update: {}, updateStatus: { dataset: {} }, language: { addEventListener() {} } };
    const document = {
      documentElement: { lang: 'zh-Hant' }, visibilityState: 'visible',
      getElementById: id => elements[id], querySelector: q => q === '[data-text="browserUpdates"]' ? hint : q === 'dialog' ? { open: true } : null
    };
    const active = {
      postMessage(message, [port]) {
        assert.equal(message, 'check-and-update');
        checks++;
        port.postMessage(10);
      }
    };
    const navigator = { standalone: true, serviceWorker: { controller: active, register: async () => ({}), ready: Promise.resolve({ active }) } };
    runInNewContext(read('site.js'), {
      document, navigator, messages, RELEASE: 'v009', webAppCanReload: guard,
      matchLanguage: () => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location: { protocol: 'https:', search: '', reload: () => reloads++ }
    });
    assert.equal(hint.dataset.text, 'updates');
    assert.equal(hint.textContent, messages['zh-Hant'].updates);
    assert.equal(checks, 0);
    await elements.update.onclick();
    assert.equal(checks, 1);
    assert.equal(reloads, expected);
    assert.equal(elements.updateStatus.textContent, messages['zh-Hant'].updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names (all 18 languages)', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  validateDirectoryNames(names, 'hk-electric-bill');
});

test('browser launches advance independently from installed windows, including offline retries', async () => {
  const scope = 'https://example.org/app/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0, broken = false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { if (broken) throw Error('offline'); state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), {
    self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); }
  });
  async function open(search) {
    let result;
    events.fetch({ request: { url: scope + search, mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
    return (await result).text();
  }
  assert.match(await open('?lang=en'), /navigator.standalone/);
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 0);
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 1);
  online = 3; broken = true;
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 2);
  broken = false;
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 2);
  assert.match(await open('?__launch=browser'), /__assets=browser.*3$/);
  assert.deepEqual(state, { manual: 1, browser: 3 });
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/hk-electric-bill/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=en&room=private#private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/hk-electric-bill/');
    assert.equal(u.searchParams.get('t'), 'hk-electric-bill');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///hk-electric-bill/index.html', 'http://localhost/hk-electric-bill/',
    'https://example.org/hk-electric-bill/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page, /src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker, /\.\/history\//);
  assert.doesNotMatch(read('offline.html'), /id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle', 'pastCurrent', 'pastHint', 'openPast', 'savePast', 'pastAll',
      'pastLoading', 'pastEmpty', 'pastUnavailable']) assert.ok(t[key]?.trim(), key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version, /^v\d{3,}$/);
  for (const { version, date, commit } of rows) {
    assert.match(version, /^v\d{3,}$/);
    assert.ok(!blocked.includes(version), version + ' is blocked');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit, /^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number > 0 && number < previous);
    previous = number;
    const file = version + '.html';
    files.push(file);
    const html = read('history/' + file);
    assert.ok(html.includes("const RELEASE = '" + version + "';"));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
    assert.match(html, /MIT License/);
    assert.doesNotMatch(html, /serviceWorker|goatcounter|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/(?:localStorage\.\w+|indexedDB\.open)\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:hk-electric-bill:" + version + ":' + "), file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(), files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html.replace('</body>', '<script>fetch(url)</script></body>'), version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html.replace('</body>', '<script>localStorage.clear()</script></body>'), version, license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const tag of read('index.html').replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b[^>]*>/gi)) {
    const src = /\ssrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i.exec(tag[0]);
    if (!src) continue;
    const url = src[1] || src[2] || src[3];
    if (/^(?:https?:|data:|\/\/)/i.test(url)) continue;
    const rel = decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel) && existsSync(rel), 'Missing or blocked local script: ' + rel);
  }
  for (const f of files) {
    if (f === './') continue;
    const rel = f.split(/[?#]/)[0].replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});
