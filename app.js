/* Profound take-home dashboard — presentation layer only.
   All data comes from MODEL (data.js), generated from Model_Ankit Sarkar_v09.xlsx. */
(function () {
  "use strict";

  // ---------- helpers ----------
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const fmtK = (v, dp = 0) =>
    (v < 0 ? "−" : "") + "$" + Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: dp, minimumFractionDigits: dp }) + "K";
  const fmtNum = (v, dp = 0) => v.toLocaleString("en-US", { maximumFractionDigits: dp, minimumFractionDigits: dp });
  const fmtPct = (v, dp = 1) =>
    (v < 0 ? "−" : "") + Math.abs(v * 100).toFixed(dp) + "%";

  const M = MODEL;

  // ---------- stat tiles ----------
  $("#tileCashFY26").textContent = fmtK(M.cash.eopFY26);
  $("#tileSurplusFY26").textContent = "+" + fmtK(M.cash.surplusFY26);
  $("#tileCashFY27").textContent = fmtK(M.cash.eopFY27);
  $("#tileShortfallFY27").textContent = fmtK(M.cash.shortfallFY27);
  $("#tileRunwayFloor").textContent = M.cash.runwayToFloorFwdDec26.toFixed(1);
  $("#tileRunwayZero").textContent = M.cash.runwayTotalFwdDec26.toFixed(1);

  $("#tileRevFY26").textContent = fmtK(M.growth.revenueFY26);
  $("#tileRevFY27").textContent = fmtK(M.growth.revenueFY27);
  $("#tileRevGrowthFY27").textContent = "+" + fmtPct(M.growth.revGrowthFY27);
  $("#tileArrGrowthFY27").textContent = "+" + fmtPct(M.growth.arrGrowthFY27);
  $("#tileArrFY27").textContent = fmtK(M.growth.arrFY27);
  $("#tileArrGrowthFY26").textContent = "+" + fmtPct(M.growth.arrGrowthFY26);

  $("#tileGM").textContent = fmtPct(M.profitability.grossMarginFY26);
  $("#tileOMFY26").textContent = fmtPct(M.profitability.opMarginFY26);
  $("#tileOMFY27").textContent = fmtPct(M.profitability.opMarginFY27);
  $("#tileOMDelta").textContent =
    ((M.profitability.opMarginFY27 - M.profitability.opMarginFY26) * 100).toFixed(1);
  $("#tileOpIncFY26").textContent = fmtK(M.profitability.opIncomeFY26);
  $("#tileOpIncFY27").textContent = fmtK(M.profitability.opIncomeFY27);

  $("#tileNDR").textContent = fmtPct(M.saas.ndrAnnualizedMonthlyBasis);
  $("#tileGDR").textContent = fmtPct(M.saas.gdrAnnualizedMonthlyBasis);
  $("#tileBurnFY26").textContent = M.saas.burnMultipleFY26.toFixed(2) + "x";
  $("#tileBurnFY27").textContent = M.saas.burnMultipleFY27.toFixed(2) + "x";
  $("#tileMagicDec26").textContent = M.saas.magicNumberDec26.toFixed(2);
  $("#tileMagicFY27").textContent = M.saas.magicNumberFY27.toFixed(2);
  $("#tileR40FY26").textContent = fmtPct(M.saas.ruleOf40FY26);
  $("#tileR40FY27").textContent = fmtPct(M.saas.ruleOf40FY27);
  $("#tileRPEFY26").textContent = fmtK(M.saas.revPerEmployeeFY26);
  $("#tileRPEFY27").textContent = fmtK(M.saas.revPerEmployeeFY27);

  $("#tileHCFY27").textContent = fmtNum(M.headcount.totalFY27);
  $("#tileHCDec26").textContent = fmtNum(M.headcount.totalDec26);
  $("#tileHCMix").innerHTML = M.headcount.functions
    .map((f, i) => `${f}: <strong>${fmtNum(M.headcount.fy27[i])}</strong>`)
    .join(" &middot; ");

  // ---------- chart plumbing ----------
  let charts = [];
  const destroyAll = () => { charts.forEach((c) => c.destroy()); charts = []; };

  const baseTooltip = (theme, valueFmt) => ({
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderWidth: 1,
    titleColor: theme.ink,
    bodyColor: theme.ink2,
    padding: 10,
    cornerRadius: 8,
    displayColors: true,
    boxWidth: 8,
    boxHeight: 8,
    usePointStyle: true,
    callbacks: {
      label: (ctx) => ` ${ctx.dataset.label}: ${valueFmt(ctx.parsed.y)}`,
    },
  });

  const gridOpts = (theme) => ({
    color: theme.grid,
    drawTicks: false,
  });
  const tickOpts = (theme, fmt) => ({
    color: theme.muted,
    font: { size: 11 },
    padding: 6,
    callback: fmt,
  });

  // Crosshair plugin for line charts
  const crosshair = {
    id: "crosshair",
    afterDraw(chart) {
      const active = chart.tooltip && chart.tooltip.getActiveElements();
      if (!active || !active.length) return;
      const x = active[0].element.x;
      const { top, bottom } = chart.chartArea;
      const ctx = chart.ctx;
      ctx.save();
      ctx.strokeStyle = chart.$theme.baseline;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
      ctx.restore();
    },
  };

  // Floor line + breach shading + annotation for the cash chart
  const floorPlugin = {
    id: "floorPlugin",
    beforeDatasetsDraw(chart) {
      if (!chart.$floor) return;
      const { left, right, bottom } = chart.chartArea;
      const y = chart.scales.y.getPixelForValue(chart.$floor);
      const ctx = chart.ctx;
      ctx.save();
      // breach zone wash below the floor
      ctx.fillStyle = chart.$theme.criticalWash;
      ctx.fillRect(left, y, right - left, bottom - y);
      // floor line
      ctx.strokeStyle = chart.$theme.critical;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      // floor label
      ctx.fillStyle = chart.$theme.critical;
      ctx.font = "600 11px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText("Minimum cash floor · $25,000K", left + 6, y - 4);
      ctx.restore();
    },
    afterDatasetsDraw(chart) {
      if (!chart.$breachLabel) return;
      const meta = chart.getDatasetMeta(0);
      const pt = meta.data[meta.data.length - 1];
      if (!pt) return;
      const ctx = chart.ctx;
      ctx.save();
      ctx.fillStyle = chart.$theme.critical;
      ctx.font = "650 12px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(fmtK(M.cash.eopFY27), pt.x - 10, pt.y - 8);
      ctx.font = "600 11px system-ui, -apple-system, 'Segoe UI', sans-serif";
      ctx.fillText("−$4,318K vs. floor", pt.x - 10, pt.y + 6);
      ctx.restore();
    },
  };

  Chart.register(crosshair, floorPlugin);

  // ---------- table twins ----------
  function buildTable(id, head, rows) {
    const host = document.getElementById("tbl-" + id);
    if (!host) return;
    const thead = "<tr>" + head.map((h) => `<th scope="col">${h}</th>`).join("") + "</tr>";
    const body = rows
      .map((r) => "<tr>" + r.map((c, i) => (i === 0 ? `<th scope="row" style="font-weight:500">${c}</th>` : `<td>${c}</td>`)).join("") + "</tr>")
      .join("");
    host.innerHTML = `<table class="data"><thead>${thead}</thead><tbody>${body}</tbody></table>`;
  }

  // ---------- chart builders (rebuilt on theme change) ----------
  let revView = "monthly";
  let opView = "monthly";

  function themeVals() {
    return {
      surface: css("--surface"),
      ink: css("--ink"),
      ink2: css("--ink-2"),
      muted: css("--muted"),
      grid: css("--grid"),
      baseline: css("--baseline"),
      border: css("--border"),
      s1: css("--s1"),
      s2: css("--s2"),
      s3: css("--s3"),
      s4: css("--s4"),
      critical: css("--critical"),
      criticalWash: css("--critical-wash"),
    };
  }

  function hexWash(hex, alpha) {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function buildCharts() {
    destroyAll();
    const t = themeVals();
    Chart.defaults.font.family = "system-ui, -apple-system, 'Segoe UI', sans-serif";

    // ----- Cash chart -----
    {
      const labels = ["Dec '25", ...M.meta.months, "Dec '27"];
      const data = [M.cash.eopStart, ...M.cash.eopMonthly, M.cash.eopFY27];
      const n = data.length;
      const chart = new Chart($("#cashChart"), {
        type: "line",
        data: {
          labels,
          datasets: [{
            label: "Cash, end of period",
            data,
            borderColor: t.s1,
            borderWidth: 2,
            pointRadius: (ctx) => (ctx.dataIndex === n - 1 ? 6 : 3.5),
            pointHoverRadius: 7,
            pointBackgroundColor: (ctx) => (ctx.dataIndex === n - 1 ? t.critical : t.s1),
            pointBorderColor: t.surface,
            pointBorderWidth: 2,
            backgroundColor: hexWash(t.s1, 0.1),
            fill: "origin",
            tension: 0,
            segment: {
              borderDash: (ctx) => (ctx.p1DataIndex === n - 1 ? [5, 4] : undefined),
            },
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          layout: { padding: { top: 8 } },
          plugins: {
            legend: { display: false },
            tooltip: baseTooltip(t, (v) => fmtK(v)),
          },
          scales: {
            y: {
              min: 0,
              grid: gridOpts(t),
              border: { color: t.baseline },
              ticks: tickOpts(t, (v) => fmtNum(v)),
            },
            x: {
              grid: { display: false },
              border: { color: t.baseline },
              ticks: { color: t.muted, font: { size: 11 }, maxRotation: 45, minRotation: 0 },
            },
          },
        },
      });
      chart.$theme = t;
      chart.$floor = M.cash.floor;
      chart.$breachLabel = true;
      charts.push(chart);
      buildTable("cashChart", ["Period", "Cash EOP ($000s)", "vs. floor ($000s)"],
        labels.map((l, i) => [l, fmtNum(data[i]), fmtNum(data[i] - M.cash.floor)]));
    }

    // ----- Revenue chart -----
    {
      const monthly = revView === "monthly";
      $("#revSub").textContent = monthly ? "Monthly, 2026. $000s." : "FY26 vs. FY27. $000s.";
      const labels = monthly ? M.meta.months : ["FY26", "FY27"];
      const data = monthly ? M.growth.revenueMonthly : [M.growth.revenueFY26, M.growth.revenueFY27];
      const chart = new Chart($("#revChart"), {
        type: "bar",
        data: {
          labels,
          datasets: [{
            label: "Revenue",
            data,
            backgroundColor: t.s1,
            borderRadius: { topLeft: 4, topRight: 4 },
            borderSkipped: "bottom",
            maxBarThickness: monthly ? 24 : 56,
            categoryPercentage: 0.7,
            barPercentage: 0.9,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: baseTooltip(t, (v) => fmtK(v)),
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: gridOpts(t),
              border: { color: t.baseline },
              ticks: tickOpts(t, (v) => fmtNum(v)),
            },
            x: { grid: { display: false }, border: { color: t.baseline }, ticks: { color: t.muted, font: { size: 11 } } },
          },
        },
      });
      charts.push(chart);
      buildTable("revChart", ["Period", "Revenue ($000s)"],
        [...M.meta.months.map((m, i) => [m, fmtNum(M.growth.revenueMonthly[i])]),
         ["FY26", fmtNum(M.growth.revenueFY26)], ["FY27", fmtNum(M.growth.revenueFY27)]]);
    }

    // ----- ARR chart -----
    {
      const labels = ["Dec '25", ...M.meta.months, "Dec '27"];
      const data = [M.growth.arrStart, ...M.growth.arrMonthly, M.growth.arrFY27];
      const n = data.length;
      const chart = new Chart($("#arrChart"), {
        type: "line",
        data: {
          labels,
          datasets: [{
            label: "Ending ARR",
            data,
            borderColor: t.s3,
            borderWidth: 2,
            pointRadius: 3.5,
            pointHoverRadius: 7,
            pointBackgroundColor: t.s3,
            pointBorderColor: t.surface,
            pointBorderWidth: 2,
            backgroundColor: hexWash(t.s3, 0.1),
            fill: "origin",
            tension: 0,
            segment: { borderDash: (ctx) => (ctx.p1DataIndex === n - 1 ? [5, 4] : undefined) },
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: baseTooltip(t, (v) => fmtK(v)),
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: gridOpts(t),
              border: { color: t.baseline },
              ticks: tickOpts(t, (v) => fmtNum(v)),
            },
            x: { grid: { display: false }, border: { color: t.baseline }, ticks: { color: t.muted, font: { size: 11 }, maxRotation: 45 } },
          },
        },
      });
      chart.$theme = t;
      charts.push(chart);
      buildTable("arrChart", ["Period", "Ending ARR ($000s)"],
        labels.map((l, i) => [l, fmtNum(data[i])]));
    }

    // ----- Margin chart -----
    {
      const chart = new Chart($("#marginChart"), {
        type: "line",
        data: {
          labels: M.meta.months,
          datasets: [
            {
              label: "Gross margin",
              data: M.profitability.grossMarginMonthly.map((v) => v * 100),
              borderColor: t.s1,
              borderWidth: 2,
              pointRadius: 3,
              pointHoverRadius: 6,
              pointBackgroundColor: t.s1,
              pointBorderColor: t.surface,
              pointBorderWidth: 2,
              tension: 0,
            },
            {
              label: "Operating margin",
              data: M.profitability.opMarginMonthly.map((v) => v * 100),
              borderColor: t.s2,
              borderWidth: 2,
              pointRadius: 3,
              pointHoverRadius: 6,
              pointBackgroundColor: t.s2,
              pointBorderColor: t.surface,
              pointBorderWidth: 2,
              tension: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: {
              position: "top",
              align: "end",
              labels: { color: t.ink2, usePointStyle: true, pointStyle: "circle", boxWidth: 7, boxHeight: 7, font: { size: 12 } },
            },
            tooltip: baseTooltip(t, (v) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(1) + "%"),
          },
          scales: {
            y: {
              grid: {
                color: (ctx) => (ctx.tick.value === 0 ? t.baseline : t.grid),
                drawTicks: false,
              },
              border: { color: t.baseline },
              ticks: tickOpts(t, (v) => v + "%"),
            },
            x: { grid: { display: false }, border: { color: t.baseline }, ticks: { color: t.muted, font: { size: 11 } } },
          },
        },
      });
      chart.$theme = t;
      charts.push(chart);
      buildTable("marginChart", ["Month", "Gross margin", "Operating margin"],
        M.meta.months.map((m, i) => [m, fmtPct(M.profitability.grossMarginMonthly[i]), fmtPct(M.profitability.opMarginMonthly[i])]));
    }

    // ----- Operating income chart -----
    {
      const monthly = opView === "monthly";
      $("#opIncSub").textContent = monthly ? "Monthly, 2026. $000s." : "FY26 vs. FY27. $000s.";
      const labels = monthly ? M.meta.months : ["FY26", "FY27"];
      const data = monthly ? M.profitability.opIncomeMonthly : [M.profitability.opIncomeFY26, M.profitability.opIncomeFY27];
      const chart = new Chart($("#opIncChart"), {
        type: "bar",
        data: {
          labels,
          datasets: [{
            label: "Operating income (loss)",
            data,
            backgroundColor: t.s2,
            borderRadius: { bottomLeft: 4, bottomRight: 4 },
            borderSkipped: "top",
            maxBarThickness: monthly ? 24 : 56,
            categoryPercentage: 0.7,
            barPercentage: 0.9,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: baseTooltip(t, (v) => fmtK(v)),
          },
          scales: {
            y: {
              grid: {
                color: (ctx) => (ctx.tick.value === 0 ? t.baseline : t.grid),
                drawTicks: false,
              },
              border: { color: t.baseline },
              ticks: tickOpts(t, (v) => fmtNum(v)),
            },
            x: { grid: { display: false }, border: { color: t.baseline }, ticks: { color: t.muted, font: { size: 11 } }, position: "top" },
          },
        },
      });
      charts.push(chart);
      buildTable("opIncChart", ["Period", "Operating income ($000s)"],
        [...M.meta.months.map((m, i) => [m, fmtNum(M.profitability.opIncomeMonthly[i])]),
         ["FY26", fmtNum(M.profitability.opIncomeFY26)], ["FY27", fmtNum(M.profitability.opIncomeFY27)]]);
    }

    // ----- Headcount chart -----
    {
      const labels = ["Dec '25", ...M.meta.months, "Dec '27"];
      const seriesColors = [t.s1, t.s2, t.s3, t.s4];
      const datasets = M.headcount.functions.map((f, i) => ({
        label: f,
        data: [M.headcount.start[i], ...M.headcount.monthly[f], M.headcount.fy27[i]],
        backgroundColor: seriesColors[i],
        borderColor: t.surface,
        borderWidth: 1,
        maxBarThickness: 24,
        categoryPercentage: 0.72,
        barPercentage: 1,
      }));
      const chart = new Chart($("#hcChart"), {
        type: "bar",
        data: { labels, datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: {
              position: "top",
              align: "end",
              labels: { color: t.ink2, usePointStyle: true, pointStyle: "circle", boxWidth: 7, boxHeight: 7, font: { size: 12 } },
            },
            tooltip: {
              ...baseTooltip(t, (v) => fmtNum(v, 1)),
              callbacks: {
                label: (ctx) => ` ${ctx.dataset.label}: ${fmtNum(ctx.parsed.y, 1)}`,
                footer: (items) => "Total: " + fmtNum(items.reduce((s, it) => s + it.parsed.y, 0), 1),
              },
            },
          },
          scales: {
            y: {
              stacked: true,
              beginAtZero: true,
              grid: gridOpts(t),
              border: { color: t.baseline },
              ticks: tickOpts(t, (v) => fmtNum(v)),
            },
            x: {
              stacked: true,
              grid: { display: false },
              border: { color: t.baseline },
              ticks: { color: t.muted, font: { size: 11 }, maxRotation: 45 },
            },
          },
        },
      });
      charts.push(chart);
      buildTable("hcChart", ["Period", ...M.headcount.functions, "Total"],
        labels.map((l, i) => {
          const row = M.headcount.functions.map((f, fi) =>
            fmtNum([M.headcount.start[fi], ...M.headcount.monthly[f], M.headcount.fy27[fi]][i], 1));
          const tot = M.headcount.functions.reduce((s, f, fi) =>
            s + [M.headcount.start[fi], ...M.headcount.monthly[f], M.headcount.fy27[fi]][i], 0);
          return [l, ...row, fmtNum(tot, 1)];
        }));
    }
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
    const next = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    applyThemeLabel();
    buildCharts();
  });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (!document.documentElement.getAttribute("data-theme")) {
      applyThemeLabel();
      buildCharts();
    }
  });

  // responsive stacking for the wide grids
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
  buildCharts();
})();
