/* Profound take-home dashboard — presentation layer.
   Base case: values extracted verbatim from the model workbook (data.js).
   Scenario mode: engine.js recomputes the model's formula chain in-browser;
   the workbook and the base case are never modified. */
(function () {
  "use strict";

  // ---------- helpers ----------
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const fmtK = (v, dp = 0) =>
    (v < 0 ? "−" : "") + "$" + Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: dp, minimumFractionDigits: dp }) + "K";
  const fmtNum = (v, dp = 0) => v.toLocaleString("en-US", { maximumFractionDigits: dp, minimumFractionDigits: dp });
  const fmtPct = (v, dp = 1) => (v < 0 ? "−" : "") + Math.abs(v * 100).toFixed(dp) + "%";
  const fmtX = (v) => (isFinite(v) && v >= 0 ? v.toFixed(2) + "x" : "n/a");
  const fmtMo = (v) => (isFinite(v) ? v.toFixed(1) : "n/a");

  const M = MODEL;

  // ---------- state ----------
  let VIEW = M;              // what the dashboard renders
  let SCEN = false;          // scenario mode active?
  let params = baseParams();
  let revView = "monthly";
  let opView = "monthly";
  let charts = [];

  // ---------- theme ----------
  function themeVals() {
    return {
      surface: css("--surface"), ink: css("--ink"), ink2: css("--ink-2"),
      muted: css("--muted"), grid: css("--grid"), baseline: css("--baseline"),
      border: css("--border"), s1: css("--s1"), s2: css("--s2"), s3: css("--s3"),
      s4: css("--s4"), critical: css("--critical"), criticalWash: css("--critical-wash"),
      good: css("--good-text"),
    };
  }
  function hexWash(hex, alpha) {
    const h = hex.replace("#", "");
    return `rgba(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}, ${alpha})`;
  }

  // ---------- banner ----------
  function renderBanner() {
    const alertEl = $(".alert");
    const V = VIEW;
    const breach = V.cash.shortfallFY27 < 0;
    alertEl.classList.toggle("ok", SCEN && !breach);
    if (!SCEN) {
      $("#bannerKicker").textContent = "Key finding · cash floor breached in FY27";
      $("#bannerTitle").textContent = "Without new funding, cash ends FY27 below the $25,000K minimum";
      $("#bannerText").textContent = "The base case holds a comfortable surplus all through 2026 — " +
        fmtK(M.cash.surplusFY26) + " above the floor at Dec 2026 — but the FY27 operating loss carries the ending balance to " +
        fmtK(M.cash.eopFY27) + ", through the minimum cash requirement. A raise is needed before end of FY27.";
      $("#bannerHero").textContent = fmtK(M.cash.shortfallFY27);
      $("#bannerHeroLabel").textContent = "FY27 ending cash vs. $25,000K floor";
    } else {
      $("#bannerKicker").textContent = breach ? "Scenario · cash floor still breached in FY27" : "Scenario · cash floor cleared in FY27";
      $("#bannerTitle").textContent = breach
        ? "Under these assumptions, cash still ends FY27 below the $25,000K minimum"
        : "Under these assumptions, cash ends FY27 above the $25,000K minimum";
      $("#bannerText").textContent = "Scenario recomputed in-browser from the model's formula chain — the model itself is unchanged. " +
        "Base case: FY27 ending cash " + fmtK(M.cash.eopFY27) + " (" + fmtK(M.cash.shortfallFY27) + " vs. floor).";
      $("#bannerHero").textContent = (breach ? "" : "+") + fmtK(V.cash.shortfallFY27);
      $("#bannerHeroLabel").textContent = "Scenario FY27 ending cash " + fmtK(V.cash.eopFY27) + " vs. $25,000K floor";
    }
  }

  // ---------- tiles ----------
  function renderTiles() {
    const V = VIEW;
    $("#tileCashFY26").textContent = fmtK(V.cash.eopFY26);
    $("#tileSurplusFY26").textContent = (V.cash.surplusFY26 >= 0 ? "+" : "") + fmtK(V.cash.surplusFY26);
    const fy27El = $("#tileCashFY27");
    fy27El.textContent = fmtK(V.cash.eopFY27);
    fy27El.classList.toggle("crit", V.cash.shortfallFY27 < 0);
    $("#tileShortfallLine").innerHTML = V.cash.shortfallFY27 < 0
      ? `<span class="down-bad">${fmtK(V.cash.shortfallFY27)}</span> below the $25,000K floor`
      : `<span class="up-good">+${fmtK(V.cash.shortfallFY27)}</span> above the $25,000K floor`;
    $("#tileRunwayFloor").textContent = fmtMo(V.cash.runwayToFloorFwdDec26);
    $("#tileRunwayZero").textContent = fmtMo(V.cash.runwayTotalFwdDec26);

    $("#tileRevFY26").textContent = fmtK(V.growth.revenueFY26);
    $("#tileRevFY27").textContent = fmtK(V.growth.revenueFY27);
    $("#tileRevGrowthFY27").textContent = "+" + fmtPct(V.growth.revGrowthFY27);
    $("#tileArrGrowthFY27").textContent = (V.growth.arrGrowthFY27 >= 0 ? "+" : "") + fmtPct(V.growth.arrGrowthFY27);
    $("#tileArrFY27").textContent = fmtK(V.growth.arrFY27);
    $("#tileArrGrowthFY26").textContent = (V.growth.arrGrowthFY26 >= 0 ? "+" : "") + fmtPct(V.growth.arrGrowthFY26);

    $("#tileGM").textContent = fmtPct(V.profitability.grossMarginFY26);
    $("#tileOMFY26").textContent = fmtPct(V.profitability.opMarginFY26);
    $("#tileOMFY27").textContent = fmtPct(V.profitability.opMarginFY27);
    $("#tileOMDelta").textContent = ((V.profitability.opMarginFY27 - V.profitability.opMarginFY26) * 100).toFixed(1);
    $("#tileOpIncFY26").textContent = fmtK(V.profitability.opIncomeFY26);
    $("#tileOpIncFY27").textContent = fmtK(V.profitability.opIncomeFY27);

    $("#tileNDR").textContent = fmtPct(V.saas.ndrAnnualizedMonthlyBasis);
    $("#tileGDR").textContent = fmtPct(V.saas.gdrAnnualizedMonthlyBasis);
    $("#tileBurnFY26").textContent = fmtX(V.saas.burnMultipleFY26);
    $("#tileBurnFY27").textContent = fmtX(V.saas.burnMultipleFY27);
    $("#tileMagicDec26").textContent = V.saas.magicNumberDec26.toFixed(2);
    $("#tileMagicFY27").textContent = V.saas.magicNumberFY27.toFixed(2);
    $("#tileR40FY26").textContent = fmtPct(V.saas.ruleOf40FY26);
    $("#tileR40FY27").textContent = fmtPct(V.saas.ruleOf40FY27);
    $("#tileRPEFY26").textContent = fmtK(V.saas.revPerEmployeeFY26);
    $("#tileRPEFY27").textContent = fmtK(V.saas.revPerEmployeeFY27);

    $("#tileHCFY27").textContent = fmtNum(V.headcount.totalFY27);
    $("#tileHCDec26").textContent = fmtNum(V.headcount.totalDec26);
    $("#tileHCMix").innerHTML = V.headcount.functions
      .map((f, i) => `${f}: <strong>${fmtNum(V.headcount.fy27[i])}</strong>`).join(" &middot; ");

    $$(".scen-pill").forEach((el) => (el.hidden = !SCEN));
  }

  // ---------- chart plumbing ----------
  const destroyAll = () => { charts.forEach((c) => c.destroy()); charts = []; };

  const baseTooltip = (t, valueFmt) => ({
    backgroundColor: t.surface, borderColor: t.border, borderWidth: 1,
    titleColor: t.ink, bodyColor: t.ink2, padding: 10, cornerRadius: 8,
    displayColors: true, boxWidth: 8, boxHeight: 8, usePointStyle: true,
    callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${valueFmt(ctx.parsed.y)}` },
  });
  const gridOpts = (t) => ({ color: t.grid, drawTicks: false });
  const tickOpts = (t, fmt) => ({ color: t.muted, font: { size: 11 }, padding: 6, callback: fmt });
  const legendOpts = (t) => ({
    position: "top", align: "end",
    labels: { color: t.ink2, usePointStyle: true, pointStyle: "circle", boxWidth: 7, boxHeight: 7, font: { size: 12 } },
  });
  const baseLine = (t, label, data) => ({
    label, data, borderColor: t.baseline, borderWidth: 1.5, borderDash: [4, 3],
    pointRadius: 0, pointHoverRadius: 4, pointBackgroundColor: t.baseline,
    fill: false, tension: 0, type: "line", order: 0,
  });

  const crosshair = {
    id: "crosshair",
    afterDraw(chart) {
      const active = chart.tooltip && chart.tooltip.getActiveElements();
      if (!active || !active.length || !chart.$theme) return;
      const x = active[0].element.x;
      const { top, bottom } = chart.chartArea;
      const ctx = chart.ctx;
      ctx.save();
      ctx.strokeStyle = chart.$theme.baseline;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
      ctx.restore();
    },
  };

  const floorPlugin = {
    id: "floorPlugin",
    beforeDatasetsDraw(chart) {
      if (!chart.$floor) return;
      const { left, right, bottom } = chart.chartArea;
      const y = chart.scales.y.getPixelForValue(chart.$floor);
      const ctx = chart.ctx;
      ctx.save();
      ctx.fillStyle = chart.$theme.criticalWash;
      ctx.fillRect(left, y, right - left, bottom - y);
      ctx.strokeStyle = chart.$theme.critical;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
      ctx.fillStyle = chart.$theme.critical;
      ctx.font = "600 11px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.textAlign = "left"; ctx.textBaseline = "bottom";
      ctx.fillText("Minimum cash floor · $25,000K", left + 6, y - 4);
      ctx.restore();
    },
    afterDatasetsDraw(chart) {
      if (!chart.$endLabel) return;
      const meta = chart.getDatasetMeta(chart.$endDatasetIdx || 0);
      const pt = meta.data[meta.data.length - 1];
      if (!pt) return;
      const v = chart.$endLabel;
      const ctx = chart.ctx;
      ctx.save();
      ctx.fillStyle = v.color;
      ctx.font = "650 12px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.textAlign = "right"; ctx.textBaseline = "bottom";
      ctx.fillText(v.line1, pt.x - 10, pt.y - 8);
      ctx.font = "600 11px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.fillText(v.line2, pt.x - 10, pt.y + 6);
      ctx.restore();
    },
  };
  Chart.register(crosshair, floorPlugin);

  function buildTable(id, head, rows) {
    const host = document.getElementById("tbl-" + id);
    if (!host) return;
    const thead = "<tr>" + head.map((h) => `<th scope="col">${h}</th>`).join("") + "</tr>";
    const body = rows.map((r) =>
      "<tr>" + r.map((c, i) => (i === 0 ? `<th scope="row" style="font-weight:500">${c}</th>` : `<td>${c}</td>`)).join("") + "</tr>").join("");
    host.innerHTML = `<table class="data"><thead>${thead}</thead><tbody>${body}</tbody></table>`;
  }

  // ---------- charts ----------
  function buildCharts() {
    destroyAll();
    const t = themeVals();
    const V = VIEW;
    Chart.defaults.font.family = "system-ui, -apple-system, 'Segoe UI', sans-serif";
    const scenLabel = SCEN ? "Scenario" : null;

    // ----- Cash -----
    {
      const labels = ["Dec '25", ...M.meta.months, "Dec '27"];
      const data = [V.cash.eopStart, ...V.cash.eopMonthly, V.cash.eopFY27];
      const n = data.length;
      const breach = V.cash.shortfallFY27 < 0;
      const endColor = breach ? t.critical : t.good;
      const datasets = [{
        label: scenLabel ? "Cash (scenario)" : "Cash, end of period",
        data,
        borderColor: t.s1, borderWidth: 2,
        pointRadius: (ctx) => (ctx.dataIndex === n - 1 ? 6 : 3.5),
        pointHoverRadius: 7,
        pointBackgroundColor: (ctx) => (ctx.dataIndex === n - 1 ? endColor : t.s1),
        pointBorderColor: t.surface, pointBorderWidth: 2,
        backgroundColor: hexWash(t.s1, 0.1), fill: "origin", tension: 0, order: 1,
        segment: { borderDash: (ctx) => (ctx.p1DataIndex === n - 1 ? [5, 4] : undefined) },
      }];
      if (SCEN) datasets.push(baseLine(t, "Cash (base case)", [M.cash.eopStart, ...M.cash.eopMonthly, M.cash.eopFY27]));
      const chart = new Chart($("#cashChart"), {
        type: "line",
        data: { labels, datasets },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          layout: { padding: { top: 8 } },
          plugins: {
            legend: SCEN ? legendOpts(t) : { display: false },
            tooltip: baseTooltip(t, (v) => fmtK(v)),
          },
          scales: {
            y: { suggestedMin: 0, grid: gridOpts(t), border: { color: t.baseline }, ticks: tickOpts(t, (v) => fmtNum(v)) },
            x: { grid: { display: false }, border: { color: t.baseline }, ticks: { color: t.muted, font: { size: 11 }, maxRotation: 45 } },
          },
        },
      });
      chart.$theme = t;
      chart.$floor = M.cash.floor;
      chart.$endDatasetIdx = 0;
      chart.$endLabel = {
        color: endColor,
        line1: fmtK(V.cash.eopFY27),
        line2: (breach ? "" : "+") + fmtK(V.cash.shortfallFY27) + " vs. floor",
      };
      charts.push(chart);
      buildTable("cashChart", ["Period", "Cash EOP ($000s)", "vs. floor ($000s)"],
        labels.map((l, i) => [l, fmtNum(data[i]), fmtNum(data[i] - M.cash.floor)]));
    }

    // ----- Revenue -----
    {
      const monthly = revView === "monthly";
      $("#revSub").textContent = monthly ? "Monthly, 2026. $000s." : "FY26 vs. FY27. $000s.";
      const labels = monthly ? M.meta.months : ["FY26", "FY27"];
      const data = monthly ? V.growth.revenueMonthly : [V.growth.revenueFY26, V.growth.revenueFY27];
      const datasets = [{
        label: scenLabel ? "Revenue (scenario)" : "Revenue",
        data, backgroundColor: t.s1,
        borderRadius: { topLeft: 4, topRight: 4 }, borderSkipped: "bottom",
        maxBarThickness: monthly ? 24 : 56, categoryPercentage: 0.7, barPercentage: 0.9, order: 1,
      }];
      if (SCEN) {
        const baseData = monthly ? M.growth.revenueMonthly : [M.growth.revenueFY26, M.growth.revenueFY27];
        datasets.push(baseLine(t, "Revenue (base case)", baseData));
      }
      const chart = new Chart($("#revChart"), {
        type: "bar",
        data: { labels, datasets },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: { legend: SCEN ? legendOpts(t) : { display: false }, tooltip: baseTooltip(t, (v) => fmtK(v)) },
          scales: {
            y: { beginAtZero: true, grid: gridOpts(t), border: { color: t.baseline }, ticks: tickOpts(t, (v) => fmtNum(v)) },
            x: { grid: { display: false }, border: { color: t.baseline }, ticks: { color: t.muted, font: { size: 11 } } },
          },
        },
      });
      charts.push(chart);
      buildTable("revChart", ["Period", "Revenue ($000s)"],
        [...M.meta.months.map((m, i) => [m, fmtNum(V.growth.revenueMonthly[i])]),
         ["FY26", fmtNum(V.growth.revenueFY26)], ["FY27", fmtNum(V.growth.revenueFY27)]]);
    }

    // ----- ARR -----
    {
      const labels = ["Dec '25", ...M.meta.months, "Dec '27"];
      const data = [V.growth.arrStart, ...V.growth.arrMonthly, V.growth.arrFY27];
      const n = data.length;
      const datasets = [{
        label: scenLabel ? "Ending ARR (scenario)" : "Ending ARR",
        data, borderColor: t.s3, borderWidth: 2,
        pointRadius: 3.5, pointHoverRadius: 7,
        pointBackgroundColor: t.s3, pointBorderColor: t.surface, pointBorderWidth: 2,
        backgroundColor: hexWash(t.s3, 0.1), fill: "origin", tension: 0, order: 1,
        segment: { borderDash: (ctx) => (ctx.p1DataIndex === n - 1 ? [5, 4] : undefined) },
      }];
      if (SCEN) datasets.push(baseLine(t, "Ending ARR (base case)", [M.growth.arrStart, ...M.growth.arrMonthly, M.growth.arrFY27]));
      const chart = new Chart($("#arrChart"), {
        type: "line",
        data: { labels, datasets },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: { legend: SCEN ? legendOpts(t) : { display: false }, tooltip: baseTooltip(t, (v) => fmtK(v)) },
          scales: {
            y: { beginAtZero: true, grid: gridOpts(t), border: { color: t.baseline }, ticks: tickOpts(t, (v) => fmtNum(v)) },
            x: { grid: { display: false }, border: { color: t.baseline }, ticks: { color: t.muted, font: { size: 11 }, maxRotation: 45 } },
          },
        },
      });
      chart.$theme = t;
      charts.push(chart);
      buildTable("arrChart", ["Period", "Ending ARR ($000s)"], labels.map((l, i) => [l, fmtNum(data[i])]));
    }

    // ----- Margins -----
    {
      const mkLine = (label, data, color) => ({
        label, data, borderColor: color, borderWidth: 2,
        pointRadius: 3, pointHoverRadius: 6,
        pointBackgroundColor: color, pointBorderColor: t.surface, pointBorderWidth: 2, tension: 0, order: 1,
      });
      const datasets = [
        mkLine(scenLabel ? "Gross margin (scenario)" : "Gross margin", V.profitability.grossMarginMonthly.map((v) => v * 100), t.s1),
        mkLine(scenLabel ? "Operating margin (scenario)" : "Operating margin", V.profitability.opMarginMonthly.map((v) => v * 100), t.s2),
      ];
      if (SCEN) {
        datasets.push(baseLine(t, "Gross margin (base)", M.profitability.grossMarginMonthly.map((v) => v * 100)));
        datasets.push(baseLine(t, "Operating margin (base)", M.profitability.opMarginMonthly.map((v) => v * 100)));
      }
      const chart = new Chart($("#marginChart"), {
        type: "line",
        data: { labels: M.meta.months, datasets },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: legendOpts(t),
            tooltip: baseTooltip(t, (v) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%"),
          },
          scales: {
            y: {
              grid: { color: (ctx) => (ctx.tick.value === 0 ? t.baseline : t.grid), drawTicks: false },
              border: { color: t.baseline }, ticks: tickOpts(t, (v) => v + "%"),
            },
            x: { grid: { display: false }, border: { color: t.baseline }, ticks: { color: t.muted, font: { size: 11 } } },
          },
        },
      });
      chart.$theme = t;
      charts.push(chart);
      buildTable("marginChart", ["Month", "Gross margin", "Operating margin"],
        M.meta.months.map((m, i) => [m, fmtPct(V.profitability.grossMarginMonthly[i]), fmtPct(V.profitability.opMarginMonthly[i])]));
    }

    // ----- Operating income -----
    {
      const monthly = opView === "monthly";
      $("#opIncSub").textContent = monthly ? "Monthly, 2026. $000s." : "FY26 vs. FY27. $000s.";
      const labels = monthly ? M.meta.months : ["FY26", "FY27"];
      const data = monthly ? V.profitability.opIncomeMonthly : [V.profitability.opIncomeFY26, V.profitability.opIncomeFY27];
      const datasets = [{
        label: scenLabel ? "Operating income (scenario)" : "Operating income (loss)",
        data, backgroundColor: t.s2,
        borderRadius: { bottomLeft: 4, bottomRight: 4 }, borderSkipped: "top",
        maxBarThickness: monthly ? 24 : 56, categoryPercentage: 0.7, barPercentage: 0.9, order: 1,
      }];
      if (SCEN) {
        const baseData = monthly ? M.profitability.opIncomeMonthly : [M.profitability.opIncomeFY26, M.profitability.opIncomeFY27];
        datasets.push(baseLine(t, "Base case", baseData));
      }
      const chart = new Chart($("#opIncChart"), {
        type: "bar",
        data: { labels, datasets },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: { legend: SCEN ? legendOpts(t) : { display: false }, tooltip: baseTooltip(t, (v) => fmtK(v)) },
          scales: {
            y: {
              grid: { color: (ctx) => (ctx.tick.value === 0 ? t.baseline : t.grid), drawTicks: false },
              border: { color: t.baseline }, ticks: tickOpts(t, (v) => fmtNum(v)),
            },
            x: { grid: { display: false }, border: { color: t.baseline }, ticks: { color: t.muted, font: { size: 11 } }, position: "top" },
          },
        },
      });
      charts.push(chart);
      buildTable("opIncChart", ["Period", "Operating income ($000s)"],
        [...M.meta.months.map((m, i) => [m, fmtNum(V.profitability.opIncomeMonthly[i])]),
         ["FY26", fmtNum(V.profitability.opIncomeFY26)], ["FY27", fmtNum(V.profitability.opIncomeFY27)]]);
    }

    // ----- Headcount -----
    {
      const labels = ["Dec '25", ...M.meta.months, "Dec '27"];
      const seriesColors = [t.s1, t.s2, t.s3, t.s4];
      const datasets = V.headcount.functions.map((f, i) => ({
        label: f,
        data: [V.headcount.start[i], ...V.headcount.monthly[f], V.headcount.fy27[i]],
        backgroundColor: seriesColors[i],
        borderColor: t.surface, borderWidth: 1,
        maxBarThickness: 24, categoryPercentage: 0.72, barPercentage: 1, order: 1, stack: "hc",
      }));
      if (SCEN) {
        const baseTotals = labels.map((_, i) =>
          M.headcount.functions.reduce((s, f, fi) =>
            s + [M.headcount.start[fi], ...M.headcount.monthly[f], M.headcount.fy27[fi]][i], 0));
        datasets.push({ ...baseLine(t, "Total (base case)", baseTotals), stack: undefined });
      }
      const chart = new Chart($("#hcChart"), {
        type: "bar",
        data: { labels, datasets },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: legendOpts(t),
            tooltip: {
              ...baseTooltip(t, (v) => fmtNum(v, 1)),
              callbacks: {
                label: (ctx) => ` ${ctx.dataset.label}: ${fmtNum(ctx.parsed.y, 1)}`,
                footer: (items) => {
                  const stacked = items.filter((it) => it.dataset.stack === "hc");
                  return "Total: " + fmtNum(stacked.reduce((s, it) => s + it.parsed.y, 0), 1);
                },
              },
            },
          },
          scales: {
            y: { stacked: true, beginAtZero: true, grid: gridOpts(t), border: { color: t.baseline }, ticks: tickOpts(t, (v) => fmtNum(v)) },
            x: { stacked: true, grid: { display: false }, border: { color: t.baseline }, ticks: { color: t.muted, font: { size: 11 }, maxRotation: 45 } },
          },
        },
      });
      charts.push(chart);
      buildTable("hcChart", ["Period", ...V.headcount.functions, "Total"],
        labels.map((l, i) => {
          const cells = V.headcount.functions.map((f, fi) =>
            fmtNum([V.headcount.start[fi], ...V.headcount.monthly[f], V.headcount.fy27[fi]][i], 1));
          const tot = V.headcount.functions.reduce((s, f, fi) =>
            s + [V.headcount.start[fi], ...V.headcount.monthly[f], V.headcount.fy27[fi]][i], 0);
          return [l, ...cells, fmtNum(tot, 1)];
        }));
    }
  }

  function renderAll() {
    renderBanner();
    renderTiles();
    buildCharts();
  }

  // ---------- scenario sandbox ----------
  function pctLabel(v, step) {
    const dp = step < 0.005 ? 2 : 1;
    return (v * 100).toFixed(dp) + "%";
  }

  function buildSandbox() {
    const host = $("#sliderHost");
    SCENARIO_PARAMS.forEach((s) => {
      const base = s.base();
      const row = document.createElement("div");
      row.className = "slider-row";
      row.innerHTML =
        `<div class="slider-top"><label for="sl-${s.key}">${s.label}</label>` +
        `<span class="slider-val" id="sv-${s.key}">${pctLabel(base, s.step)}</span></div>` +
        `<input type="range" id="sl-${s.key}" min="${s.min}" max="${s.max}" step="${s.step}" value="${base}"` +
        ` aria-label="${s.label} (${s.unit})">` +
        `<div class="slider-foot"><span>${s.unit}</span><span>base ${pctLabel(base, s.step)}</span></div>`;
      host.appendChild(row);
      const input = row.querySelector("input");
      input.addEventListener("input", () => {
        params[s.key] = parseFloat(input.value);
        $("#sv-" + s.key).textContent = pctLabel(params[s.key], s.step);
        row.classList.toggle("changed", Math.abs(params[s.key] - base) > 1e-9);
        applyScenario();
      });
    });
    $("#resetScen").addEventListener("click", () => {
      params = baseParams();
      SCENARIO_PARAMS.forEach((s) => {
        const input = $("#sl-" + s.key);
        input.value = s.base();
        $("#sv-" + s.key).textContent = pctLabel(s.base(), s.step);
        input.closest(".slider-row").classList.remove("changed");
      });
      applyScenario();
    });

    // engine parity check — verify before claiming anything
    const parity = engineParity();
    const note = $("#parityNote");
    if (parity.pass) {
      note.textContent = "Validation: at base settings the in-browser engine reproduces the model's outputs " +
        "(max deviation " + (parity.maxRelDev * 100).toFixed(4) + "% across 14 checked figures). " +
        "Scenarios recompute the model's formula chain; the workbook itself is never modified.";
    } else {
      note.textContent = "Warning: engine does not currently reproduce the model's base case (max deviation " +
        (parity.maxRelDev * 100).toFixed(2) + "%). Scenario figures are approximate.";
    }
    console.log("Engine parity:", parity);
  }

  function applyScenario() {
    if (isBaseParams(params)) {
      SCEN = false;
      VIEW = M;
      $("#scenOutcome").hidden = true;
    } else {
      SCEN = true;
      VIEW = runScenario(params);
      const o = $("#scenOutcome");
      o.hidden = false;
      const breach = VIEW.cash.shortfallFY27 < 0;
      o.className = "scen-outcome " + (breach ? "bad" : "good");
      o.innerHTML =
        `<strong>Scenario FY27 ending cash: ${fmtK(VIEW.cash.eopFY27)}</strong>` +
        ` — ${breach ? "breaches" : "clears"} the $25,000K floor by ${fmtK(Math.abs(VIEW.cash.shortfallFY27))}` +
        ` <span class="dim">(base case: ${fmtK(M.cash.eopFY27)}, ${fmtK(M.cash.shortfallFY27)} vs. floor)</span>` +
        ` · runway to floor from Dec '26: ${fmtMo(VIEW.cash.runwayToFloorFwdDec26)} mo` +
        ` · FY27 revenue ${fmtK(VIEW.growth.revenueFY27)}`;
    }
    renderAll();
  }

  // ---------- interactions ----------
  $$("[data-table]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".card");
      const showing = card.classList.toggle("show-table");
      btn.textContent = showing ? "Chart" : "Table";
    });
  });
  $$("[data-revview]").forEach((btn) => {
    btn.addEventListener("click", () => {
      revView = btn.dataset.revview;
      $$("[data-revview]").forEach((b) => b.classList.toggle("active", b === btn));
      buildCharts();
    });
  });
  $$("[data-opview]").forEach((btn) => {
    btn.addEventListener("click", () => {
      opView = btn.dataset.opview;
      $$("[data-opview]").forEach((b) => b.classList.toggle("active", b === btn));
      buildCharts();
    });
  });

  const themeBtn = $("#themeToggle");
  function currentTheme() {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr) return attr;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function applyThemeLabel() {
    themeBtn.textContent = currentTheme() === "dark" ? "Light mode" : "Dark mode";
  }
  themeBtn.addEventListener("click", () => {
    document.documentElement.setAttribute("data-theme", currentTheme() === "dark" ? "light" : "dark");
    applyThemeLabel();
    buildCharts();
  });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (!document.documentElement.getAttribute("data-theme")) { applyThemeLabel(); buildCharts(); }
  });

  const mq = window.matchMedia("(max-width: 880px)");
  function applyWideGrids() {
    ["cashGrid", "hcGrid"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.style.gridTemplateColumns = mq.matches ? "1fr" : "2.2fr 1fr";
    });
  }
  mq.addEventListener("change", applyWideGrids);

  applyWideGrids();
  applyThemeLabel();
  buildSandbox();
  renderAll();
})();
