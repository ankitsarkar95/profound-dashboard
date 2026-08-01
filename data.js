// Auto-generated from Model_Ankit Sarkar_vF.xlsx - do not hand-edit.
// All monetary figures in $000s. Cell references in gen_data.py.
const MODEL = {
  "meta": {
    "source": "Model_Ankit Sarkar_vF.xlsx",
    "units": "$000s",
    "months": [
      "Jan '26",
      "Feb '26",
      "Mar '26",
      "Apr '26",
      "May '26",
      "Jun '26",
      "Jul '26",
      "Aug '26",
      "Sep '26",
      "Oct '26",
      "Nov '26",
      "Dec '26"
    ]
  },
  "given": {
    "startingARR": 55000,
    "startingCash": 110000,
    "startingHeadcount": 250,
    "minCash": 25000
  },
  "growth": {
    "revenueMonthly": [
      4772.395833,
      5155.376302,
      5548.172874,
      5950.998046,
      6364.068684,
      6787.606114,
      7221.836214,
      7666.989501,
      8123.301227,
      8591.011478,
      9070.365265,
      9561.61263
    ],
    "revenueFY26": 84813.734168,
    "revenueFY27": 159713.860694,
    "arrStart": 55000,
    "arrMonthly": [
      59537.5,
      64191.53125,
      68964.617734,
      73859.335367,
      78878.313043,
      84024.233704,
      89299.835436,
      94707.912581,
      100251.316872,
      105932.958594,
      111755.807766,
      117722.895346
    ],
    "arrFY27": 219761.155308,
    "arrGrowthFY26": 1.140416,
    "arrGrowthFY27": 0.866766,
    "revGrowthFY27": 0.883113,
    "netNewARRFY26": 62722.895346,
    "netNewARRFY27": 102038.259962
  },
  "profitability": {
    "grossMarginMonthly": [
      0.616364,
      0.616364,
      0.616364,
      0.616364,
      0.616364,
      0.616364,
      0.616364,
      0.616364,
      0.616364,
      0.616364,
      0.616364,
      0.616364
    ],
    "grossMarginFY26": 0.616364,
    "grossMarginFY27": 0.616364,
    "opMarginMonthly": [
      -0.529374,
      -0.501495,
      -0.477022,
      -0.455401,
      -0.436191,
      -0.419039,
      -0.403658,
      -0.389813,
      -0.377308,
      -0.365981,
      -0.355695,
      -0.346334
    ],
    "opMarginFY26": -0.409597,
    "opMarginFY27": -0.386979,
    "opIncomeMonthly": [
      -2526.383854,
      -2585.393546,
      -2646.60029,
      -2710.089352,
      -2775.949199,
      -2844.271607,
      -2915.151793,
      -2988.688531,
      -3064.984286,
      -3144.145348,
      -3226.281969,
      -3311.50851
    ],
    "opIncomeFY26": -34739.448283,
    "opIncomeFY27": -61805.877918,
    "grossProfitFY26": 52276.101606,
    "grossProfitFY27": 98441.815955
  },
  "cash": {
    "eopMonthly": [
      107473.616146,
      104888.2226,
      102241.622311,
      99531.532958,
      96755.58376,
      93911.312153,
      90996.16036,
      88007.471829,
      84942.487544,
      81798.342196,
      78572.060227,
      75260.551717
    ],
    "eopStart": 110000,
    "eopFY26": 75260.551717,
    "eopFY27": 13454.673799,
    "floor": 25000,
    "surplusFY26": 50260.551717,
    "shortfallFY27": -11545.326201,
    "runwayToFloorFwdDec26": 9.758402,
    "runwayTotalFwdDec26": 14.61231,
    "runwayToFloorFwdStart": 33.644927
  },
  "saas": {
    "ndrAnnualizedMonthlyBasis": 1.093807,
    "gdrAnnualizedMonthlyBasis": 0.859895,
    "burnMultipleFY26": 0.553856,
    "burnMultipleFY27": 0.605713,
    "magicNumberDec26": 1.364096,
    "magicNumberFY27": 2.494619,
    "ruleOf40FY26": 0.730819,
    "ruleOf40FY27": 0.479788,
    "revPerEmployeeFY26": 198.136574,
    "revPerEmployeeFY27": 272.048423
  },
  "assumptions": {
    "startMRR": 4583.333333,
    "nbJanPct": 0.075,
    "nbGrowth": 0.02,
    "churn": 0.0125,
    "expansion": 0.02,
    "csPctRev": 0.063636,
    "smPersPctRev": 0.302273,
    "rdGrowth": 0.035,
    "gnaGrowth": 0.01,
    "salaries": {
      "cs": 140,
      "sm": 190,
      "rd": 220,
      "gna": 170
    },
    "meritFY27": 0.05,
    "hcStartPct": {
      "cs": 0.1,
      "sm": 0.35,
      "rd": 0.4,
      "gna": 0.15
    },
    "cloudPct": 0.1,
    "aiPct": 0.18,
    "otherCorPct": 0.04,
    "smProgPct": 0.18,
    "gnaProgPct": 0.06,
    "rdProgPctPers": 0.235
  },
  "headcount": {
    "functions": [
      "Customer Support",
      "R&D",
      "S&M",
      "G&A"
    ],
    "start": [
      25,
      100,
      87.5,
      37.5
    ],
    "monthly": {
      "Customer Support": [
        26.03125,
        28.120234,
        30.262761,
        32.459989,
        34.713102,
        37.023306,
        39.391834,
        41.819943,
        44.308916,
        46.860063,
        49.47472,
        52.154251
      ],
      "R&D": [
        103.5,
        107.1225,
        110.871787,
        114.7523,
        118.768631,
        122.925533,
        127.227926,
        131.680904,
        136.289735,
        141.059876,
        145.996972,
        151.106866
      ],
      "S&M": [
        91.109375,
        98.42082,
        105.919664,
        113.609963,
        121.495857,
        129.581571,
        137.871419,
        146.3698,
        155.081205,
        164.010219,
        173.161519,
        182.539877
      ],
      "G&A": [
        37.875,
        38.25375,
        38.636288,
        39.02265,
        39.412877,
        39.807006,
        40.205076,
        40.607126,
        41.013198,
        41.42333,
        41.837563,
        42.255939
      ]
    },
    "fy27": [
      69.140199,
      228.332849,
      241.990698,
      47.615049
    ],
    "totalStart": 250,
    "totalDec26": 428.056933,
    "totalFY27": 587.078795
  }
};
