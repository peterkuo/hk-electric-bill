# LAW-SPEC — `hk-electric-bill` (`Hong Kong` `2026`)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**（寫任何 `descriptor.json`、`calc.js`、`app.js` 或 Oracle 之前，必須先完成本文件並通過 R0 獨立雙核。產品研發及法規驗收前須從共用庫以 `check-law-spec.mjs` 的 `--require-r0-verified` 模式檢查本案。舊案補證的一般格式檢查只供唯讀對帳。）
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**（凡例行巡檢或外界回報異動，必先走「變更核實閘門」確認是否為已生效修法；只要確認本文件不合現況，即使舊自動化測試全綠，App 也必須連動修改。）
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `hk-electric-bill`
- **Primary Model / Region**: `M02` · `HK` (`timeZone`: `Asia/Hong_Kong`)
- **Active Law Window**: `2026-01-01` to `2026-12-31` (`reviewDue`: `2027-01-01`)
- **R0 Status**: `DRAFT`（獨立雙核通過後改為 `R0-VERIFIED` · Checked At: `2026-12-30`）
- **Rule pin**: HK.ELECTRIC.2026.v1 / entitlement (§3.1), payment (§3.2), exclusions (§3.3). Require matching LAW_META, service, dates and primary evidence before use. Offline parameter snapshot SHA-256 (UTF-8, no newline) `cf90044f902c32e5adff2f94c4f60844b05ee4d43a9655be9aefa5224377a9d0` over `HK.ELECTRIC.2026.v1|CLP=400,1000,1800,2600,3400,4200|cents=94.5,107.9,123.7,154.5,177.4,187.8,189.0|rebate=200:17.2,300:16.2,400:15.2|minimum=40|Jan=39.4,35.4|HKE=unresolved`.
- **Review**: CLP ordinary residential billing, HK Electric (HKE) January fuel component and government adjustments. HKE residential schedule remains unverified. Exclude non-domestic, concessionary, time-of-use and arrears situations. The 2026 window applies to base tariffs. Fuel varies by month.

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | CLP Power, 2026 Residential Tariff and rebate | `2026-01-01` – `2026-12-31` | `in-force` | `https://www.clp.com.hk/zh/residential/bills-payment-tariffs-residential/bill-calculator` |
| S2 | CLP Power, 2026 tariff tables, residential clauses 3, 6 and 9 | `2026-01-01` – `2026-12-31` | `in-force` | `https://www.clp.com.hk/content/dam/clphk/documents/tariff-adjustment-2026/Tariff%20Table%20-%20English_Update.pdf?cidi=int%7Cclpweb%7Ctrif%7Cbut%7C%7Cma%7Cen%7C%7C%7C#page=1` |
| S3 | CLP Power, minimum charge per bill | `2026-01-01` – `2026-12-31` | `in-force` | `https://www.clp.com.hk/zh/help-support/bills-payment-tariffs/minimum-charge` |
| S4 | CLP Power, January adjustment and annual reference | `2026-01-01` – `2026-01-31` | `in-force` | `https://www.clp.com.hk/zh/clp-power-tariff-adjustment-2026` |
| S5 | HK Electric, 2026 Tariff Review, January figures and concession categories | `2026-01-01` – `2026-01-31` | `in-force` | `https://www.hkelectric.com/documents/en/OurOperations/SOC/Documents/DPlan%20and%20TR/HKETR2026PresentationEN20251118final.pdf` |
| S6 | HKSAR Government, unused subsidy and relief balances, announcement of 9 December 2026 | `2026-01-01` – `2026-12-31` | `in-force` | `https://www.info.gov.hk/gia/general/202612/09/P2026120900298.htm` |
| S7 | HKE, 26 October announcement of November FCC and October comparison | `2026-10-01` – `2026-11-30` | `in-force` | `https://www.hkelectric.com/documents/en/MediaResources/PressReleases/Documents/20261026_pre_FCC%20Nov_Final_web.pdf` |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 Parameters & Thresholds

S1–S4. One unit = one kWh. For CLP's standard domestic two-month meter reading, charge each block progressively. Prices are Hong Kong cents per unit.

| Cumulative consumption (kWh) | Block width | Energy rate |
|---|---:|---:|
| 1–400 | 400 | 94.5 |
| 401–1,000 | 600 | 107.9 |
| 1,001–1,800 | 800 | 123.7 |
| 1,801–2,600 | 800 | 154.5 |
| 2,601–3,400 | 800 | 177.4 |
| 3,401–4,200 | 800 | 187.8 |
| over 4,200 | remainder | 189.0 |

| CLP total two-month kWh | Rebate in cents on every kWh |
|---|---:|
| 1–200 | 17.2 |
| 201–300 | 16.2 |
| 301–400 | 15.2 |
| above 400 | 0 |

