/* Scenario engine — a faithful JS re-implementation of the operating model's
   formula chain, used ONLY for the what-if sandbox. The base case shown on the
   dashboard is always the values extracted from the workbook itself (data.js);
   this engine exists so sliders can produce scenario overlays without ever
   touching the model. At base slider positions it reproduces the model's
   outputs to rounding tolerance (asserted at load — see app.js).

   Formula sources (workbook cells) are noted inline. */
(function () {
  "use strict";

  const A = () => MODEL.assumptions;
  const G = () => MODEL.given;

  // Adjustable parameters and their base-case values (from Assumptions & Notes)
  window.SCENARIO_PARAMS = [
    { key: "nbGrowth",  label: "New bookings growth",     unit: "% / mo", min: 0,    max: 0.05, step: 0.0025, base: () => A().nbGrowth,  hint: "MoM growth in new-logo bookings (H23)" },
    { key: "churn",     label: "Churn",                   unit: "% / mo", min: 0,    max: 0.04, step: 0.0025, base: () => A().churn,     hint: "% of beginning MRR churned each month (G25)" },
    { key: "expansion", label: "Expansion",               unit: "% / mo", min: 0,    max: 0.04, step: 0.0025, base: () => A().expansion, hint: "% of beginning MRR expanded each month (G26)" },
    { key: "aiPct",     label: "AI / model inference",    unit: "% of revenue", min: 0.05, max: 0.30, step: 0.01, base: () => A().aiPct,  hint: "Largest cost-of-revenue line; the gross-margin lever (G70)" },
    { key: "smProgPct", label: "S&M program spend",       unit: "% of revenue", min: 0.05, max: 0.30, step: 0.01, base: () => A().smProgPct, hint: "Non-personnel sales & marketing spend (G79)" },
    { key: "rdGrowth",  label: "R&D hiring growth",       unit: "% / mo", min: 0,    max: 0.07, step: 0.005,  base: () => A().rdGrowth,  hint: "MoM growth in R&D headcount (G45)" },
  ];

  window.baseParams = function () {
    const p = {};
    SCENARIO_PARAMS.forEach((s) => (p[s.key] = s.base()));
    return p;
  };

  window.isBaseParams = function (p) {
    return SCENARIO_PARAMS.every((s) => Math.abs(p[s.key] - s.base()) < 1e-9);
  };

  /* Run the model for a parameter set. Returns an object with the same shape
     as MODEL's growth/profitability/cash/saas/headcount sections. */
  window.runScenario = function (p) {
    const a = A();
    const startHC = G().startingHeadcount;
    const floor = G().minCash;

    // ---- Revenue: monthly MRR bridge (P&L rows 10-21) ----
    const bop = [], nb = [], eop = [], rev = [], arr = [];
    let curBop = a.startMRR;                       // G10 = starting MRR
    let curNb = a.startMRR * a.nbJanPct;           // G11 = G10 * G22
    for (let m = 0; m < 12; m++) {
      if (m > 0) curNb = nb[m - 1] * (1 + p.nbGrowth);   // H11 = G11*(1+growth)
      bop.push(curBop);
      nb.push(curNb);
      const churned = p.churn * curBop;            // G13
      const expanded = p.expansion * curBop;       // G15
      const e = curBop + curNb - churned + expanded; // G17
      eop.push(e);
      rev.push((curBop + e) / 2);                  // G21 = AVERAGE(G10,G17)
      arr.push(e * 12);                            // G18
      curBop = e;
    }
    const revFY26 = rev.reduce((s, v) => s + v, 0);           // T21
    const arrStart = a.startMRR * 12;                          // F18
    const arrGrowthFY26 = arr[11] / arrStart - 1;              // T19
    const decArrG = arr[11] / arr[10] - 1;                     // R19
    const arrGrowthFY27 = Math.pow(1 + decArrG, 12) - 1;       // U19 (Dec'26 compounded)
    const arrFY27 = arr[11] * (1 + arrGrowthFY27);             // U18
    const decRevG = rev[11] / rev[10] - 1;                     // R22
    const revGrowthFY27 = Math.pow(1 + decRevG, 12) - 1;       // U22
    const revFY27 = revFY26 * (1 + revGrowthFY27);             // U21

    // ---- Monthly costs (P&L rows 24-61; Headcount tab detail blocks) ----
    const csCph = a.salaries.cs / 12, smCph = a.salaries.sm / 12,
          rdCph = a.salaries.rd / 12, gaCph = a.salaries.gna / 12; // no merit in 2026
    const gp = [], gm = [], opInc = [], om = [];
    const csHc = [], rdHcArr = [], smHc = [], gaHcArr = [];
    const smPersM = [], smProgM = [];
    let rdHc = a.hcStartPct.rd * startHC;          // F44 = 100
    let gaHc = a.hcStartPct.gna * startHC;         // F67 = 37.5
    let gpFY26 = 0, opIncFY26 = 0;
    for (let m = 0; m < 12; m++) {
      const r = rev[m];
      const cor = a.cloudPct * r + p.aiPct * r + a.csPctRev * r + a.otherCorPct * r; // rows 24-32
      const gpm = r - cor;                          // G34
      gp.push(gpm); gm.push(gpm / r);               // G35
      rdHc = rdHc * (1 + p.rdGrowth);               // G44
      gaHc = gaHc * (1 + a.gnaGrowth);              // G67
      const rdPers = rdHc * rdCph;                  // G48
      const rdProg = a.rdProgPctPers * rdPers;      // G39
      const smPers = a.smPersPctRev * r;            // G59
      const smProg = p.smProgPct * r;               // G46
      const gaPers = gaHc * gaCph;                  // G71
      const gaProg = a.gnaProgPct * r;              // G53
      const opex = rdPers + rdProg + smPers + smProg + gaPers + gaProg; // G58
      const oi = gpm - opex;                        // G60
      opInc.push(oi); om.push(oi / r);              // G61
      gpFY26 += gpm; opIncFY26 += oi;
      csHc.push((a.csPctRev * r) / csCph);          // G33 = cost / cost-per-head
      rdHcArr.push(rdHc);
      smHc.push(smPers / smCph);                    // G56
      gaHcArr.push(gaHc);
      smPersM.push(smPers); smProgM.push(smProg);
    }
    const gmFY26 = gpFY26 / revFY26;                // T35
    const omFY26 = opIncFY26 / revFY26;             // T61
    const smPersFY26 = smPersM.reduce((s, v) => s + v, 0);   // T44
    const smProgFY26 = smProgM.reduce((s, v) => s + v, 0);   // T46

    // ---- FY27 (annual; note 10: Dec'26 growth & margin assumptions) ----
    const merit = a.meritFY27;
    const cor27 = a.cloudPct * revFY27 + p.aiPct * revFY27 + a.csPctRev * revFY27 + a.otherCorPct * revFY27;
    const gp27 = revFY27 - cor27;                   // U34
    const gm27 = gp27 / revFY27;                    // U35
    const rdHc27 = rdHcArr[11] * Math.pow(1 + p.rdGrowth, 12);       // U44 = T44*(1+U45)
    const rdPers27 = rdHc27 * (rdCph * (1 + merit) * 12);            // U48
    const rdProg27 = a.rdProgPctPers * rdPers27;                     // U39
    const smPers27 = a.smPersPctRev * revFY27;                       // U59
    const smProg27 = smProgFY26 * (1 + p.smProgPct);                 // U46 = T46*(1+U47) — growth basis, as modeled
    const gaHc27 = gaHcArr[11] * Math.pow(1 + a.gnaGrowth, 12);      // U67
    const gaPers27 = gaHc27 * (gaCph * (1 + merit) * 12);            // U71
    const gaProg27 = a.gnaProgPct * revFY27;                         // U53
    const opex27 = rdPers27 + rdProg27 + smPers27 + smProg27 + gaPers27 + gaProg27; // U58
    const opInc27 = gp27 - opex27;                  // U60
    const om27 = opInc27 / revFY27;                 // U61
    const csHc27 = (a.csPctRev * revFY27) / (csCph * (1 + merit) * 12);  // U33
    const smHc27 = smPers27 / (smCph * (1 + merit) * 12);                // U56

    // ---- Cash (Runway & Cash rows 10-20) ----
    const cashM = [];
    let c = G().startingCash;
    for (let m = 0; m < 12; m++) { c += opInc[m]; cashM.push(c); }
    const cashFY26 = cashM[11];                     // T12
    const cashFY27 = cashFY26 + opInc27;            // U12
    const burning27 = opInc27 < 0;
    const runwayToFloor = burning27 ? ((cashFY26 - floor) / -opInc27) * 12 : Infinity; // R17
    const runwayTotal = burning27 ? (cashFY26 / -opInc27) * 12 : Infinity;             // R16

    // ---- SaaS metrics (P&L rows 70-87) ----
    const ndr = Math.pow(1 - p.churn + p.expansion, 12);   // G74
    const gdr = Math.pow(1 - p.churn, 12);                 // G75
    const netNew26 = arr[11] - arrStart;                   // T72
    const netNew27 = arrFY27 - arr[11];                    // U72
    const totalHcDec26 = csHc[11] + rdHcArr[11] + smHc[11] + gaHcArr[11]; // Headcount R18
    const totalHc27 = csHc27 + rdHc27 + smHc27 + gaHc27;                  // U18

    return {
      growth: {
        revenueMonthly: rev, revenueFY26: revFY26, revenueFY27: revFY27,
        arrStart: arrStart, arrMonthly: arr, arrFY27: arrFY27,
        arrGrowthFY26: arrGrowthFY26, arrGrowthFY27: arrGrowthFY27,
        revGrowthFY27: revGrowthFY27,
        netNewARRFY26: netNew26, netNewARRFY27: netNew27,
      },
      profitability: {
        grossMarginMonthly: gm, grossMarginFY26: gmFY26, grossMarginFY27: gm27,
        opMarginMonthly: om, opMarginFY26: omFY26, opMarginFY27: om27,
        opIncomeMonthly: opInc, opIncomeFY26: opIncFY26, opIncomeFY27: opInc27,
        grossProfitFY26: gpFY26, grossProfitFY27: gp27,
      },
      cash: {
        eopMonthly: cashM, eopStart: G().startingCash, eopFY26: cashFY26, eopFY27: cashFY27,
        floor: floor, surplusFY26: cashFY26 - floor, shortfallFY27: cashFY27 - floor,
        runwayToFloorFwdDec26: runwayToFloor, runwayTotalFwdDec26: runwayTotal,
      },
      saas: {
        ndrAnnualizedMonthlyBasis: ndr, gdrAnnualizedMonthlyBasis: gdr,
        burnMultipleFY26: -opIncFY26 / netNew26,           // T79
        burnMultipleFY27: -opInc27 / netNew27,             // U79
        magicNumberDec26: (arr[11] - arr[10]) / (smPersM[10] + smProgM[10]), // R80
        magicNumberFY27: netNew27 / (smPersFY26 + smProgFY26),               // U80
        ruleOf40FY26: arrGrowthFY26 + omFY26,              // T82
        ruleOf40FY27: arrGrowthFY27 + om27,                // U82
        revPerEmployeeFY26: revFY26 / totalHcDec26,        // T87
        revPerEmployeeFY27: revFY27 / totalHc27,           // U87
      },
      headcount: {
        functions: MODEL.headcount.functions,
        start: MODEL.headcount.start,
        monthly: { "Customer Support": csHc, "R&D": rdHcArr, "S&M": smHc, "G&A": gaHcArr },
        fy27: [csHc27, rdHc27, smHc27, gaHc27],
        totalStart: startHC, totalDec26: totalHcDec26, totalFY27: totalHc27,
      },
    };
  };

  /* Parity check: engine at base params vs. values extracted from the workbook.
     Returns { pass, maxRelDev, detail }. */
  window.engineParity = function () {
    const s = runScenario(baseParams());
    const checks = [
      ["revenueFY26", s.growth.revenueFY26, MODEL.growth.revenueFY26],
      ["revenueFY27", s.growth.revenueFY27, MODEL.growth.revenueFY27],
      ["arrFY27", s.growth.arrFY27, MODEL.growth.arrFY27],
      ["arrDec26", s.growth.arrMonthly[11], MODEL.growth.arrMonthly[11]],
      ["opIncomeFY26", s.profitability.opIncomeFY26, MODEL.profitability.opIncomeFY26],
      ["opIncomeFY27", s.profitability.opIncomeFY27, MODEL.profitability.opIncomeFY27],
      ["grossMarginFY26", s.profitability.grossMarginFY26, MODEL.profitability.grossMarginFY26],
      ["cashFY26", s.cash.eopFY26, MODEL.cash.eopFY26],
      ["cashFY27", s.cash.eopFY27, MODEL.cash.eopFY27],
      ["ndr", s.saas.ndrAnnualizedMonthlyBasis, MODEL.saas.ndrAnnualizedMonthlyBasis],
      ["burnFY27", s.saas.burnMultipleFY27, MODEL.saas.burnMultipleFY27],
      ["magicDec26", s.saas.magicNumberDec26, MODEL.saas.magicNumberDec26],
      ["hcTotalFY27", s.headcount.totalFY27, MODEL.headcount.totalFY27],
      ["runwayToFloor", s.cash.runwayToFloorFwdDec26, MODEL.cash.runwayToFloorFwdDec26],
    ];
    let maxRelDev = 0;
    const detail = checks.map(([name, got, want]) => {
      const dev = Math.abs(got - want) / Math.max(Math.abs(want), 1e-9);
      if (dev > maxRelDev) maxRelDev = dev;
      return { name, got, want, relDev: dev };
    });
    return { pass: maxRelDev < 1e-3, maxRelDev, detail };
  };
})();
