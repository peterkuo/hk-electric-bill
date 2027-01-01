# LAW-SPEC — `hk-electric-bill` (`Hong Kong` `2027`)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**（寫任何 `descriptor.json`、`calc.js`、`app.js` 或 Oracle 之前，必須先完成本文件並通過 R0 獨立雙核。產品研發及法規驗收前須從共用庫以 `check-law-spec.mjs` 的 `--require-r0-verified` 模式檢查本案。舊案補證的一般格式檢查只供唯讀對帳。）
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**（凡例行巡檢或外界回報異動，必先走「變更核實閘門」確認是否為已生效修法；只要確認本文件不合現況，即使舊自動化測試全綠，App 也必須連動修改。）
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `hk-electric-bill`
- **Primary Model / Region**: `M02` · `HK` (`timeZone`: `Asia/Hong_Kong`)
- **Active Law Window**: `2027-01-01` to `2027-12-31` (`reviewDue`: `2028-01-01`; historical `2026-01-01` to `2026-12-31` preserved in `hk-elec-2026-01-01`)
- **R0 Status**: `R0-VERIFIED`（Checked At: `2027-01-01`）
- **Rule pin**: `HK.ELECTRIC.2027.v1` / entitlement (§3.1), payment (§3.2), exclusions (§3.3). Offline parameter snapshot SHA-256 (UTF-8, no newline) `b3e2a77bc9c5e819fe6629c8ca93d0afeaff9044249eaaa2bacaf65077292aa3` over `HK.ELECTRIC.2027.v1|CLP=400,1000,1800,2600,3400,4200|clpCents=94.5,107.9,123.7,154.5,177.4,187.8,189.0|clpRebate=200:17.2,300:16.2,400:15.2|clpMin=40.00|clpJan2027Fuel=42.0|HKE=150,300,500,700,1000,1500|hkeCents=87.3,101.2,115.1,138.7,152.6,166.5,180.4|hkeSuperSaver=100:5pct|hkeMin=21.50|hkeJan2027Fuel=47.3`.
- **Review**: Covers ordinary residential progressive electricity billing for both Hong Kong utilities — CLP Power Hong Kong (bi-monthly standard 60-day cycle + Energy Saving Rebate + minimum charge) and HK Electric (monthly cycle + 5% Super Saver Discount for ≤100 kWh + minimum charge) — for active 2027 tariffs (effective `2027-01-01`) and preserved historical 2026 tariffs (`2026-01-01` – `2026-12-31`). Monthly Fuel Cost Adjustment (CLP) and Fuel Clause Charge (HKE) default to official January 2027 rates (`42.0¢/kWh` and `47.3¢/kWh`) and remain user-editable (`0.0–200.0¢/kWh`).

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | CLP Power Hong Kong — 2027 Residential Tariff & Energy Saving Rebate (Basic Tariff frozen at 101.2¢/kWh avg; 7-block residential table unchanged; Jan 2027 FCA 42.0¢/kWh; Average Net Tariff 143.2¢/kWh) | `2027-01-01` – `2027-12-31` | `in-force` | `https://www.clp.com.hk/en/customer-service/tariff/residential-customers` |
| S2 | CLP Power Hong Kong — Monthly Fuel Cost Adjustment (Jan 2027 FCA 42.0¢/kWh, +2.6¢ vs Jan 2026 39.4¢/kWh; revised monthly) | `2027-01-01` – `2027-12-31` | `in-force` | `https://www.clp.com.hk/en/customer-service/tariff/fuel-cost-adjustment` |
| S3 | CLP Power Hong Kong — Minimum Charge per Residential Bill (HK$40.00 per bi-monthly bill, including 0 kWh) | `2027-01-01` – `2027-12-31` | `in-force` | `https://www.clp.com.hk/zh/help-support/bills-payment-tariffs/minimum-charge` |
| S4 | HK Electric — 2027 Residential Tariff Table (effective 2027-01-01: all 7 monthly progressive blocks +1.0¢/kWh to 87.3/101.2/115.1/138.7/152.6/166.5/180.4¢/kWh; Minimum Charge HK$21.50/month; 5% Super Saver Discount for ≤100 kWh/month) | `2027-01-01` – `2027-12-31` | `in-force` | `https://www.hkelectric.com/en/customer-services/billing-payment-electricity-tariffs/residential-tariff` |
| S5 | HK Electric — 2027 Tariff Review & Monthly Fuel Clause Charge (Average Basic Tariff 128.9¢/kWh +1.0¢ vs 2026 127.9¢; Jan 2027 FCC 47.3¢/kWh; Average Net Tariff 176.2¢/kWh) | `2027-01-01` – `2027-12-31` | `in-force` | `https://www.hkelectric.com/en/customer-services/billing-payment-electricity-tariffs/fuel-clause-charge` |
| S6 | CLP Power Hong Kong — 2026 Tariff Table (historical baseline: 7-block residential charges & Energy Saving Rebate; standard 55–65 day cycle clause 9; Jan 2026 FCA 39.4¢/kWh) | `2026-01-01` – `2026-12-31` | `historical` | `https://www.clp.com.hk/content/dam/clphk/documents/tariff-adjustment-2026/Tariff%20Table%20-%20English_Update.pdf` |
| S7 | HK Electric — 2026 Tariff Review & Residential Schedule (historical baseline: 7 blocks 86.3/100.2/114.1/137.7/151.6/165.5/179.4¢/kWh; Minimum Charge HK$21.30/month; Jan 2026 FCC 35.4¢/kWh) | `2026-01-01` – `2026-12-31` | `historical` | `https://www.hkelectric.com/documents/en/OurOperations/SOC/Documents/DPlan%20and%20TR/HKETR2026PresentationEN20251118final.pdf` |
| S8 | HKSAR Government — Unused Electricity Charges Subsidy / Relief Balances (monthly HK$50 relief injections ended Dec 2025; unused balances valid through 31 Dec 2028 on same account) | `2026-01-01` – `2028-12-31` | `in-force` | `https://www.info.gov.hk/gia/general/202612/09/P2026120900298.htm` |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 Parameters & Thresholds

