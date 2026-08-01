# Profound — Operating Model Dashboard

Interactive dashboard for the Profound Strategic Finance take-home assignment.
Presents the key findings of a two-year operating model (FY2026–FY2027) built from
four given facts: $55M ARR, $110M cash, 250 employees, and a $25M minimum cash
requirement as of January 2026.

**Headline finding:** the base case ends FY2027 at $13,455K of cash — $11,545K
below the $25,000K minimum floor — implying a fundraise is needed before end of FY27
despite a comfortable surplus throughout 2026.

## Structure

- `index.html` / `styles.css` / `app.js` — static site, no build step (Chart.js via CDN)
- `data.js` — generated programmatically from the completed Excel model
  (`Model_Ankit Sarkar_vF.xlsx`); every base-case figure is read directly from
  named cells, nothing is recomputed
- `engine.js` — scenario engine for the what-if sandbox: a faithful in-browser
  re-implementation of the model's formula chain, validated at load to reproduce
  the model's base case; used only for slider scenarios, never to alter the base

All monetary figures are in $000s, matching the model.

Prepared by Ankit Sarkar. Dashboard presentation layer built with AI assistance;
the model, numbers, and judgments are the candidate's own.
