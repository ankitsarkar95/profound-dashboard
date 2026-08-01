# Profound — Operating Model Dashboard

Interactive dashboard for the Profound Strategic Finance take-home assignment.
Presents the key findings of a two-year operating model (FY2026–FY2027) built from
four given facts: $55M ARR, $110M cash, 250 employees, and a $25M minimum cash
requirement as of January 2026.

**Headline finding:** the base case ends FY2027 at $20,682K of cash — $4,318K
below the $25,000K minimum floor — implying a fundraise is needed before end of FY27
despite a comfortable surplus throughout 2026.

## Structure

- `index.html` / `styles.css` / `app.js` — static site, no build step (Chart.js via CDN)
- `data.js` — generated programmatically from the completed Excel model
  (`Model_Ankit Sarkar_v09.xlsx`); every figure is read directly from named cells,
  nothing is recomputed

All monetary figures are in $000s, matching the model.

Prepared by Ankit Sarkar. Dashboard presentation layer built with AI assistance;
the model, numbers, and judgments are the candidate's own.