One unit = one kWh. All rates are in Hong Kong cents per kWh (`¢/kWh`, official precision `0.1¢` = 1 tenth-cent).

#### A. CLP Power Hong Kong (Bi-Monthly, Standard 60-Day Cycle — 2026 & 2027 Identical Basic Tariff)

| Cumulative Bi-Monthly Consumption (kWh) | Block Width (kWh) | 2026 Basic Rate (¢/kWh) | 2027 Basic Rate (¢/kWh) |
|---|---:|---:|---:|
| 1–400 | 400 | 94.5 | 94.5 |
| 401–1,000 | 600 | 107.9 | 107.9 |
| 1,001–1,800 | 800 | 123.7 | 123.7 |
| 1,801–2,600 | 800 | 154.5 | 154.5 |
| 2,601–3,400 | 800 | 177.4 | 177.4 |
| 3,401–4,200 | 800 | 187.8 | 187.8 |
| Over 4,200 | remainder | 189.0 | 189.0 |

**CLP Energy Saving Rebate (Bi-Monthly Total Consumption, Applied to Every kWh — 2026 & 2027 Identical):**

| Total Bi-Monthly Usage (kWh) | Rebate (¢/kWh on all units) |
|---|---:|
| 1–200 | 17.2 |
| 201–300 | 16.2 |
| 301–400 | 15.2 |
| Above 400 | 0.0 |

- **CLP Minimum Charge**: `HK$40.00` per bi-monthly bill (including 0 kWh).
- **CLP Fuel Cost Adjustment (FCA)**: Adjusted monthly. Official **January 2027** rate = **`42.0¢/kWh`** (January 2026 baseline `39.4¢/kWh`; Dec 2026 `48.5¢/kWh`).

#### B. HK Electric (Monthly Cycle — 2027 Basic Tariff +1.0¢/kWh Across All 7 Blocks; Minimum Charge HK$21.50)

| Cumulative Monthly Consumption (kWh) | Block Width (kWh) | 2026 Basic Rate (¢/kWh) | 2027 Basic Rate (¢/kWh) |
|---|---:|---:|---:|
| 1–150 | 150 | 86.3 | **87.3** |
| 151–300 | 150 | 100.2 | **101.2** |
| 301–500 | 200 | 114.1 | **115.1** |
| 501–700 | 200 | 137.7 | **138.7** |
| 701–1,000 | 300 | 151.6 | **152.6** |
| 1,001–1,500 | 500 | 165.5 | **166.5** |
| Over 1,500 | remainder | 179.4 | **180.4** |

