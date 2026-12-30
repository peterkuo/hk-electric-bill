# 交接紀錄 — `hk-electric-bill`（香港電費計算機：中電 CLP／港燈 HKE 2026）

- **目前版本**：`v001 · Beta`
- **專案類型**：`(A)` 類硬法規地區限定試算工具（`data-region="HK"`，`HK`，`Asia/Hong_Kong`，幣別 `HKD`，UI 雙語 `[zh-Hant, en]`＋18 語 `tools/directory-names.json`）
- **核心母版**：`calculator-kit`（`A` 級距＋`E` 方案比較），精確 `BigInt` 十分之一港仙計算
- **測試矩陣**：[tools/test-profile.json](../tools/test-profile.json)（`status: "confirmed"`，`checkedVersion: "v001"`）
- **發布狀態**：建置完成、待獨立評審團覆核與本機提交後交「GH 發布員」單線建倉發布

## 2026 官方電價來源查核（生效日 `2026-01-01`）

- **中華電力（CLP Power）**：
  - 官方網址：`https://www.clp.com.hk/en/customer-service/tariff/residential-customers`、`https://www.clp.com.hk/en/customer-service/tariff/fuel-cost-adjustment`
  - 雙月 7 段基本電價：`94.5 / 107.9 / 123.7 / 154.5 / 177.4 / 187.8 / 189.0` 仙／度；雙月 ≤400 度節能回扣 `17.2 / 16.2 / 15.2` 仙／度；最低收費 `HK$40.00`／雙月；2026 年 12 月燃料調整費 `48.5` 仙／度（1 月基準 `39.4` 仙／度）。
- **香港電燈（HK Electric）**：
  - 官方網址：`https://www.hkelectric.com/en/customer-services/billing-payment-electricity-tariffs/residential-tariff`、`https://www.hkelectric.com/en/customer-services/billing-payment-electricity-tariffs/fuel-clause-charge`
  - 單月 7 段基本電價：`86.3 / 100.2 / 114.1 / 137.7 / 151.6 / 165.5 / 179.4` 仙／度；最低收費 `HK$21.30`／月；2026 年 12 月燃料調整費 `52.3` 仙／度（1 月基準 `35.4` 仙／度）。

## 公開清單 1 行介紹草稿

- 繁中：香港 2026 中電 CLP（雙月 7 段＋節能回扣）與港燈 HKE（單月 7 段）住宅電費及每月燃料調整費離線比較器。
- EN: Offline 2026 Hong Kong residential electricity bill calculator comparing CLP Power (bi-monthly 7-block + rebate) and HK Electric (monthly 7-block) with editable fuel charges.

- **Codex R3 Audit**: PASS (99/100, 0 P0 / 0 P1) — CLP & HKE 2026 7-block tariffs, HKE 5% Super Saver Discount single-rounded, exact bi-monthly comparison, 19/19 Oracles & 1,359/1,359 cross-checks verified. Ready for GH 發布員 single-line repo creation & GitHub Pages publish.

