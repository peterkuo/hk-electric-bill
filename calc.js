'use strict';

// Single-source-of-truth adapter delegating all Hong Kong 2027 (and historical 2026) CLP Power (bi-monthly 7-block + Energy Saving Rebate)
// and HK Electric (monthly 7-block) residential electricity bill calculations to calculator-kit + descriptor.
const HkElectricCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const HK_PARAMS = DESCRIPTOR.params.hk2027;
const ACTIVE_RULESET = DESCRIPTOR.ruleSets.find(rs => rs.id === 'hk-elec-2027-01-01') || DESCRIPTOR.ruleSets[DESCRIPTOR.ruleSets.length - 1];

// Annual statutory checkpoint, not a hard lockout (R130/R196).
const LAW_META = Object.freeze({
  region: 'HK',
  jurisdiction: DESCRIPTOR.LAW_META.jurisdiction,
  taxYear: Number(DESCRIPTOR.LAW_META.taxYear),
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  effectiveTo: DESCRIPTOR.LAW_META.effectiveTo,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  timeZone: DESCRIPTOR.LAW_META.timeZone,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function getHkIsoDate(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: LAW_META.timeZone || 'Asia/Hong_Kong',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now).map(p => [p.type, p.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function isLawReviewDue(now = new Date()) {
  return getHkIsoDate(now) >= LAW_META.reviewDue;
}

const BILLING_VIEWS = Object.freeze(['monthly', 'bimonthly']);
const QUICK_KWH = Object.freeze([150, 275, 350, 700, 1200]);

const MAX_MONTHLY_KWH = Number(HK_PARAMS.maxMonthlyKwh);
const MAX_FUEL_TENTHS = Number(HK_PARAMS.maxFuelTenths);

// Latest verified Jan 2027 official monthly Fuel Cost Adjustment / Fuel Clause Charge (in tenth-cents/kWh).
const DEFAULT_CLP_FUEL_TENTHS = 420; // 42.0 ¢/kWh (Jan 2027 official; Jan 2026 baseline: 39.4 ¢/kWh)
const DEFAULT_HKE_FUEL_TENTHS = 473; // 47.3 ¢/kWh (Jan 2027 official; Jan 2026 baseline: 35.4 ¢/kWh)

const DEFAULT_STATE = Object.freeze({
  billingView: 'monthly',
  monthlyKwh: 350,
  clpFuelTenths: DEFAULT_CLP_FUEL_TENTHS,
  hkeFuelTenths: DEFAULT_HKE_FUEL_TENTHS
});

const PRESET_SCENARIOS = Object.freeze({
  'small-studio': Object.freeze({
    billingView: 'monthly',
    monthlyKwh: 150,
    clpFuelTenths: DEFAULT_CLP_FUEL_TENTHS,
    hkeFuelTenths: DEFAULT_HKE_FUEL_TENTHS
  }),
  'typical-family': Object.freeze({
    billingView: 'monthly',
    monthlyKwh: 350,
    clpFuelTenths: DEFAULT_CLP_FUEL_TENTHS,
    hkeFuelTenths: DEFAULT_HKE_FUEL_TENTHS
  }),
  'summer-ac': Object.freeze({
    billingView: 'monthly',
    monthlyKwh: 700,
    clpFuelTenths: DEFAULT_CLP_FUEL_TENTHS,
    hkeFuelTenths: DEFAULT_HKE_FUEL_TENTHS
  }),
  'high-usage-flat': Object.freeze({
    billingView: 'monthly',
    monthlyKwh: 1200,
    clpFuelTenths: DEFAULT_CLP_FUEL_TENTHS,
    hkeFuelTenths: DEFAULT_HKE_FUEL_TENTHS
  })
});

function parseStrictQuantityInt(raw, { min = 0, max = MAX_MONTHLY_KWH } = {}) {
  if (typeof raw !== 'string') {
    return { ok: false, status: 'invalid', reason: 'not-string', value: null };
  }
  const norm = raw.trim().replace(/[\uFF10-\uFF19]/g, ch => String(ch.charCodeAt(0) - 0xFF10));
  if (!norm) {
    return { ok: false, status: 'missing', reason: 'empty', value: null };
  }
  if (/[\s,._]/.test(norm)) {
    return { ok: false, status: 'invalid', reason: 'grouping-or-decimal-disabled', value: null };
  }
  const parsed = CK.parseStrictInputNumber(norm, {
    digits: 0,
    decimal: '.',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') {
    return { ok: false, status: parsed.status, reason: parsed.reason || parsed.status, value: null };
  }
  return {
    ok: true,
    status: 'ok',
    reason: null,
    value: CK.toSafeIntegerOrThrow(parsed.value)
  };
}

function parseStrictFuelTenths(raw, { min = 0, max = MAX_FUEL_TENTHS } = {}) {
  if (typeof raw !== 'string') {
    return { ok: false, status: 'invalid', reason: 'not-string', value: null };
  }
  const norm = raw.trim()
    .replace(/[\uFF10-\uFF19]/g, ch => String(ch.charCodeAt(0) - 0xFF10))
    .replace(/\uFF0E/g, '.');
  if (!norm) {
    return { ok: false, status: 'missing', reason: 'empty', value: null };
  }
  if (/[\s,_]/.test(norm)) {
    return { ok: false, status: 'invalid', reason: 'grouping-disabled', value: null };
  }
  const parsed = CK.parseStrictInputNumber(norm, {
    digits: 1,
    decimal: '.',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') {
    return { ok: false, status: parsed.status, reason: parsed.reason || parsed.status, value: null };
  }
  return {
    ok: true,
    status: 'ok',
    reason: null,
    value: CK.toSafeIntegerOrThrow(parsed.value)
  };
}

function formatTenthsInput(tenths) {
  const n = Math.max(0, Math.round(Number(tenths) || 0));
  const whole = Math.floor(n / 10);
  const frac = n % 10;
  return `${whole}.${frac}`;
}

function fmtCentsPerKwh(tenths, { lang = 'zh-Hant' } = {}) {
  const str = formatTenthsInput(tenths);
  return lang === 'en' ? `${str}¢/kWh` : `${str} 仙／度`;
}

function fmtHkdCents(cents, { signed = false, lang = 'zh-Hant' } = {}) {
  const locale = lang === 'en' ? 'en-HK' : 'zh-HK';
  return CK.formatMoneyBidi(cents, {
    symbol: 'HK$',
    suffix: '',
    digits: 2,
    forceDecimals: true,
    signed,
    locale,
    isRtl: false
  });
}

function fmtSignedHkdCents(cents, { lang = 'zh-Hant' } = {}) {
  return fmtHkdCents(cents, { signed: true, lang });
}

function fmtInt(n, { lang = 'zh-Hant' } = {}) {
  const num = Math.round(Number(n) || 0);
  const mag = Math.abs(num);
  const neg = num < 0 && mag > 0 ? '−' : '';
  const locale = lang === 'en' ? 'en-HK' : 'zh-HK';
  return `${neg}${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(mag)}`;
}

function clampInt(val, min, max, fallback) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, Math.round(val)));
}

function normalizeStateRuntime(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  return {
    billingView: BILLING_VIEWS.includes(obj.billingView) ? obj.billingView : DEFAULT_STATE.billingView,
    monthlyKwh: clampInt(obj.monthlyKwh, 0, MAX_MONTHLY_KWH, DEFAULT_STATE.monthlyKwh),
    clpFuelTenths: clampInt(obj.clpFuelTenths, 0, MAX_FUEL_TENTHS, DEFAULT_STATE.clpFuelTenths),
    hkeFuelTenths: clampInt(obj.hkeFuelTenths, 0, MAX_FUEL_TENTHS, DEFAULT_STATE.hkeFuelTenths)
  };
}

function detectMatchingPreset(st) {
  if (!st || typeof st !== 'object') return null;
  for (const [key, p] of Object.entries(PRESET_SCENARIOS)) {
    if (
      st.monthlyKwh === p.monthlyKwh &&
      st.clpFuelTenths === p.clpFuelTenths &&
      st.hkeFuelTenths === p.hkeFuelTenths
    ) {
      return key;
    }
  }
  return null;
}

function encodeScenarioHash(cleanState) {
  const s = normalizeStateRuntime(cleanState);
  const p = new URLSearchParams({
    v: s.billingView === 'bimonthly' ? '2' : '1',
    k: String(s.monthlyKwh),
    cf: String(s.clpFuelTenths),
    hf: String(s.hkeFuelTenths)
  });
  return '#' + p.toString();
}

function parseScenarioHash(hashStr) {
  if (typeof hashStr !== 'string' || hashStr.length < 2) return null;
  try {
    const raw = hashStr.startsWith('#') ? hashStr.slice(1) : hashStr;
    const p = new URLSearchParams(raw);
    if (!p.has('v') && !p.has('k') && !p.has('cf') && !p.has('hf')) return null;

    const vParam = p.get('v');
    let billingView = DEFAULT_STATE.billingView;
    if (vParam !== null) {
      if (vParam === '1' || vParam === 'monthly') billingView = 'monthly';
      else if (vParam === '2' || vParam === 'bimonthly') billingView = 'bimonthly';
      else return null;
    }

    const parseBoundedIntParam = (key, min, max, fallback) => {
      if (!p.has(key)) return fallback;
      const v = p.get(key);
      if (!/^\d+$/.test(v)) return null;
      const n = Number(v);
      if (!Number.isSafeInteger(n) || n < min || n > max) return null;
      return n;
    };

    const k = parseBoundedIntParam('k', 0, MAX_MONTHLY_KWH, DEFAULT_STATE.monthlyKwh);
    const cf = parseBoundedIntParam('cf', 0, MAX_FUEL_TENTHS, DEFAULT_STATE.clpFuelTenths);
    const hf = parseBoundedIntParam('hf', 0, MAX_FUEL_TENTHS, DEFAULT_STATE.hkeFuelTenths);
    if ([k, cf, hf].some(x => x === null)) return null;

    return normalizeStateRuntime({
      billingView,
      monthlyKwh: k,
      clpFuelTenths: cf,
      hkeFuelTenths: hf
    });
  } catch {
    return null;
  }
}

const RUNTIME_FIELD_SPECS = Object.freeze([
  {
    stateKey: 'monthlyKwh',
    domId: 'monthlyKwhInput',
    kind: 'int',
    min: 0,
    max: MAX_MONTHLY_KWH
  },
  {
    stateKey: 'clpFuelTenths',
    domId: 'clpFuelInput',
    kind: 'fuel',
    min: 0,
    max: MAX_FUEL_TENTHS
  },
  {
    stateKey: 'hkeFuelTenths',
    domId: 'hkeFuelInput',
    kind: 'fuel',
    min: 0,
    max: MAX_FUEL_TENTHS
  }
]);

function projectSnapshotToResult(cleanState, snapshot, dateCtx) {
  const out = snapshot.outputs;
  const intOut = k => CK.toSafeIntegerOrThrow(out[k]);
  const cheaperCode = intOut('cheaperCode');
  const cheaperUtility = cheaperCode > 0 ? 'clp' : (cheaperCode < 0 ? 'hke' : 'tie');
  return {
    ok: true,
    status: 'ok',
    actionsAllowed: true,
    state: cleanState,
    snapshot,
    dateCtx,
    biMonthlyKwh: intOut('biMonthlyKwh'),
    clpBiMonthlyBasicCents: intOut('clpBiMonthlyBasicCents'),
    clpBiMonthlyRebateCents: intOut('clpBiMonthlyRebateCents'),
    clpBiMonthlyFuelCents: intOut('clpBiMonthlyFuelCents'),
    clpBiMonthlyCents: intOut('clpBiMonthlyCents'),
    clpMonthlyEqCents: intOut('clpMonthlyEqCents'),
    clpMinApplied: intOut('clpMinApplied') === 1,
    clpRebateRateTenths: intOut('clpRebateRateTenths'),
    clpAvgRateTenths: intOut('clpAvgRateTenths'),
    clpMarginalBasicTenths: intOut('clpMarginalBasicTenths'),
    hkeMonthlyBasicCents: intOut('hkeMonthlyBasicCents'),
    hkeMonthlyFuelCents: intOut('hkeMonthlyFuelCents'),
    hkeMonthlyDiscountCents: intOut('hkeMonthlyDiscountCents'),
    hkeSuperSaverApplied: intOut('hkeSuperSaverApplied') === 1,
    hkeMonthlyCents: intOut('hkeMonthlyCents'),
    hkeBiMonthlyEqCents: intOut('hkeBiMonthlyEqCents'),
    hkeMinApplied: intOut('hkeMinApplied') === 1,
    hkeAvgRateTenths: intOut('hkeAvgRateTenths'),
    hkeMarginalBasicTenths: intOut('hkeMarginalBasicTenths'),
    clpDisplayCents: intOut('clpDisplayCents'),
    hkeDisplayCents: intOut('hkeDisplayCents'),
    biMonthlyDiffHkeMinusClpCents: intOut('biMonthlyDiffHkeMinusClpCents'),
    annualDiffCents: intOut('annualDiffCents'),
    diffHkeMinusClpCents: intOut('diffHkeMinusClpCents'),
    absDiffCents: intOut('absDiffCents'),
    cheaperCode,
    cheaperUtility
  };
}

function evaluateRuntimeWithDrafts(state = DEFAULT_STATE, drafts = {}, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const dateCtx = CK.resolveUiEvaluationDate(DESCRIPTOR, options.evaluationDate, now);
  if (dateCtx.status === 'notApplicable') {
    return {
      ok: false,
      status: 'notApplicable',
      errorDomId: null,
      errorKind: 'date',
      reason: dateCtx.reason,
      actionsAllowed: false,
      snapshot: null,
      dateCtx
    };
  }

  const cleanRuntime = normalizeStateRuntime(state);

  for (const fSpec of RUNTIME_FIELD_SPECS) {
    if (Object.hasOwn(drafts, fSpec.stateKey)) {
      const rawDraft = drafts[fSpec.stateKey] === '__BAD_INPUT__' ? '' : String(drafts[fSpec.stateKey]);
      const parsed = fSpec.kind === 'fuel'
        ? parseStrictFuelTenths(rawDraft, { min: fSpec.min, max: fSpec.max })
        : parseStrictQuantityInt(rawDraft, { min: fSpec.min, max: fSpec.max });
      if (!parsed.ok) {
        return {
          ok: false,
          status: parsed.status,
          errorDomId: fSpec.domId,
          errorKind: fSpec.kind,
          reason: parsed.reason,
          actionsAllowed: false,
          snapshot: null,
          dateCtx
        };
      }
      cleanRuntime[fSpec.stateKey] = parsed.value;
    }
  }

  const engineInputs = {
    billingView: cleanRuntime.billingView,
    monthlyKwh: String(cleanRuntime.monthlyKwh),
    clpFuelTenths: formatTenthsInput(cleanRuntime.clpFuelTenths),
    hkeFuelTenths: formatTenthsInput(cleanRuntime.hkeFuelTenths)
  };

  const evalRes = kitEngine.evaluate(engineInputs, {
    evaluationDate: dateCtx.evaluationDate,
    now
  });
  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      ok: false,
      status: evalRes.status,
      errorDomId: null,
      errorKind: 'engine',
      reason: evalRes.reason,
      actionsAllowed: false,
      snapshot: null,
      dateCtx
    };
  }
  return projectSnapshotToResult(cleanRuntime, evalRes.snapshot, dateCtx);
}

function computeHkElectric(input = {}, options = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const billingView = src.billingView !== undefined ? src.billingView : DEFAULT_STATE.billingView;
  if (!BILLING_VIEWS.includes(billingView)) {
    return { ok: false, status: 'invalid', errorField: 'billingView', actionsAllowed: false, snapshot: null };
  }

  const runtimePatch = {
    ...DEFAULT_STATE,
    billingView
  };

  for (const fSpec of RUNTIME_FIELD_SPECS) {
    const rawVal = src[fSpec.stateKey];
    if (rawVal === undefined) continue;
    if (typeof rawVal === 'string') {
      const parsed = fSpec.kind === 'fuel'
        ? parseStrictFuelTenths(rawVal, { min: fSpec.min, max: fSpec.max })
        : parseStrictQuantityInt(rawVal, { min: fSpec.min, max: fSpec.max });
      if (!parsed.ok) {
        return {
          ok: false,
          status: parsed.status,
          errorField: fSpec.stateKey,
          reason: parsed.reason,
          actionsAllowed: false,
          snapshot: null
        };
      }
      runtimePatch[fSpec.stateKey] = parsed.value;
    } else if (typeof rawVal === 'number') {
      if (!Number.isSafeInteger(rawVal) || rawVal < fSpec.min || rawVal > fSpec.max) {
        return { ok: false, status: 'outOfRange', errorField: fSpec.stateKey, actionsAllowed: false, snapshot: null };
      }
      runtimePatch[fSpec.stateKey] = rawVal;
    } else {
      return { ok: false, status: 'invalid', errorField: fSpec.stateKey, actionsAllowed: false, snapshot: null };
    }
  }

  const hasExplicitDateOrClock = src.evaluationDate !== undefined || options.evaluationDate !== undefined || options.now !== undefined;
  return evaluateRuntimeWithDrafts(runtimePatch, {}, {
    evaluationDate: src.evaluationDate ?? options.evaluationDate ?? (hasExplicitDateOrClock ? undefined : ACTIVE_RULESET.from),
    now: options.now
  });
}

return Object.freeze({
  LAW_META,
  isLawReviewDue,
  BILLING_VIEWS,
  QUICK_KWH,
  MAX_MONTHLY_KWH,
  MAX_FUEL_TENTHS,
  DEFAULT_CLP_FUEL_TENTHS,
  DEFAULT_HKE_FUEL_TENTHS,
  DEFAULT_STATE,
  PRESET_SCENARIOS,
  parseStrictQuantityInt,
  parseStrictFuelTenths,
  formatTenthsInput,
  fmtCentsPerKwh,
  fmtHkdCents,
  fmtSignedHkdCents,
  fmtInt,
  normalizeStateRuntime,
  detectMatchingPreset,
  encodeScenarioHash,
  parseScenarioHash,
  evaluateRuntimeWithDrafts,
  computeHkElectric
});
})();

if (typeof module !== 'undefined') {
  module.exports = HkElectricCalc;
}