- S1–S4: CLP minimum HK$40 per bill, including zero usage. Annual fuel reference and January 2026 fuel adjustment 39.4 cents/kWh. Use the applicable updated charge for each later period.
- S5: HKE January 2026 fuel charge 35.4 cents/kWh. Reported average basic tariff 127.9 and net average 163.3 cents/kWh are portfolio averages. Neither establishes a household block charge or a minimum. S7 confirms November 55.1 cents/kWh, down 4.2 from October (59.3). The HKE residential block and discount schedules require the missing primary table.

### 3.2 Formula, Calculation Order & Statutory Rounding

1. CLP: sum each block's occupied units times its rate. Add applicable fuel and subtract the single rebate determined by total consumption times all eligible units. Convert cents to HKD and enforce the ordinary bill minimum before individual account credits. Use exact tenths of a cent through the calculation.
2. For meter readings 55–65 days apart inclusive, use standard blocks. Outside that range, multiply the energy and rebate thresholds by N/60, N being actual elapsed reading days (S2 clause 9). The minimum is per bill.
3. S6: do not subtract a standing HK$50 monthly relief amount in 2026. Monthly injections for the 2024–25 scheme ended December 2025. Unused qualifying relief and subsidy balances remain applicable on the same account through 31 December 2028 or earlier closure. Account-specific balances cannot be inferred from consumption.
- **Statutory Rules vs Local Conventions / Product Assumptions**: A monthly CLP equivalent, evenly split HKE consumption or a user-entered constant fuel rate is a comparison assumption. A single January fuel rate is not verified for a later or mixed reading period. No intermediate or final monetary tie rule is inferred from whole-cent examples.

### 3.3 Eligibility, Exceptions & Exclusions

- S1–S3 cover ordinary domestic use. Approved CLP elderly tariff customers receive a half-price benefit on the first 400 bimonthly units including energy, fuel and rebate, and no minimum. Other specialized accounts require their own schedules.
- S5 also identifies HKE concession arrangements for eligible elderly, disabled, single-parent and unemployed customers. Do not assume automatic enrollment. Hold any HKE calculation pending a 2026 residential schedule and the billing month's fuel notice.

---

## 4. Independent Ground-Truth Spot Checks（3–5 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory text BEFORE coding:

Use standard 60-day CLP readings, no account credits, January 39.4 cents as a fixed scenario input throughout. Cases 1–4 test rate arithmetic, independent of subsequent fuel changes.

1. **Case 1 (No consumption)**: 0 kWh → max(40, 0) = **HK$40.00**.
2. **Case 2 (First rebate endpoint)**: 200 kWh → 200 × (94.5 + 39.4 − 17.2) ÷ 100 = **HK$233.40**.
3. **Case 3 (Last rebate endpoint)**: 400 kWh → 400 × (94.5 + 39.4 − 15.2) ÷ 100 = **HK$474.80**.
4. **Case 4 (Second block, no rebate)**: 410 kWh → (400 × 94.5 + 10 × 107.9 + 410 × 39.4) ÷ 100 = **HK$550.33**.
5. **Case 5 (HKE January fuel component only)**: January 2026, 300 kWh → 300 × 35.4 ÷ 100 = **HK$106.20** fuel before account adjustments.

---

## 5. Uncertainties & Open Questions

- BLOCKED. The current HKE residential page at https://www.hkelectric.com/en/customer-services/billing-payment-and-tariffs/tariffs/residential-tariff did not expose the table in the accessible official response. A 2025 schedule cannot certify 2026. Need 2026 HKE block rates, minimum, low-usage discount and calculation order, monthly fuel history for both companies, mixed-period allocation and sub-cent settlement practice.

- All five checks agree with January rates explicitly entered. At 300 bimonthly kWh CLP also gives (94.5 + 39.4 − 16.2) × 300 ÷ 100 = HK$353.10. All seven CLP blocks, rebate bands and minimum agree. The 2026 date bounds matched, accepting both endpoints and rejecting the adjacent years.
- The current comparison explicitly assumes a 60-day CLP bill, two equal monthly HKE readings and a uniform fuel input. It excludes temporary fuel rebates, concessions and government balances. These are declared scope limits. The displayed December defaults remain unverified against a dated primary notice. No claim of incorrect December values is made.
- The HKE January component check cannot validate the full HKE bill or the resulting comparison. Keep both on hold until primary evidence is obtained.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| `2026-12-30` | 2026 residential tariffs | `verified-enacted-in-force` | S1–S6 | Recorded official rates for independent review. |
| `2026-12-30` | HKE 2026 residential tariff and fuel coverage | `insufficient-evidence` | S5, S7 | Verified selected fuel components only. Hold full bills and utility ranking. |
| `2026-12-30` | CLP standard-cycle assumptions and legacy relief | `misread-or-false-alarm` | S1–S4, S6 | Confirmed explicit scenario exclusions. No product changes. |