- **HK Electric Super Saver Discount (最惜節能優惠)**: Monthly consumption `1–100 kWh` receives a **5% discount** (pay 95%) on `(Basic Tariff + Fuel Clause Charge)`, subject to the statutory minimum charge floor.
- **HK Electric Minimum Charge**: **`HK$21.50`** per monthly bill in 2027 (was `HK$21.30` in 2026), including 0 kWh.
- **HK Electric Fuel Clause Charge (FCC)**: Adjusted monthly. Official **January 2027** rate = **`47.3¢/kWh`** (January 2026 baseline `35.4¢/kWh`; Nov 2026 `55.1¢/kWh`; Dec 2026 `52.3¢/kWh`).

### 3.2 Formula, Calculation Order & Statutory Rounding

1. **Precision**: All tariff rates and intermediate computations use exact `BigInt` tenth-cents (`1 HKD = 100 cents = 1,000 tenth-cents`), and HK Electric's 5% Super Saver Discount uses exact milli-cents (`1 HKD = 100,000 milli-cents`) with single `HALF_UP` rounding at final HK$0.01 bill settlement (eliminating double-rounding drift).
2. **CLP Power Bi-Monthly Bill**:
   - `biMonthlyKwh = monthlyKwh × 2` (standard 60-day bi-monthly cycle; outside 55–65 days CLP pro-rates block widths and rebate thresholds by `N/60`).
   - `clpBasicTenths = progressiveTierSum(biMonthlyKwh, clpBlocks)`
   - `clpRebateTenths = biMonthlyKwh × clpRebateRate(biMonthlyKwh)`
   - `clpFuelTenths = biMonthlyKwh × clpFuelRateTenths`
   - `clpBiMonthlyRawTenths = max(clpBasicTenths − clpRebateTenths + clpFuelTenths, 40000)` (`HK$40.00` floor)
   - `clpBiMonthlyCents = roundHalfUp(clpBiMonthlyRawTenths / 10)`
   - `clpMonthlyEqCents = roundHalfUp(clpBiMonthlyCents / 2)`
3. **HK Electric Monthly Bill**:
   - `hkeBasicTenths = progressiveTierSum(monthlyKwh, hkeBlocks)`
   - `hkeFuelTenths = monthlyKwh × hkeFuelRateTenths`
   - `hkeSubtotalTenths = hkeBasicTenths + hkeFuelTenths`
   - If `1 ≤ monthlyKwh ≤ 100`: `hkeAfterDiscountMilliCents = hkeSubtotalTenths × 95` (5% Super Saver Discount); else `hkeSubtotalTenths × 100`.
   - `hkeMonthlyRawMilliCents = max(hkeAfterDiscountMilliCents, hkeMinChargeMilliCents)` (`2,150,000` for 2027 `HK$21.50`; `2,130,000` for 2026 `HK$21.30`).
   - `hkeMonthlyCents = roundHalfUp(hkeMonthlyRawMilliCents / 1000)`
   - `hkeBiMonthlyEqCents = hkeMonthlyCents × 2`
4. **Cross-Utility Comparison & Cross-Period Policy**:
   - Winner/tie status and annual difference (`× 6` bi-monthly cycles) are always derived from exact bi-monthly totals (`clpBiMonthlyCents` vs `hkeBiMonthlyEqCents`) so monthly halving never produces false rounding ties.
   - Cross-period (Dec 2026 / Jan 2027): CLP's basic tariff is frozen unchanged across 2026–2027; HK Electric's 2027 basic tariff and HK$21.50 minimum charge apply strictly from `2027-01-01` (`hk-elec-2027-01-01`), while `2026-01-01`–`2026-12-31` remains isolated in `hk-elec-2026-01-01`. Fuel adjustments are user-editable (`0.0–200.0¢/kWh`) to reflect any month or blended cross-period rate.
   - Per S8, no standing HK$50 monthly government electricity relief is subtracted (monthly injections ended Dec 2025; account-specific unused balances through 2028-12-31 cannot be inferred from consumption).

### 3.3 Eligibility, Exceptions & Exclusions

