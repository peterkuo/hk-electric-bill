# 交接紀錄 — `hk-electric-bill`（香港電費計算機：中電 CLP／港燈 HKE 2027）

- **目前版本**：`v003 · Beta`（自 `v002` 升級，MAINT-0101 Inbox #661）
- **專案類型**：`(A)` 類硬法規地區限定試算工具（`data-region="HK"`，`HK`，`Asia/Hong_Kong`，幣別 `HKD`，UI 雙語 `[zh-Hant, en]`＋18 語 `tools/directory-names.json`）
- **核心母版**：`calculator-kit`（`A` 級距＋`E` 方案比較），精確 `BigInt` 十分之一港仙計算
- **測試矩陣**：[tools/test-profile.json](../tools/test-profile.json)（`status: "confirmed"`，`checkedVersion: "v003"`）
- **發布狀態**：已完成 **2027-01-01 法規修繕與本機提交（未推送、未發布）**；`docs/LAW-SPEC.md` 已升級為 `R0-VERIFIED`，待 **Codex ThinkTank-2 / 維護總控 / 獨立驗收中心** 進行獨立覆核與後續放行。

## 2027 官方電價來源查核（生效日 `2027-01-01`，`reviewDue: 2028-01-01`；保留 `2026` 歷史規則集）

- **中華電力（CLP Power）**：
  - 官方網址：`https://www.clp.com.hk/en/customer-service/tariff/residential-customers`、`https://www.clp.com.hk/en/customer-service/tariff/fuel-cost-adjustment`、`https://www.clp.com.hk/zh/help-support/bills-payment-tariffs/minimum-charge`
  - 2027 年平均基本電價凍結於 `101.2¢/kWh`，雙月 7 段基本電價維持不變：`94.5 / 107.9 / 123.7 / 154.5 / 177.4 / 187.8 / 189.0` 仙／度；雙月 ≤400 度節能回扣維持 `17.2 / 16.2 / 15.2` 仙／度；最低收費維持 `HK$40.00`／雙月；2027 年 1 月官方燃料調整費 `42.0` 仙／度（平均淨電價 `143.2¢/kWh`；2026 年 1 月基準 `39.4` 仙／度）。
- **香港電燈（HK Electric）**：
  - 官方網址：`https://www.hkelectric.com/en/customer-services/billing-payment-electricity-tariffs/residential-tariff`、`https://www.hkelectric.com/en/customer-services/billing-payment-electricity-tariffs/fuel-clause-charge`
  - 2027 年平均基本電價上調至 `128.9¢/kWh`（+1.0¢），單月 7 段基本電價劃一上調 `+1.0¢/kWh`：`87.3 / 101.2 / 115.1 / 138.7 / 152.6 / 166.5 / 180.4` 仙／度；單月 ≤100 度「最惜節能優惠」維持 95 折；最低收費上調至 `HK$21.50`／月；2027 年 1 月官方燃料調整費 `47.3` 仙／度（平均淨電價 `176.2¢/kWh`；2026 年 1 月基準 `35.4` 仙／度）。
- **歷史規則集保留**：`hk-elec-2026-01-01`（`2026-01-01` – `2026-12-31`，港燈 `86.3–179.4¢`、最低收費 `HK$21.30`）完整保留於 `descriptor.json` 並附 2 筆獨立歷史 Oracle 驗證。

## 公開清單 1 行介紹草稿

- 繁中：香港 2027 中電 CLP（雙月 7 段＋節能回扣）與港燈 HKE（單月 7 段＋最惜節能 95 折）住宅電費及每月燃料調整費離線比較器。
- EN: Offline 2027 Hong Kong residential electricity bill calculator comparing CLP Power (bi-monthly 7-block + rebate) and HK Electric (monthly 7-block + 5% Super Saver) with editable fuel charges.

## 本機驗收狀態（待 Codex 獨立覆核）

- 本機已通過：`check-law-spec.mjs --require-r0-verified`（`R0-VERIFIED`，8 官方來源／5 獨立算例／3 變更紀錄）、`verify-calc-app.mjs`（21/21 Oracle、9/9 R230 探針）、`tools/verify.mjs`（23/23）、`stability-lint.mjs --strict`（0 error / 0 warn）、`stability-smoke.mjs`（PASS）。
- 獨立驗收狀態：**待 Codex ThinkTank-2 / 維護總控 / 獨立驗收中心覆核**（尚未自簽獨立驗收，尚未推送或發布）。
