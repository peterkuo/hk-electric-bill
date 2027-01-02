'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const hkElecMod = isNodeCjs
  ? require('./calc.js')
  : (typeof HkElectricCalc !== 'undefined' ? HkElectricCalc : null);

if (!hkElecMod) {
  throw new Error('HkElectricCalc (calc.js) must be loaded before app.js');
}

const {
  isLawReviewDue,
  BILLING_VIEWS,
  MAX_MONTHLY_KWH,
  MAX_FUEL_TENTHS,
  DEFAULT_STATE,
  PRESET_SCENARIOS,
  parseStrictQuantityInt,
  parseStrictFuelTenths,
  formatTenthsInput,
  fmtCentsPerKwh,
  fmtHkdCents,
  fmtInt,
  normalizeStateRuntime,
  detectMatchingPreset,
  encodeScenarioHash,
  parseScenarioHash,
  evaluateRuntimeWithDrafts
} = hkElecMod;

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  const stateSchema = CalculatorKit.createStrictStateSchema({
    billingView: {
      type: 'enum',
      options: [...BILLING_VIEWS],
      default: DEFAULT_STATE.billingView
    },
    monthlyKwh: {
      type: 'int',
      min: 0,
      max: MAX_MONTHLY_KWH,
      default: DEFAULT_STATE.monthlyKwh,
      v2String: true
    },
    clpFuelTenths: {
      type: 'int',
      min: 0,
      max: MAX_FUEL_TENTHS,
      default: DEFAULT_STATE.clpFuelTenths,
      v2String: true
    },
    hkeFuelTenths: {
      type: 'int',
      min: 0,
      max: MAX_FUEL_TENTHS,
      default: DEFAULT_STATE.hkeFuelTenths,
      v2String: true
    }
  }, {
    normalizeState: normalizeStateRuntime
  });

  const PRESET_BTN_MAP = [
    ['small-studio', 'presetStudioBtn'],
    ['typical-family', 'presetFamilyBtn'],
    ['summer-ac', 'presetSummerBtn'],
    ['high-usage-flat', 'presetHighBtn']
  ];

  // R266 guardrail: include ALL derived outputs, traceRuleVal, and dynamic hint IDs.
  const DERIVED_OUTPUT_IDS = [
    'heroVerdictOut',
    'heroSubCompareOut',
    'barsHeadingOut',
    'barClpVal',
    'barHkeVal',
    'clpBreakOut',
    'clpBreakSub',
    'hkeBreakOut',
    'hkeBreakSub',
    'avgRateOut',
    'avgRateSub',
    'annualGapOut',
    'annualGapSub',
    'traceRuleVal',
    'cycleHintOut'
  ];

  const workbench = CalculatorKit.mountCalculatorWorkbench({
    appId: 'hk-electric-bill',
    release: typeof RELEASE === 'string' ? RELEASE : '',
    messages,
    matchLanguage,
    detectLanguage,
    stateSchema,
    normalizeState: normalizeStateRuntime,
    parseHashState: () => parseScenarioHash(location.hash),
    isLawReviewDue,
    derivedOutputIds: DERIVED_OUTPUT_IDS,
    inputs: [
      {
        id: 'monthlyKwhInput',
        field: 'monthlyKwh',
        parse: raw => parseStrictQuantityInt(raw, { min: 0, max: MAX_MONTHLY_KWH }),
        formatDisplay: val => String(val),
        formatFocus: val => String(val),
        stepDownId: 'monthlyKwhDown',
        stepUpId: 'monthlyKwhUp',
        stepDelta: 50,
        stepMin: 0,
        stepMax: MAX_MONTHLY_KWH
      },
      {
        id: 'clpFuelInput',
        field: 'clpFuelTenths',
        parse: raw => parseStrictFuelTenths(raw, { min: 0, max: MAX_FUEL_TENTHS }),
        formatDisplay: val => formatTenthsInput(val),
        formatFocus: val => formatTenthsInput(val),
        stepDownId: 'clpFuelDown',
        stepUpId: 'clpFuelUp',
        stepDelta: 10,
        stepMin: 0,
        stepMax: MAX_FUEL_TENTHS
      },
      {
        id: 'hkeFuelInput',
        field: 'hkeFuelTenths',
        parse: raw => parseStrictFuelTenths(raw, { min: 0, max: MAX_FUEL_TENTHS }),
        formatDisplay: val => formatTenthsInput(val),
        formatFocus: val => formatTenthsInput(val),
        stepDownId: 'hkeFuelDown',
        stepUpId: 'hkeFuelUp',
        stepDelta: 10,
        stepMin: 0,
        stepMax: MAX_FUEL_TENTHS
      }
    ],
    segmented: [
      {
        selector: '[data-billing-view]',
        datasetKey: 'billingView',
        field: 'billingView'
      }
    ],
    renderView({ state, drafts, hasDraftError, lang, t }) {
      const langToggleBtn = el('langToggleBtn');
      if (langToggleBtn) {
        langToggleBtn.textContent = t.langSwitchLabel;
        langToggleBtn.setAttribute('aria-label', t.langSwitchAria);
      }

      const activeDraftKeys = Object.keys(drafts);
      const matchedPreset = activeDraftKeys.length > 0 ? null : detectMatchingPreset(state);
      for (const [key, btnId] of PRESET_BTN_MAP) {
        const btn = el(btnId);
        if (btn) btn.setAttribute('aria-pressed', String(matchedPreset === key));
      }

      for (const chip of document.querySelectorAll('[data-quick-kwh]')) {
        const k = Number(chip.dataset.quickKwh);
        chip.textContent = fmtInt(k, { lang });
        chip.setAttribute('aria-pressed', String(activeDraftKeys.length === 0 && state.monthlyKwh === k));
      }

      const previousInvalid = document.querySelector('input[aria-invalid]');
      if (previousInvalid) {
        previousInvalid.removeAttribute('aria-invalid');
        previousInvalid.removeAttribute('aria-describedby');
      }
      const existingErr = el('fieldError');

      const res = evaluateRuntimeWithDrafts(state, drafts);
      const lawBannerEl = el('lawReview');
      if (lawBannerEl) {
        lawBannerEl.hidden = !(
          isLawReviewDue() ||
          Boolean(res?.dateCtx?.staleRuleFallback) ||
          Boolean(res?.dateCtx?.reviewDue)
        );
      }

      const pill = el('statusPill');
      const banner = el('insightBanner');
      const heroOut = el('heroVerdictOut');

      if (!res.ok || (hasDraftError && activeDraftKeys.length > 0)) {
        const badInput = res.errorDomId ? el(res.errorDomId) : null;
        const minAttr = badInput?.dataset.min || '0';
        const maxAttr = badInput?.dataset.max || '';
        const errMsg = res.status === 'notApplicable'
          ? t.dateNotApplicableHint
          : (res.errorKind === 'fuel'
              ? t.invalidFuelFmt.replaceAll('{min}', minAttr).replaceAll('{max}', maxAttr)
              : t.invalidIntFmt.replaceAll('{min}', minAttr).replaceAll('{max}', maxAttr));

        if (badInput) {
          const errorNode = existingErr || document.createElement('small');
          errorNode.id = 'fieldError';
          errorNode.className = 'field-error';
          errorNode.setAttribute('role', 'alert');
          errorNode.textContent = errMsg;
          badInput.closest('.field').append(errorNode);
          badInput.setAttribute('aria-invalid', 'true');
          badInput.setAttribute('aria-describedby', errorNode.id);
        } else if (existingErr) {
          existingErr.remove();
        }

        for (const fillId of ['barClpFill', 'barHkeFill']) {
          const fNode = el(fillId);
          if (fNode) fNode.style.width = '0%';
        }
        el('barRowClp')?.classList.remove('is-winner-clp', 'is-tie');
        el('barRowHke')?.classList.remove('is-winner-hke', 'is-tie');
        heroOut.dataset.winner = 'paused';
        pill.dataset.status = 'warn';
        pill.textContent = t.statusPaused;
        banner.dataset.tone = 'warn';
        banner.textContent = errMsg;
        return { actionsAllowed: false, snapshot: null };
      }

      if (existingErr) existingErr.remove();

      const traceNode = el('traceRuleVal');
      if (traceNode && res.snapshot) {
        traceNode.textContent = `${res.snapshot.ruleSetId} · ${res.snapshot.evaluationDate}`;
      }

      const fmt = cents => fmtHkdCents(cents, { lang });
      const fmtRate = tenths => fmtCentsPerKwh(tenths, { lang });
      const isBi = state.billingView === 'bimonthly';
      const periodLbl = isBi ? t.periodBiMonth : t.periodMonth;
      const moKwhStr = fmtInt(state.monthlyKwh, { lang });
      const biKwhStr = fmtInt(res.biMonthlyKwh, { lang });
      const clpBillStr = fmt(res.clpDisplayCents);
      const hkeBillStr = fmt(res.hkeDisplayCents);
      const absDiffStr = (res.cheaperUtility !== 'tie' && res.absDiffCents === 0)
        ? t.subCentLabel
        : fmt(res.absDiffCents);
      const clpAvgStr = fmtRate(res.clpAvgRateTenths);
      const hkeAvgStr = fmtRate(res.hkeAvgRateTenths);

      el('cycleHintOut').textContent = (isBi ? t.cycleHintBiMonthlyFmt : t.cycleHintMonthlyFmt)
        .replaceAll('{moKwh}', moKwhStr)
        .replaceAll('{biKwh}', biKwhStr);

      el('barsHeadingOut').textContent = isBi ? t.barsHeadingBiMonthly : t.barsHeadingMonthly;

      if (res.cheaperUtility === 'clp') {
        pill.dataset.status = 'clp';
        pill.textContent = t.statusClpWins;
        heroOut.dataset.winner = 'clp';
        heroOut.textContent = t.heroClpWinsFmt
          .replaceAll('{diff}', absDiffStr)
          .replaceAll('{period}', periodLbl);
      } else if (res.cheaperUtility === 'hke') {
        pill.dataset.status = 'hke';
        pill.textContent = t.statusHkeWins;
        heroOut.dataset.winner = 'hke';
        heroOut.textContent = t.heroHkeWinsFmt
          .replaceAll('{diff}', absDiffStr)
          .replaceAll('{period}', periodLbl);
      } else {
        pill.dataset.status = 'tie';
        pill.textContent = t.statusExactTie;
        heroOut.dataset.winner = 'tie';
        heroOut.textContent = t.heroExactTieFmt
          .replaceAll('{cost}', clpBillStr)
          .replaceAll('{period}', periodLbl);
      }

      el('heroSubCompareOut').textContent = t.heroSubCompareFmt
        .replaceAll('{clpBill}', clpBillStr)
        .replaceAll('{clpAvg}', clpAvgStr)
        .replaceAll('{hkeBill}', hkeBillStr)
        .replaceAll('{hkeAvg}', hkeAvgStr);

      const maxBar = Math.max(res.clpDisplayCents, res.hkeDisplayCents, 100);
      const pctW = v => (v > 0 ? Math.min(100, Math.max(5, (v / maxBar) * 100)) : 0);

      el('barClpFill').style.width = `${pctW(res.clpDisplayCents).toFixed(1)}%`;
      el('barHkeFill').style.width = `${pctW(res.hkeDisplayCents).toFixed(1)}%`;
      el('barClpVal').textContent = clpBillStr;
      el('barHkeVal').textContent = hkeBillStr;

      el('barRowClp')?.classList.toggle('is-winner-clp', res.cheaperUtility === 'clp');
      el('barRowHke')?.classList.toggle('is-winner-hke', res.cheaperUtility === 'hke');
      el('barRowClp')?.classList.toggle('is-tie', res.cheaperUtility === 'tie');
      el('barRowHke')?.classList.toggle('is-tie', res.cheaperUtility === 'tie');

      el('clpBreakOut').textContent = fmt(res.clpBiMonthlyCents);
      const rebatePart = res.clpBiMonthlyRebateCents > 0
        ? t.kpiClpRebatePartFmt.replaceAll('{rebate}', fmt(res.clpBiMonthlyRebateCents))
        : '';
      el('clpBreakSub').textContent = t.kpiClpBreakSubFmt
        .replaceAll('{basic}', fmt(res.clpBiMonthlyBasicCents))
        .replaceAll('{fuel}', fmt(res.clpBiMonthlyFuelCents))
        .replaceAll('{rebate}', rebatePart)
        .replaceAll('{minTag}', res.clpMinApplied ? t.kpiMinTag : '');

      el('hkeBreakOut').textContent = fmt(res.hkeMonthlyCents);
      const hkeSaverPart = res.hkeMonthlyDiscountCents > 0
        ? t.kpiHkeSuperSaverPartFmt.replaceAll('{discount}', fmt(res.hkeMonthlyDiscountCents))
        : '';
      el('hkeBreakSub').textContent = t.kpiHkeBreakSubFmt
        .replaceAll('{basic}', fmt(res.hkeMonthlyBasicCents))
        .replaceAll('{fuel}', fmt(res.hkeMonthlyFuelCents))
        .replaceAll('{discount}', hkeSaverPart)
        .replaceAll('{minTag}', res.hkeMinApplied ? t.kpiMinTag : '');

      el('avgRateOut').textContent = t.kpiAvgRateFmt
        .replaceAll('{clpAvg}', clpAvgStr)
        .replaceAll('{hkeAvg}', hkeAvgStr);
      el('avgRateSub').textContent = t.kpiAvgRateSubFmt
        .replaceAll('{clpMarg}', fmtRate(res.clpMarginalBasicTenths))
        .replaceAll('{hkeMarg}', fmtRate(res.hkeMarginalBasicTenths));

      const annualGapStr = fmt(res.annualDiffCents);
      if (res.cheaperUtility === 'clp') {
        el('annualGapOut').textContent = t.kpiAnnualDiffClpFmt.replaceAll('{annual}', annualGapStr);
      } else if (res.cheaperUtility === 'hke') {
        el('annualGapOut').textContent = t.kpiAnnualDiffHkeFmt.replaceAll('{annual}', annualGapStr);
      } else {
        el('annualGapOut').textContent = t.kpiAnnualDiffTie;
      }
      el('annualGapSub').textContent = t.kpiCycleSubFmt
        .replaceAll('{biKwh}', biKwhStr)
        .replaceAll('{moKwh}', moKwhStr);

      let rebateNote = t.insightRebateCliffFmt;
      if (res.clpMinApplied || res.hkeMinApplied) {
        rebateNote = t.insightMinActiveFmt;
      } else {
        const notes = [];
        if (res.clpRebateRateTenths > 0) {
          notes.push(t.insightRebateActiveFmt
            .replaceAll('{biKwh}', biKwhStr)
            .replaceAll('{rate}', fmtRate(res.clpRebateRateTenths))
            .replaceAll('{rebate}', fmt(res.clpBiMonthlyRebateCents)));
        }
        if (res.hkeSuperSaverApplied) {
          notes.push(t.insightHkeSuperSaverFmt
            .replaceAll('{discount}', fmt(res.hkeMonthlyDiscountCents)));
        }
        if (notes.length > 0) rebateNote = notes.join(' ');
      }

      if (res.cheaperUtility === 'clp') {
        banner.dataset.tone = 'clp';
        banner.textContent = t.insightClpFmt
          .replaceAll('{moKwh}', moKwhStr)
          .replaceAll('{biKwh}', biKwhStr)
          .replaceAll('{clpBill}', clpBillStr)
          .replaceAll('{hkeBill}', hkeBillStr)
          .replaceAll('{diff}', absDiffStr)
          .replaceAll('{period}', periodLbl)
          .replaceAll('{rebateNote}', rebateNote);
      } else if (res.cheaperUtility === 'hke') {
        banner.dataset.tone = 'hke';
        banner.textContent = t.insightHkeFmt
          .replaceAll('{moKwh}', moKwhStr)
          .replaceAll('{biKwh}', biKwhStr)
          .replaceAll('{clpBill}', clpBillStr)
          .replaceAll('{hkeBill}', hkeBillStr)
          .replaceAll('{diff}', absDiffStr)
          .replaceAll('{period}', periodLbl)
          .replaceAll('{rebateNote}', rebateNote);
      } else {
        banner.dataset.tone = 'neutral';
        banner.textContent = t.insightTieFmt
          .replaceAll('{moKwh}', moKwhStr)
          .replaceAll('{biKwh}', biKwhStr)
          .replaceAll('{cost}', clpBillStr)
          .replaceAll('{period}', periodLbl);
      }

      return res;
    },
    buildSharePayload({ evalResult: res, state, lang, t, includePrivateScenario, isShareAction }) {
      const isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
      const baseUrl = isHttp ? location.origin + location.pathname : '';

      // Default-deny Share privacy: zero personal usage unless explicitly opted in.
      if (isShareAction && !includePrivateScenario) {
        const pubText = t.sharePublicText;
        const copyText = baseUrl ? `${pubText}\n${baseUrl}` : pubText;
        return {
          title: document.title,
          text: pubText,
          url: baseUrl,
          copyText,
          copiedMessage: t.shareCopied
        };
      }

      const fmt = cents => fmtHkdCents(cents, { lang });
      const fmtRate = tenths => fmtCentsPerKwh(tenths, { lang });
      const periodLbl = state.billingView === 'bimonthly' ? t.periodBiMonth : t.periodMonth;
      const absDiffStr = (res.cheaperUtility !== 'tie' && res.absDiffCents === 0)
        ? t.subCentLabel
        : fmt(res.absDiffCents);
      const verdict = res.cheaperUtility === 'clp'
        ? t.heroClpWinsFmt.replaceAll('{diff}', absDiffStr).replaceAll('{period}', periodLbl)
        : (res.cheaperUtility === 'hke'
            ? t.heroHkeWinsFmt.replaceAll('{diff}', absDiffStr).replaceAll('{period}', periodLbl)
            : t.heroExactTieFmt.replaceAll('{cost}', fmt(res.clpDisplayCents)).replaceAll('{period}', periodLbl));

      const summary = t.summaryTemplate
        .replaceAll('{moKwh}', fmtInt(state.monthlyKwh, { lang }))
        .replaceAll('{biKwh}', fmtInt(res.biMonthlyKwh, { lang }))
        .replaceAll('{verdict}', verdict)
        .replaceAll('{clpBill}', fmt(res.clpDisplayCents))
        .replaceAll('{clpAvg}', fmtRate(res.clpAvgRateTenths))
        .replaceAll('{clpFuel}', fmtRate(state.clpFuelTenths))
        .replaceAll('{hkeBill}', fmt(res.hkeDisplayCents))
        .replaceAll('{hkeAvg}', fmtRate(res.hkeAvgRateTenths))
        .replaceAll('{hkeFuel}', fmtRate(state.hkeFuelTenths));

      const shareUrl = isHttp && includePrivateScenario ? baseUrl + encodeScenarioHash(state) : '';
      const bodyWithDisclaimer = `${summary}\n${t.disclaimerShort}`;
      const copyText = shareUrl ? `${bodyWithDisclaimer}\n${shareUrl}` : bodyWithDisclaimer;

      return {
        title: document.title,
        text: bodyWithDisclaimer,
        url: shareUrl,
        copyText,
        copiedMessage: shareUrl ? t.copiedSuccess : t.copied
      };
    },
    buildCsvRows({ evalResult: res, state, t }) {
      const viewLabel = state.billingView === 'bimonthly' ? t.viewBiMonthlyBtn : t.viewMonthlyBtn;
      return [
        [{ kind: 'text', value: t.csvColItem }, { kind: 'text', value: t.csvColValue }, { kind: 'text', value: t.csvColUnit }],
        [{ kind: 'text', value: t.csvBillingView }, { kind: 'text', value: viewLabel }, { kind: 'text', value: res.snapshot?.ruleSetId === 'hk-elec-2026-01-01' ? 'HK 2026' : 'HK 2027' }],
        [{ kind: 'text', value: t.csvMonthlyKwh }, { kind: 'validated-number', minor: BigInt(state.monthlyKwh), digits: 0 }, { kind: 'text', value: t.csvUnitKwhMo }],
        [{ kind: 'text', value: t.csvBiMonthlyKwh }, { kind: 'validated-number', minor: BigInt(res.biMonthlyKwh), digits: 0 }, { kind: 'text', value: t.csvUnitKwhBiMo }],
        [{ kind: 'text', value: t.csvClpFuelRate }, { kind: 'validated-number', minor: BigInt(state.clpFuelTenths), digits: 1 }, { kind: 'text', value: t.csvUnitCentsKwh }],
        [{ kind: 'text', value: t.csvHkeFuelRate }, { kind: 'validated-number', minor: BigInt(state.hkeFuelTenths), digits: 1 }, { kind: 'text', value: t.csvUnitCentsKwh }],
        [{ kind: 'text', value: t.csvClpBiBasic }, { kind: 'validated-number', minor: BigInt(res.clpBiMonthlyBasicCents), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.csvClpBiRebate }, { kind: 'validated-number', minor: BigInt(res.clpBiMonthlyRebateCents), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.csvClpBiFuel }, { kind: 'validated-number', minor: BigInt(res.clpBiMonthlyFuelCents), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.csvClpBiTotal }, { kind: 'validated-number', minor: BigInt(res.clpBiMonthlyCents), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.csvClpMoEq }, { kind: 'validated-number', minor: BigInt(res.clpMonthlyEqCents), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.csvClpAvgRate }, { kind: 'validated-number', minor: BigInt(res.clpAvgRateTenths), digits: 1 }, { kind: 'text', value: t.csvUnitCentsKwh }],
        [{ kind: 'text', value: t.csvHkeMoBasic }, { kind: 'validated-number', minor: BigInt(res.hkeMonthlyBasicCents), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.csvHkeMoFuel }, { kind: 'validated-number', minor: BigInt(res.hkeMonthlyFuelCents), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.csvHkeMoDiscount }, { kind: 'validated-number', minor: BigInt(res.hkeMonthlyDiscountCents), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.csvHkeMoTotal }, { kind: 'validated-number', minor: BigInt(res.hkeMonthlyCents), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.csvHkeBiEq }, { kind: 'validated-number', minor: BigInt(res.hkeBiMonthlyEqCents), digits: 2 }, { kind: 'text', value: 'HKD' }],
        [{ kind: 'text', value: t.csvHkeAvgRate }, { kind: 'validated-number', minor: BigInt(res.hkeAvgRateTenths), digits: 1 }, { kind: 'text', value: t.csvUnitCentsKwh }],
        [{ kind: 'text', value: t.csvDiff }, { kind: 'validated-number', minor: BigInt(res.diffHkeMinusClpCents), digits: 2 }, { kind: 'text', value: 'HKD' }]
      ];
    }
  });

  // Wire 1-tap zh-Hant <-> en topbar toggle via #language select
  const langToggleBtn = el('langToggleBtn');
  const langSelect = el('language');
  if (langToggleBtn && langSelect) {
    langToggleBtn.onclick = () => {
      const nextLang = workbench.getLang() === 'en' ? 'zh-Hant' : 'en';
      langSelect.value = nextLang;
      if (typeof langSelect.onchange === 'function') {
        langSelect.onchange();
      }
    };
  }

  // Wire 4 HK residential usage presets
  for (const [key, btnId] of PRESET_BTN_MAP) {
    const btn = el(btnId);
    if (!btn) continue;
    btn.onclick = () => {
      const preset = PRESET_SCENARIOS[key];
      if (!preset) return;
      const cur = workbench.getState();
      workbench.applyExternalState(
        { ...preset, billingView: cur.billingView },
        { persist: true, pushToHistory: true, historyLabel: `preset-${key}` }
      );
    };
  }

  // Wire 1-tap quick monthly kWh chips (150 / 275 / 350 / 700 / 1,200)
  for (const chip of document.querySelectorAll('[data-quick-kwh]')) {
    chip.onclick = () => {
      const kwh = Number(chip.dataset.quickKwh);
      if (!Number.isSafeInteger(kwh) || kwh < 0 || kwh > MAX_MONTHLY_KWH) return;
      const cur = workbench.getState();
      workbench.applyExternalState(
        { ...cur, monthlyKwh: kwh },
        { persist: true, pushToHistory: true, historyLabel: `kwh-${kwh}` }
      );
    };
  }

  globalThis.webAppCanReload = () => Object.keys(workbench.getDrafts()).length === 0;
}

if (typeof module !== 'undefined') {
  module.exports = hkElecMod;
}
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
