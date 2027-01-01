'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "hk-electric-bill",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "HK",
    "jurisdiction": "HK",
    "taxYear": 2027,
    "effectiveFrom": "2027-01-01",
    "effectiveTo": "2027-12-31",
    "reviewDue": "2028-01-01",
    "authority": "CLP Power Hong Kong (中華電力) & HK Electric (香港電燈)",
    "officialUrl": "https://www.clp.com.hk/en/customer-service/tariff/residential-customers",
    "checkedAt": "2027-01-01",
    "timeZone": "Asia/Hong_Kong",
    "sources": [
      "CLP Power Hong Kong — 2027 Residential Tariff (effective 2027-01-01, https://www.clp.com.hk/en/customer-service/tariff/residential-customers): Average Basic Tariff frozen at 101.2¢/kWh; bi-monthly (standard 60-day) 7-block progressive Basic Tariff unchanged from 2026: 0–400 kWh 94.5¢, 401–1,000 kWh 107.9¢, 1,001–1,800 kWh 123.7¢, 1,801–2,600 kWh 154.5¢, 2,601–3,400 kWh 177.4¢, 3,401–4,200 kWh 187.8¢, >4,200 kWh 189.0¢/kWh; Energy Saving Rebate for bi-monthly usage <= 400 kWh (1–200 kWh: 17.2¢, 201–300 kWh: 16.2¢, 301–400 kWh: 15.2¢/kWh on total usage); Minimum Charge HK$40.00 per bi-monthly bill.",
      "CLP Power Hong Kong — 2027 Fuel Cost Adjustment (https://www.clp.com.hk/en/customer-service/tariff/fuel-cost-adjustment): Adjusted monthly; Jan 2027 official rate 42.0¢/kWh (Average Net Tariff 143.2¢/kWh; Jan 2026 baseline 39.4¢/kWh; user-editable 0.0–200.0¢/kWh).",
      "HK Electric — 2027 Residential Tariff (effective 2027-01-01, https://www.hkelectric.com/en/customer-services/billing-payment-electricity-tariffs/residential-tariff): Monthly (1-month) 7-block progressive Basic Tariff (+1.0¢/kWh across all 7 blocks vs 2026): 0–150 kWh 87.3¢, 151–300 kWh 101.2¢, 301–500 kWh 115.1¢, 501–700 kWh 138.7¢, 701–1,000 kWh 152.6¢, 1,001–1,500 kWh 166.5¢, >1,500 kWh 180.4¢/kWh; Super Saver Discount (最惜節能優惠) 5% off (Basic + Fuel) when monthly usage <= 100 kWh; Minimum Charge HK$21.50 per monthly bill (2026 historical: 86.3–179.4¢/kWh, HK$21.30 min).",
      "HK Electric — 2027 Fuel Clause Charge (https://www.hkelectric.com/en/customer-services/billing-payment-electricity-tariffs/fuel-clause-charge): Adjusted monthly; Jan 2027 official rate 47.3¢/kWh (Average Net Tariff 176.2¢/kWh; Jan 2026 baseline 35.4¢/kWh; user-editable 0.0–200.0¢/kWh)."
    ],
    "exclusions": [
      "Models standard 2027 (and historical 2026) Hong Kong residential progressive tariffs for CLP Power (standard 60-day bi-monthly cycle + Energy Saving Rebate) and HK Electric (monthly cycle + 5% Super Saver Discount for <= 100 kWh) plus statutory minimum charges. Excludes non-standard CLP billing periods outside 55–65 days (where blocks/rebates pro-rate), time-limited Special Fuel Rebates, Concessionary Tariffs for the Elderly/Disabled/Single-Parent/Unemployed, HKSAR Government Electricity Charges Subsidy balances (monthly HK$50 relief ended Dec 2025), EV charging tariffs, and commercial tariffs."
    ],
    "assumptions": [
      "All tariff rates and intermediate energy/fuel/rebate/discount amounts are computed in exact BigInt tenth-cents (1 HKD = 100 cents = 1,000 tenth-cents) and rounded HALF_UP to exact Hong Kong cents (HK$0.01) at bill total. Assumes a standard 60-day CLP bi-monthly billing cycle and a uniform monthly fuel rate across the period. Winner/tie determination and annual savings are always derived from exact bi-monthly totals (clpBiMonthlyCents vs hkeMonthlyCents × 2) to eliminate false monthly rounding ties."
    ]
  },
  "ruleSets": [
    {
      "id": "hk-elec-2026-01-01",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "hk2026"
    },
    {
      "id": "hk-elec-2027-01-01",
      "from": "2027-01-01",
      "toExclusive": "2028-01-01",
      "paramsRef": "hk2027"
    }
  ],
  "format": {
    "currency": "HKD",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "billingView",
      "type": "enum",
      "options": [
        "monthly",
        "bimonthly"
      ],
      "default": "monthly",
      "privacy": "public",
      "required": true
    },
    {
      "id": "monthlyKwh",
      "type": "integer",
      "min": "0",
      "max": "10000",
      "default": "350",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "clpFuelTenths",
      "type": "decimal",
      "scale": 1,
      "min": "0",
      "max": "2000",
      "default": "42.0",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "hkeFuelTenths",
      "type": "decimal",
      "scale": 1,
      "min": "0",
      "max": "2000",
      "default": "47.3",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "small-studio",
      "kind": "synthetic",
      "values": {
        "billingView": "monthly",
        "monthlyKwh": "150",
        "clpFuelTenths": "42.0",
        "hkeFuelTenths": "47.3"
      }
    },
    {
      "id": "typical-family",
      "kind": "synthetic",
      "values": {
        "billingView": "monthly",
        "monthlyKwh": "350",
        "clpFuelTenths": "42.0",
        "hkeFuelTenths": "47.3"
      }
    },
    {
      "id": "summer-ac",
      "kind": "synthetic",
      "values": {
        "billingView": "monthly",
        "monthlyKwh": "700",
        "clpFuelTenths": "42.0",
        "hkeFuelTenths": "47.3"
      }
    },
    {
      "id": "high-usage-flat",
      "kind": "synthetic",
      "values": {
        "billingView": "monthly",
        "monthlyKwh": "1200",
        "clpFuelTenths": "42.0",
        "hkeFuelTenths": "47.3"
      }
    }
  ],
  "params": {
    "hk2026": {
      "maxMonthlyKwh": "10000",
      "maxFuelTenths": "2000",
      "clpMinChargeTenths": "40000",
      "hkeMinChargeMilliCents": "2130000",
      "hkeSuperSaverMaxKwh": "100",
      "hkeSuperSaverPayPct": "95",
      "hkeSuperSaverDiscountPct": "5",
      "billingViews": {
        "monthly": {
          "months": "1"
        },
        "bimonthly": {
          "months": "2"
        }
      },
      "clpBlocks": [
        {
          "upTo": "400",
          "rateNum": "945"
        },
        {
          "upTo": "1000",
          "rateNum": "1079"
        },
        {
          "upTo": "1800",
          "rateNum": "1237"
        },
        {
          "upTo": "2600",
          "rateNum": "1545"
        },
        {
          "upTo": "3400",
          "rateNum": "1774"
        },
        {
          "upTo": "4200",
          "rateNum": "1878"
        },
        {
          "upTo": null,
          "rateNum": "1890"
        }
      ],
      "clpRebateRanges": [
        {
          "min": "0",
          "max": "0",
          "rebateTenths": "0"
        },
        {
          "min": "1",
          "max": "200",
          "rebateTenths": "172"
        },
        {
          "min": "201",
          "max": "300",
          "rebateTenths": "162"
        },
        {
          "min": "301",
          "max": "400",
          "rebateTenths": "152"
        },
        {
          "min": "401",
          "max": null,
          "rebateTenths": "0"
        }
      ],
      "clpMarginalRanges": [
        {
          "min": "0",
          "max": "400",
          "rateTenths": "945"
        },
        {
          "min": "401",
          "max": "1000",
          "rateTenths": "1079"
        },
        {
          "min": "1001",
          "max": "1800",
          "rateTenths": "1237"
        },
        {
          "min": "1801",
          "max": "2600",
          "rateTenths": "1545"
        },
        {
          "min": "2601",
          "max": "3400",
          "rateTenths": "1774"
        },
        {
          "min": "3401",
          "max": "4200",
          "rateTenths": "1878"
        },
        {
          "min": "4201",
          "max": null,
          "rateTenths": "1890"
        }
      ],
      "hkeBlocks": [
        {
          "upTo": "150",
          "rateNum": "863"
        },
        {
          "upTo": "300",
          "rateNum": "1002"
        },
        {
          "upTo": "500",
          "rateNum": "1141"
        },
        {
          "upTo": "700",
          "rateNum": "1377"
        },
        {
          "upTo": "1000",
          "rateNum": "1516"
        },
        {
          "upTo": "1500",
          "rateNum": "1655"
        },
        {
          "upTo": null,
          "rateNum": "1794"
        }
      ],
      "hkeMarginalRanges": [
        {
          "min": "0",
          "max": "150",
          "rateTenths": "863"
        },
        {
          "min": "151",
          "max": "300",
          "rateTenths": "1002"
        },
        {
          "min": "301",
          "max": "500",
          "rateTenths": "1141"
        },
        {
          "min": "501",
          "max": "700",
          "rateTenths": "1377"
        },
        {
          "min": "701",
          "max": "1000",
          "rateTenths": "1516"
        },
        {
          "min": "1001",
          "max": "1500",
          "rateTenths": "1655"
        },
        {
          "min": "1501",
          "max": null,
          "rateTenths": "1794"
        }
      ]
    },
    "hk2027": {
      "maxMonthlyKwh": "10000",
      "maxFuelTenths": "2000",
      "clpMinChargeTenths": "40000",
      "hkeMinChargeMilliCents": "2150000",
      "hkeSuperSaverMaxKwh": "100",
      "hkeSuperSaverPayPct": "95",
      "hkeSuperSaverDiscountPct": "5",
      "billingViews": {
        "monthly": {
          "months": "1"
        },
        "bimonthly": {
          "months": "2"
        }
      },
      "clpBlocks": [
        {
          "upTo": "400",
          "rateNum": "945"
        },
        {
          "upTo": "1000",
          "rateNum": "1079"
        },
        {
          "upTo": "1800",
          "rateNum": "1237"
        },
        {
          "upTo": "2600",
          "rateNum": "1545"
        },
        {
          "upTo": "3400",
          "rateNum": "1774"
        },
        {
          "upTo": "4200",
          "rateNum": "1878"
        },
        {
          "upTo": null,
          "rateNum": "1890"
        }
      ],
      "clpRebateRanges": [
        {
          "min": "0",
          "max": "0",
          "rebateTenths": "0"
        },
        {
          "min": "1",
          "max": "200",
          "rebateTenths": "172"
        },
        {
          "min": "201",
          "max": "300",
          "rebateTenths": "162"
        },
        {
          "min": "301",
          "max": "400",
          "rebateTenths": "152"
        },
        {
          "min": "401",
          "max": null,
          "rebateTenths": "0"
        }
      ],
      "clpMarginalRanges": [
        {
          "min": "0",
          "max": "400",
          "rateTenths": "945"
        },
        {
          "min": "401",
          "max": "1000",
          "rateTenths": "1079"
        },
        {
          "min": "1001",
          "max": "1800",
          "rateTenths": "1237"
        },
        {
          "min": "1801",
          "max": "2600",
          "rateTenths": "1545"
        },
        {
          "min": "2601",
          "max": "3400",
          "rateTenths": "1774"
        },
        {
          "min": "3401",
          "max": "4200",
          "rateTenths": "1878"
        },
        {
          "min": "4201",
          "max": null,
          "rateTenths": "1890"
        }
      ],
      "hkeBlocks": [
        {
          "upTo": "150",
          "rateNum": "873"
        },
        {
          "upTo": "300",
          "rateNum": "1012"
        },
        {
          "upTo": "500",
          "rateNum": "1151"
        },
        {
          "upTo": "700",
          "rateNum": "1387"
        },
        {
          "upTo": "1000",
          "rateNum": "1526"
        },
        {
          "upTo": "1500",
          "rateNum": "1665"
        },
        {
          "upTo": null,
          "rateNum": "1804"
        }
      ],
      "hkeMarginalRanges": [
        {
          "min": "0",
          "max": "150",
          "rateTenths": "873"
        },
        {
          "min": "151",
          "max": "300",
          "rateTenths": "1012"
        },
        {
          "min": "301",
          "max": "500",
          "rateTenths": "1151"
        },
        {
          "min": "501",
          "max": "700",
          "rateTenths": "1387"
        },
        {
          "min": "701",
          "max": "1000",
          "rateTenths": "1526"
        },
        {
          "min": "1001",
          "max": "1500",
          "rateTenths": "1665"
        },
        {
          "min": "1501",
          "max": null,
          "rateTenths": "1804"
        }
      ]
    }
  },
  "nodes": [
    {
      "id": "checkedMonthlyKwh",
      "op": "round.clamp",
      "args": [
        "$in.monthlyKwh"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxMonthlyKwh",
      "errorField": "monthlyKwh"
    },
    {
      "id": "checkedClpFuelTenths",
      "op": "round.clamp",
      "args": [
        "$in.clpFuelTenths"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxFuelTenths",
      "errorField": "clpFuelTenths"
    },
    {
      "id": "checkedHkeFuelTenths",
      "op": "round.clamp",
      "args": [
        "$in.hkeFuelTenths"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxFuelTenths",
      "errorField": "hkeFuelTenths"
    },
    {
      "id": "viewMonths",
      "op": "lookup.exact",
      "args": [
        "$p.billingViews",
        "$in.billingView"
      ],
      "field": "months"
    },
    {
      "id": "isBiMonthlyView",
      "op": "logic.eq",
      "args": [
        "$n.viewMonths",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "biMonthlyKwh",
      "op": "math.mul",
      "args": [
        "$n.checkedMonthlyKwh",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "clpBasicTenths",
      "op": "tier.progressive",
      "args": [
        "$n.biMonthlyKwh",
        "$p.clpBlocks"
      ],
      "rateDenominator": "1",
      "roundAt": "perTier",
      "rounding": "HALF_UP"
    },
    {
      "id": "clpRebateRateTenths",
      "op": "lookup.range",
      "args": [
        "$p.clpRebateRanges",
        "$n.biMonthlyKwh"
      ],
      "field": "rebateTenths"
    },
    {
      "id": "clpRebateTenths",
      "op": "math.mul",
      "args": [
        "$n.biMonthlyKwh",
        "$n.clpRebateRateTenths"
      ]
    },
    {
      "id": "clpFuelChargeTenths",
      "op": "math.mul",
      "args": [
        "$n.biMonthlyKwh",
        "$n.checkedClpFuelTenths"
      ]
    },
    {
      "id": "clpAfterRebateTenths",
      "op": "math.sub",
      "args": [
        "$n.clpBasicTenths",
        "$n.clpRebateTenths"
      ]
    },
    {
      "id": "clpSubtotalTenths",
      "op": "math.add",
      "args": [
        "$n.clpAfterRebateTenths",
        "$n.clpFuelChargeTenths"
      ]
    },
    {
      "id": "clpMinAppliedBool",
      "op": "logic.lt",
      "args": [
        "$n.clpSubtotalTenths",
        "$p.clpMinChargeTenths"
      ]
    },
    {
      "id": "clpMinApplied",
      "op": "logic.if",
      "args": [
        "$n.clpMinAppliedBool",
        {
          "int": "1"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "clpBiMonthlyRawTenths",
      "op": "math.max",
      "args": [
        "$n.clpSubtotalTenths",
        "$p.clpMinChargeTenths"
      ]
    },
    {
      "id": "clpBiMonthlyCents",
      "op": "math.divRound",
      "args": [
        "$n.clpBiMonthlyRawTenths",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "clpMonthlyEqCents",
      "op": "math.divRound",
      "args": [
        "$n.clpBiMonthlyCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "clpBiMonthlyBasicCents",
      "op": "math.divRound",
      "args": [
        "$n.clpBasicTenths",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "clpBiMonthlyRebateCents",
      "op": "math.divRound",
      "args": [
        "$n.clpRebateTenths",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "clpBiMonthlyFuelCents",
      "op": "math.divRound",
      "args": [
        "$n.clpFuelChargeTenths",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "clpMarginalBasicTenths",
      "op": "lookup.range",
      "args": [
        "$p.clpMarginalRanges",
        "$n.biMonthlyKwh"
      ],
      "field": "rateTenths"
    },
    {
      "id": "hkeBasicTenths",
      "op": "tier.progressive",
      "args": [
        "$n.checkedMonthlyKwh",
        "$p.hkeBlocks"
      ],
      "rateDenominator": "1",
      "roundAt": "perTier",
      "rounding": "HALF_UP"
    },
    {
      "id": "hkeFuelChargeTenths",
      "op": "math.mul",
      "args": [
        "$n.checkedMonthlyKwh",
        "$n.checkedHkeFuelTenths"
      ]
    },
    {
      "id": "hkeSubtotalTenths",
      "op": "math.add",
      "args": [
        "$n.hkeBasicTenths",
        "$n.hkeFuelChargeTenths"
      ]
    },
    {
      "id": "hasKwh",
      "op": "logic.gt",
      "args": [
        "$n.checkedMonthlyKwh",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hkeLte100",
      "op": "logic.lte",
      "args": [
        "$n.checkedMonthlyKwh",
        "$p.hkeSuperSaverMaxKwh"
      ]
    },
    {
      "id": "hkeSuperSaverBool",
      "op": "logic.and",
      "args": [
        "$n.hasKwh",
        "$n.hkeLte100"
      ]
    },
    {
      "id": "hkeSuperSaverApplied",
      "op": "logic.if",
      "args": [
        "$n.hkeSuperSaverBool",
        {
          "int": "1"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hkePayFactorPct",
      "op": "logic.if",
      "args": [
        "$n.hkeSuperSaverBool",
        "$p.hkeSuperSaverPayPct",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "hkeAfterDiscountMilliCents",
      "op": "math.mul",
      "args": [
        "$n.hkeSubtotalTenths",
        "$n.hkePayFactorPct"
      ]
    },
    {
      "id": "hkeRawDiscountMilliCents",
      "op": "math.mul",
      "args": [
        "$n.hkeSubtotalTenths",
        "$p.hkeSuperSaverDiscountPct"
      ]
    },
    {
      "id": "hkeDiscountMilliCents",
      "op": "logic.if",
      "args": [
        "$n.hkeSuperSaverBool",
        "$n.hkeRawDiscountMilliCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hkeMinAppliedBool",
      "op": "logic.lt",
      "args": [
        "$n.hkeAfterDiscountMilliCents",
        "$p.hkeMinChargeMilliCents"
      ]
    },
    {
      "id": "hkeMinApplied",
      "op": "logic.if",
      "args": [
        "$n.hkeMinAppliedBool",
        {
          "int": "1"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hkeMonthlyRawMilliCents",
      "op": "math.max",
      "args": [
        "$n.hkeAfterDiscountMilliCents",
        "$p.hkeMinChargeMilliCents"
      ]
    },
    {
      "id": "hkeMonthlyCents",
      "op": "math.divRound",
      "args": [
        "$n.hkeMonthlyRawMilliCents",
        {
          "int": "1000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hkeBiMonthlyEqCents",
      "op": "math.mul",
      "args": [
        "$n.hkeMonthlyCents",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "hkeMonthlyBasicCents",
      "op": "math.divRound",
      "args": [
        "$n.hkeBasicTenths",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hkeMonthlyFuelCents",
      "op": "math.divRound",
      "args": [
        "$n.hkeFuelChargeTenths",
        {
          "int": "10"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hkeMonthlyDiscountCents",
      "op": "math.divRound",
      "args": [
        "$n.hkeDiscountMilliCents",
        {
          "int": "1000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hkeMarginalBasicTenths",
      "op": "lookup.range",
      "args": [
        "$p.hkeMarginalRanges",
        "$n.checkedMonthlyKwh"
      ],
      "field": "rateTenths"
    },
    {
      "id": "safeBiMonthlyKwh",
      "op": "logic.if",
      "args": [
        "$n.hasKwh",
        "$n.biMonthlyKwh",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "safeMonthlyKwh",
      "op": "logic.if",
      "args": [
        "$n.hasKwh",
        "$n.checkedMonthlyKwh",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "rawClpAvgRateTenths",
      "op": "math.divRound",
      "args": [
        "$n.clpBiMonthlyRawTenths",
        "$n.safeBiMonthlyKwh"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "clpAvgRateTenths",
      "op": "logic.if",
      "args": [
        "$n.hasKwh",
        "$n.rawClpAvgRateTenths",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "safeMonthlyKwhTimes100",
      "op": "math.mul",
      "args": [
        "$n.safeMonthlyKwh",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "rawHkeAvgRateTenths",
      "op": "math.divRound",
      "args": [
        "$n.hkeMonthlyRawMilliCents",
        "$n.safeMonthlyKwhTimes100"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hkeAvgRateTenths",
      "op": "logic.if",
      "args": [
        "$n.hasKwh",
        "$n.rawHkeAvgRateTenths",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "clpDisplayCents",
      "op": "logic.if",
      "args": [
        "$n.isBiMonthlyView",
        "$n.clpBiMonthlyCents",
        "$n.clpMonthlyEqCents"
      ]
    },
    {
      "id": "hkeDisplayCents",
      "op": "logic.if",
      "args": [
        "$n.isBiMonthlyView",
        "$n.hkeBiMonthlyEqCents",
        "$n.hkeMonthlyCents"
      ]
    },
    {
      "id": "biMonthlyDiffHkeMinusClpCents",
      "op": "math.sub",
      "args": [
        "$n.hkeBiMonthlyEqCents",
        "$n.clpBiMonthlyCents"
      ]
    },
    {
      "id": "biMonthlyDiffClpMinusHkeCents",
      "op": "math.sub",
      "args": [
        "$n.clpBiMonthlyCents",
        "$n.hkeBiMonthlyEqCents"
      ]
    },
    {
      "id": "isClpCheaper",
      "op": "logic.gt",
      "args": [
        "$n.biMonthlyDiffHkeMinusClpCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isExactTie",
      "op": "logic.eq",
      "args": [
        "$n.biMonthlyDiffHkeMinusClpCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "tieOrHkeCode",
      "op": "logic.if",
      "args": [
        "$n.isExactTie",
        {
          "int": "0"
        },
        {
          "int": "-1"
        }
      ]
    },
    {
      "id": "cheaperCode",
      "op": "logic.if",
      "args": [
        "$n.isClpCheaper",
        {
          "int": "1"
        },
        "$n.tieOrHkeCode"
      ]
    },
    {
      "id": "absBiMonthlyDiffCents",
      "op": "logic.if",
      "args": [
        "$n.isClpCheaper",
        "$n.biMonthlyDiffHkeMinusClpCents",
        "$n.biMonthlyDiffClpMinusHkeCents"
      ]
    },
    {
      "id": "annualDiffCents",
      "op": "math.mul",
      "args": [
        "$n.absBiMonthlyDiffCents",
        {
          "int": "6"
        }
      ]
    },
    {
      "id": "diffHkeMinusClpCents",
      "op": "math.sub",
      "args": [
        "$n.hkeDisplayCents",
        "$n.clpDisplayCents"
      ]
    },
    {
      "id": "diffClpMinusHkeCents",
      "op": "math.sub",
      "args": [
        "$n.clpDisplayCents",
        "$n.hkeDisplayCents"
      ]
    },
    {
      "id": "displayDiffPos",
      "op": "logic.gte",
      "args": [
        "$n.diffHkeMinusClpCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "absDiffCents",
      "op": "logic.if",
      "args": [
        "$n.displayDiffPos",
        "$n.diffHkeMinusClpCents",
        "$n.diffClpMinusHkeCents"
      ]
    }
  ],
  "outputs": [
    {
      "id": "biMonthlyKwh",
      "ref": "$n.biMonthlyKwh",
      "type": "integer"
    },
    {
      "id": "clpBiMonthlyBasicCents",
      "ref": "$n.clpBiMonthlyBasicCents",
      "type": "money"
    },
    {
      "id": "clpBiMonthlyRebateCents",
      "ref": "$n.clpBiMonthlyRebateCents",
      "type": "money"
    },
    {
      "id": "clpBiMonthlyFuelCents",
      "ref": "$n.clpBiMonthlyFuelCents",
      "type": "money"
    },
    {
      "id": "clpBiMonthlyCents",
      "ref": "$n.clpBiMonthlyCents",
      "type": "money"
    },
    {
      "id": "clpMonthlyEqCents",
      "ref": "$n.clpMonthlyEqCents",
      "type": "money"
    },
    {
      "id": "clpMinApplied",
      "ref": "$n.clpMinApplied",
      "type": "integer"
    },
    {
      "id": "clpRebateRateTenths",
      "ref": "$n.clpRebateRateTenths",
      "type": "integer"
    },
    {
      "id": "clpAvgRateTenths",
      "ref": "$n.clpAvgRateTenths",
      "type": "integer"
    },
    {
      "id": "clpMarginalBasicTenths",
      "ref": "$n.clpMarginalBasicTenths",
      "type": "integer"
    },
    {
      "id": "hkeMonthlyBasicCents",
      "ref": "$n.hkeMonthlyBasicCents",
      "type": "money"
    },
    {
      "id": "hkeMonthlyFuelCents",
      "ref": "$n.hkeMonthlyFuelCents",
      "type": "money"
    },
    {
      "id": "hkeMonthlyDiscountCents",
      "ref": "$n.hkeMonthlyDiscountCents",
      "type": "money"
    },
    {
      "id": "hkeSuperSaverApplied",
      "ref": "$n.hkeSuperSaverApplied",
      "type": "integer"
    },
    {
      "id": "hkeMonthlyCents",
      "ref": "$n.hkeMonthlyCents",
      "type": "money"
    },
    {
      "id": "hkeBiMonthlyEqCents",
      "ref": "$n.hkeBiMonthlyEqCents",
      "type": "money"
    },
    {
      "id": "hkeMinApplied",
      "ref": "$n.hkeMinApplied",
      "type": "integer"
    },
    {
      "id": "hkeAvgRateTenths",
      "ref": "$n.hkeAvgRateTenths",
      "type": "integer"
    },
    {
      "id": "hkeMarginalBasicTenths",
      "ref": "$n.hkeMarginalBasicTenths",
      "type": "integer"
    },
    {
      "id": "clpDisplayCents",
      "ref": "$n.clpDisplayCents",
      "type": "money"
    },
    {
      "id": "hkeDisplayCents",
      "ref": "$n.hkeDisplayCents",
      "type": "money"
    },
    {
      "id": "biMonthlyDiffHkeMinusClpCents",
      "ref": "$n.biMonthlyDiffHkeMinusClpCents",
      "type": "money"
    },
    {
      "id": "annualDiffCents",
      "ref": "$n.annualDiffCents",
      "type": "money"
    },
    {
      "id": "diffHkeMinusClpCents",
      "ref": "$n.diffHkeMinusClpCents",
      "type": "money"
    },
    {
      "id": "absDiffCents",
      "ref": "$n.absDiffCents",
      "type": "money"
    },
    {
      "id": "cheaperCode",
      "ref": "$n.cheaperCode",
      "type": "integer"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "clpDisplayCents",
          "hkeDisplayCents",
          "clpAvgRateTenths",
          "hkeAvgRateTenths"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "HK-ELEC-01-DEFAULT-FAMILY-350-MONTHLY",
      "HK-ELEC-02-STUDIO-150-CLP-REBATE-162",
      "HK-ELEC-03-SUMMER-AC-700-MONTHLY",
      "HK-ELEC-04-HIGH-USAGE-1200-MONTHLY",
      "HK-ELEC-05-BIMONTHLY-VIEW-350",
      "HK-ELEC-06-ZERO-KWH-MIN-CHARGES",
      "HK-ELEC-07-LOW-20KWH-BELOW-MIN-CHARGES",
      "HK-ELEC-08-HKE-SUPERSAVER-100KWH-5PCT",
      "HK-ELEC-09-CLP-REBATE-BOUNDARY-200KWH-152",
      "HK-ELEC-10-CLP-REBATE-CLIFF-201KWH-ZERO",
      "HK-ELEC-11-HKE-BLOCK2-300KWH",
      "HK-ELEC-12-HKE-BLOCK3-500KWH",
      "HK-ELEC-13-TOP-BLOCK7-2500KWH",
      "HK-ELEC-14-JAN-2026-BASELINE-FUEL",
      "HK-ELEC-15-EXACT-TIE-150KWH-CUSTOM-FUEL",
      "HK-ELEC-16-MAX-BOUNDARY-10000KWH",
      "HK-ELEC-17-NO-FALSE-TIE-101KWH",
      "HK-ELEC-18-SUPERSAVER-SINGLE-ROUND-38KWH",
      "HK-ELEC-19-SUPERSAVER-SINGLE-ROUND-17KWH",
      "HK-ELEC-20-HIST-2026-FAMILY-350",
      "HK-ELEC-21-HIST-2026-ZERO-MIN-2130"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