- Covers standard ordinary residential domestic accounts only.
- Excludes non-standard CLP meter-reading cycles outside 55–65 days (where blocks/rebates pro-rate by `N/60`), Concessionary Tariffs (elderly/disabled/single-parent/unemployed), time-limited Special Fuel Rebates, account-specific unused HKSAR Government Electricity Charges Subsidy balances, EV charging tariffs, time-of-use tariffs, and commercial/non-domestic tariffs.

---

## 4. Independent Ground-Truth Spot Checks（3–5 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory text (`2027-01-01` active tariff with official Jan 2027 fuel rates: CLP FCA `42.0¢/kWh`, HKE FCC `47.3¢/kWh`):

1. **Case 1 (Zero consumption — 2027 statutory minimum charges)**: `0 kWh/mo` → CLP `max(0, 40.00)` = **HK$40.00/2mo** (`HK$20.00/mo`); HKE `max(0, 21.50)` = **HK$21.50/mo** (`HK$43.00/2mo`); CLP cheaper by `HK$18.00/yr`.
2. **Case 2 (Low usage 100 kWh/mo — CLP 17.2¢ rebate vs HKE 5% Super Saver)**: CLP `200 × (94.5 − 17.2 + 42.0) ÷ 100` = **HK$238.60/2mo** (`HK$119.30/mo`); HKE `100 × (87.3 + 47.3) × 0.95 ÷ 100` = **HK$127.87/mo** (`HK$255.74/2mo`, 5% discount `−HK$6.73`).
3. **Case 3 (CLP rebate endpoint 200 kWh/mo / 400 kWh/2mo)**: CLP `400 × (94.5 − 15.2 + 42.0) ÷ 100` = **HK$485.20/2mo** (`HK$242.60/mo`); HKE `(150 × 87.3 + 50 × 101.2 + 200 × 47.3) ÷ 100` = **HK$276.15/mo** (`HK$552.30/2mo`).
4. **Case 4 (Typical family 350 kWh/mo / 700 kWh/2mo)**: CLP `(400 × 94.5 + 300 × 107.9 + 700 × 42.0) ÷ 100` = **HK$995.70/2mo** (`HK$497.85/mo`); HKE `(150 × 87.3 + 150 × 101.2 + 50 × 115.1 + 350 × 47.3) ÷ 100` = **HK$505.85/mo** (`HK$1,011.70/2mo`); CLP cheaper by `HK$8.00/mo` (`HK$96.00/yr`).
5. **Case 5 (Top Block 7 — 2,500 kWh/mo / 5,000 kWh/2mo)**: CLP Basic `HK$7,684.60` + Fuel `HK$2,100.00` = **HK$9,784.60/2mo** (`HK$4,892.30/mo`); HKE Basic `(150×87.3 + 150×101.2 + 200×115.1 + 200×138.7 + 300×152.6 + 500×166.5 + 1000×180.4) ÷ 100 = HK$3,884.65` + Fuel `HK$1,182.50` = **HK$5,067.15/mo** (`HK$10,134.30/2mo`).

---

## 5. Uncertainties & Open Questions

- None.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| `2026-12-30` | 2026 residential tariffs backfill | `verified-enacted-in-force` | S6, S7, S8 | Recorded 2026 baseline rates; HKE full 2026 table held pending verification. |
| `2027-01-01` | 2027-01-01 CLP Power & HK Electric residential tariffs enacted (CLP basic frozen at 101.2¢ avg, Jan 2027 FCA 42.0¢; HKE all 7 basic blocks +1.0¢ to 87.3–180.4¢, minimum charge HK$21.50, Jan 2027 FCC 47.3¢) | `verified-enacted-in-force` | S1, S2, S3, S4, S5 | Upgraded `LAW-SPEC.md` to `R0-VERIFIED` for `2027-01-01`–`2027-12-31`; added `hk-elec-2027-01-01` (`hk2027`) ruleSet while preserving historical `hk-elec-2026-01-01` (`hk2026`); updated defaults, oracles, UI copy, and tests. |
| `2027-01-01` | HK Electric 2026 full 7-block residential table & HK$21.30 minimum charge verified | `verified-enacted-in-force` | S7 | Confirmed preserved `hk2026` historical ruleSet (`86.3–179.4¢`, HK$21.30 min, 5% Super Saver ≤100 kWh) matches primary HK Electric 2026 schedule. |
