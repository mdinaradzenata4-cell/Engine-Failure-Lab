# Engine Failure Lab

**Live site:** https://engine-failure-lab.vercel.app

A bilingual (English / Georgian) web app about **planning a technical inspection before a jet engine fails**.
A simple baseline model estimates an engine's **remaining life** (remaining useful life, RUL) in operating cycles, and an
AI agent plans the inspection and answers follow-up questions using the model's results.

> **Simulated data, baseline model.** All engines are simulated by NASA's C-MAPSS software.
> The model is a simple linear baseline and the inspection rules are assumptions.
> **This is not a certified maintenance tool.**

- **Problem:** plan a technical inspection before an engine fails.
- **Demo:** pick a test engine; the model estimates its remaining life and the agent plans the inspection.
- **What is measured:** the model's error on 100 test engines it never saw during training.

Built with React + TypeScript (Vite) and one Vercel serverless function (`/api/chat`) that calls the Google Gemini API.
No Python, no database, no ML library.

---

## What's on the page

| Section | What it shows |
|---|---|
| Header | Name, logo, a **light / dark** theme switch (device setting by default) and a **KA / EN** language toggle (default English); both choices are remembered in `localStorage` |
| Intro | The problem, what is measured, the data source and the "simulated data / baseline model" notice |
| Engine results | One app panel: engine picker (test engines 1–100, with validation), estimated remaining life, true remaining life, error, urgency, suggested inspection cycle, and a check against the true failure cycle |
| Sensor trend | Hand-made SVG line chart of any of the 14 informative sensors for the selected engine (inside the same panel) |
| Agent chat | Questions to the AI agent, which answers only from tool output, in the selected language |
| Model accuracy | MAE, RMSE, late-inspection share, urgency split, estimate-vs-true scatter chart, table of all engines, validation details |
| About the data & model | Data, sensors, model, evaluation, inspection rules (labelled as assumptions), limitations |
| Footer | Data source with NASA's official data set citation, paper citation, download date, "not affiliated with NASA" note |
| 404 page | Shown for unknown addresses, in both languages and themes, with a link back to the home page |

---

## Data

**Source:** NASA Prognostics Center of Excellence (PCoE) Data Set Repository, entry **6. Turbofan Engine Degradation Simulation**
- Repository page: https://www.nasa.gov/intelligent-systems-division/discovery-and-systems-health/pcoe/pcoe-data-set-repository/
- Direct download (from that page): https://phm-datasets.s3.amazonaws.com/NASA/6.+Turbofan+Engine+Degradation+Simulation+Data+Set.zip
- **Data set citation (as given on the repository page):** A. Saxena and K. Goebel (2008). "Turbofan Engine Degradation Simulation Data Set", NASA Prognostics Data Repository, NASA Ames Research Center, Moffett Field, CA.
- **License:** none specified. NASA's catalog entry for this data set ("CMAPSS Jet Engine Simulated Data",
  https://data.nasa.gov/dataset/cmapss-jet-engine-simulated-data) lists *"License not specified"* and access level *public*.
  This project uses the files unchanged, for a non-commercial course project, and cites them as NASA asks.
- **Downloaded on:** 28 November 2026.

**Paper:** A. Saxena, K. Goebel, D. Simon and N. Eklund, "Damage Propagation Modeling for Aircraft Engine Run-to-Failure Simulation",
Proceedings of the 1st International Conference on Prognostics and Health Management (PHM08), Denver, CO, October 2008.
This is the reference given in the dataset's `readme.txt`. The paper is cited, not included in this repository.

**Use of NASA data:** the four FD001 files and NASA's `readme.txt` are included unchanged in `data/raw/` so the
preprocessing can be repeated. This project uses publicly available NASA data and is **not affiliated with or
endorsed by NASA**.

**Only subset FD001 is used** (one operating condition at sea level, one fault mode: high-pressure compressor degradation).
FD002–FD004 are deliberately not used. The files are in `data/raw/`:

| File | Rows | Content |
|---|---|---|
| `train_FD001.txt` | 20,631 | 100 engines, each running until failure (128–362 cycles) |
| `test_FD001.txt` | 13,096 | 100 engines, each stopped some time before failure (31–303 cycles observed) |
| `RUL_FD001.txt` | 100 | True remaining life of each test engine at its last cycle (7–145 cycles) |
| `readme.txt` | – | NASA's description of the four subsets |

Each row is one operating cycle: engine number, cycle, 3 operational settings and 21 sensor readings (26 columns).

- **Informative sensors (14):** s2, s3, s4, s7, s8, s9, s11, s12, s13, s14, s15, s17, s20, s21.
- **Left out:** s1, s5, s10, s16, s18, s19 (constant), s6 (only two distinct values), and the operational settings
  (setting 3 is constant and settings 1–2 are small noise in FD001).
- **Sensor names** (e.g. s11 = Ps30, static pressure at HPC outlet) follow the order of Table 2 in the paper above.
  The data files themselves do not name the sensors, so this mapping is an **assumption**.

**What the data can answer:** how sensor readings drift as an engine degrades, an estimate of the cycles left for each
test engine at its last observed cycle, and how wrong a model is (the true values are published).

**What it cannot answer:** anything about real aircraft, airlines or fleets; calendar time or flight hours (only cycles);
costs or real maintenance procedures; other fault types or operating conditions. "Failure" means the simulated health
index reached zero, not a physical event.

---

## The model (simple baseline)

- **Linear regression** on the 14 standardized sensor values, fitted with the normal equations in plain TypeScript
  (`scripts/preprocess.ts`, prediction code in `shared/model.ts`).
- **Training target:** RUL = last cycle − current cycle, **capped at 125 cycles**. Early in an engine's life the sensors
  barely change, so a model cannot tell 300 remaining cycles from 200; the cap (common in the literature for this
  dataset) makes the target learnable. Consequence: engines with more than 125 cycles left are underestimated.
- **Estimate for an engine:** the average of the per-cycle predictions over its **last 5 cycles**, clipped to 0–125.
- The cap and the 5-cycle average were **fixed in advance**, not chosen by looking at test error.

### Evaluation

The final model is fitted on all 100 training engines and run **once** on the 100 test engines,
compared with NASA's `RUL_FD001.txt`:

| Test set (100 engines) | Value |
|---|---|
| **MAE** (mean absolute error) | **18.45 cycles** |
| **RMSE** (root mean squared error) | **22.66 cycles** |

**Extra information, validation split only:** fitted on 80 training engines and scored on the 20 held-out training
engines (engine number divisible by 5), each cut at true RUL 10/25/50/75/100/125/150 (132 cases). These numbers did
not choose the model settings.

| Variant (validation) | MAE | RMSE |
|---|---|---|
| Cap 125, average of last 5 cycles (**used**) | 21.47 | 26.51 |
| Cap 125, last cycle only | 20.98 | 26.15 |
| No cap, average of last 5 cycles | 28.53 | 35.91 |
| No cap, last cycle only | 27.41 | 35.32 |

**Limitations:** linear baseline (cannot capture non-linear wear), underestimates engines with more than 125 cycles left,
one operating condition and one fault type only, simulated data.

---

## Inspection planning (deterministic, assumptions)

Code: `shared/planner.ts`. The page and the agent use the same function.

1. **Safety margin** = validation RMSE × multiplier = 26.51 × 2 = **53 cycles**.
2. **Safe remaining life** = estimate − margin, rounded down, never below 0.
3. **Urgency:** urgent if safe remaining life ≤ **15** cycles, soon if ≤ **50**, otherwise routine.
4. **Suggested inspection cycle** = last observed cycle + safe remaining life.

**The thresholds 15 and 50 are simple assumptions for this demo, not aviation or maintenance standards.**
How extra inspections are weighed against missed failures is also an assumption; it was not measured.

**How the margin was chosen.** The margin was revisited after a first test result: a first version used the test RMSE
as the margin, and that first test run put the suggested inspection after the true failure for 23 of 100 test engines.
The rule was then fixed **before** running anything again. Take the smallest multiplier of 1, 1.5, 2, 2.5 and 3 for
which the suggested inspection comes strictly before the true failure in at least 95% of **validation** cases. The final
value was **selected on validation data only**:

| Multiplier | Margin (cycles) | Inspection before failure (validation) |
|---|---|---|
| ×1 | 26.5 | 81.8% |
| ×1.5 | 39.8 | 90.9% |
| **×2 (chosen)** | **53.0** | **98.5%** |
| ×2.5 | 66.3 | 100% |
| ×3 | 79.5 | 100% |

The test set was then evaluated once with that margin:

| Test set (100 engines) | Value |
|---|---|
| Suggested inspection at or after the true failure | **2 of 100** (engines 37 and 41) |
| Urgency split | urgent 30 · soon 43 · routine 27 |

The price of the larger margin is that many more engines are flagged as urgent or soon.

---

## The AI agent (`/api/chat`)

- **Model:** Google Gemini `gemini-3.5-flash-lite` (stable, free tier in Google AI Studio at the time of writing),
  called with plain `fetch` (no SDK). It can be changed with the `GEMINI_MODEL` environment variable.
- **Tools** (`api/_lib/tools.ts`, computed from the processed NASA data with the same code as the page):

  | Tool | Returns |
  |---|---|
  | `get_engine_summary` | cycles observed, true RUL and failure cycle, available sensors |
  | `get_sensor_trend` | first/last readings, early vs late averages, linear trend, smoothed series, model weight |
  | `estimate_rul` | runs the model on the engine's sensor data; estimate, true value and error |
  | `plan_inspection` | urgency, safe RUL, suggested inspection cycle, check against the true failure |
  | `get_model_error` | test MAE/RMSE, late inspections, urgency split, how the margin was chosen |

- **Rules given to the model:** take every number from tool output, say when the tools cannot answer, label the
  thresholds as assumptions, always report whether the inspection comes before the true failure, keep answers short,
  and reply in the language selected on the page (English or Georgian, with a small glossary so the Georgian terms
  match the page).
- **Swapping the AI provider:** all Gemini-specific code is in **one file**, `api/_lib/provider.ts`. Replace it with a
  file that exports the same `runAgent()`, `ProviderError` and `ChatMessage`; nothing else needs to change.
- **Errors** are shown as friendly messages in the selected language:

  | Situation | Server reply | Message on the page |
  |---|---|---|
  | No API key on the server | 500 `missing_key` | The AI agent is not set up on the server yet… |
  | Invalid or rejected key | 502 `auth` | The server's AI key was rejected… |
  | Free-tier limit reached (Gemini 429) | 429 `rate_limit` | The free AI quota is busy right now. Please try again in a moment. |
  | Gemini down or timing out (retried once) | 503 `unavailable` | The AI service is not responding right now… |
  | Invalid request (engine not 1–100, message too long…) | 400 `invalid_request` | That message could not be sent… |
  | Server unreachable | – | Could not reach the server… |

- **Privacy:** messages are sent to Google's Gemini API. On the free tier, Google may use the content to improve its
  products, so the page asks users not to enter personal information.
- **Known limitation:** `/api/chat` is a public endpoint without its own rate limiting, so heavy use by others
  consumes the free quota of the project's key.

---

## Project structure

```
data/raw/                 NASA FD001 files (unchanged)
scripts/preprocess.ts     one-off: raw data -> fit model -> evaluate -> JSON
shared/                   code used by the page, the API and the script
  model.ts                prediction (standardize, linear weights, 5-cycle average)
  planner.ts              inspection rules and thresholds
  sensors.ts              sensor symbols, units, descriptions (Table 2 order)
  data/model.json         coefficients, metrics, per-engine results (~8 KB)
  data/test-engines.json  14 sensors per cycle for the 100 test engines (~1.3 MB, loaded lazily)
api/chat.ts               POST /api/chat: validation, system prompt, error codes
api/_lib/provider.ts      the only Gemini-specific file
api/_lib/tools.ts         the five tools
api/_lib/data.ts          reads shared/data on the server
src/                      React app
  i18n/en.ts, i18n/ka.ts  the two dictionaries (identical keys, checked by TypeScript)
  components/, charts/    page sections and hand-made SVG charts
404.html, src/notfound.tsx  the page Vercel shows for unknown addresses
public/                   favicon and the link-preview image (a real screenshot of the site)
vite.config.ts            builds both pages; also serves /api/chat during `npm run dev`
vercel.json               includes shared/data/** in the serverless function
```

---

## Run locally

Requirements: **Node.js 22.18 or newer** (developed with Node 24.14). Node runs the TypeScript preprocessing script directly.

```bash
npm install
cp .env.example .env.local      # on Windows: copy .env.example .env.local
# open .env.local and set GEMINI_API_KEY=<your key>
npm run dev                     # http://localhost:5173
```

- Get a free key in Google AI Studio: https://aistudio.google.com/ ("Get API key").
- The key is read **only on the server** (it has no `VITE_` prefix, so it is never sent to the browser).
  `.env.local` is ignored by git (`.gitignore` covers `.env*` except `.env.example`).
- **Restart `npm run dev` after changing `.env.local`**: the key is read when the dev server starts.
- Without a key, everything except the chat works, and the chat says the agent is not set up.
- `npm run dev` also serves `/api/chat` through a small Vite plugin, so no Vercel CLI is needed locally.

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | type-check (`tsc`) and build the site into `dist/` |
| `npm run preview` | serve the built site (static only, **no** `/api/chat`) |
| `npm run typecheck` | type-check only |
| `npm run preprocess` | regenerate `shared/data/*.json` from `data/raw` |

## Preprocessing

```bash
npm run preprocess
```

`scripts/preprocess.ts` reads `data/raw/*_FD001.txt`, checks the files (26 columns, consecutive cycles, 100 engines),
drops non-informative sensors, compares the variants and chooses the safety-margin multiplier on the validation split,
fits the final model on all training engines, evaluates the test set once, prints the results and writes
`shared/data/model.json` and `shared/data/test-engines.json`. The output is deterministic, and the generated JSON is
committed, so the app works without running this step.

---

## Deploy to Vercel

1. Push the repository to GitHub.
2. On https://vercel.com: **Add New… → Project → Import** the GitHub repository.
   Vercel detects **Vite**: build command `npm run build`, output directory `dist`. Keep the defaults.
3. Under **Environment Variables**, add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) for **Production** and **Preview**.
4. **Deploy.** `api/chat.ts` becomes the serverless function `/api/chat`; `vercel.json` makes sure the data files in
   `shared/data/` are included with it.
5. Pushes to `main` update production; pushes to other branches get their own preview URL.
6. After changing an environment variable, redeploy so the function picks it up.

Notes:
- TypeScript is pinned to **5.x** on purpose: Vercel compiles `api/*.ts` with the project's TypeScript, and TypeScript 7
  has no JavaScript API.
- The Vercel **Hobby** plan is for personal, non-commercial projects.

---

## How to test it

Fill in this checklist on the deployed site (and locally). The "Expected" column uses real values from this dataset.

| # | Test | How | Expected | ✓ |
|---|---|---|---|---|
| 1 | Normal engine | Pick engine **1**, then engine **37** | Engine 1: estimate 120.5, true 112, **routine**, by cycle 98, green "before the true failure" box. Engine 37: estimate 76, true 21, **soon**, by cycle 143, red "too late" box (true failure at cycle 142) | ☐ |
| 2 | Invalid engine number | Type `0`, `101`, `abc`, `2.5`, or leave empty, then **Show** | "Enter a whole number from 1 to 100." Results do not change | ☐ |
| 3 | Invalid engine in the chat | Ask "What is the estimated remaining life of engine 150?" | The agent says valid engines are 1 to 100 and gives no number | ☐ |
| 4 | Agent, normal question | Engine 37: "When should this engine be inspected, and why?" | Soon, by cycle 143, says the plan is too late (failure at 142), thresholds labelled as assumptions; "Tools used: inspection plan" | ☐ |
| 5 | API failure: missing key | Remove `GEMINI_API_KEY` (locally: restart dev server; Vercel: redeploy), then ask a question | "The AI agent is not set up on the server yet…" The rest of the page works | ☐ |
| 6 | API failure: bad key | Set `GEMINI_API_KEY` to a wrong value, restart/redeploy, ask | "The server's AI key was rejected…" | ☐ |
| 7 | API failure: rate limit | Send many questions quickly until the free-tier limit is hit (limits are per Google project; see AI Studio) | "The free AI quota is busy right now. Please try again in a moment." with **Try again** | ☐ |
| 8 | Server unreachable | Browser DevTools → Network → block request URL `*/api/chat*`, then ask | "Could not reach the server…" with **Try again** | ☐ |
| 9 | Both languages | Click **KA** and **EN** | Whole page switches instantly (no English left in KA); choice kept after reload; chat replies in the selected language | ☐ |
| 10 | Georgian rendering | Read every section in KA | All Georgian text renders in Noto Sans Georgian, no boxes or missing letters | ☐ |
| 11 | Incognito | Open the link in a private window | Page loads in English, everything works, language toggle works | ☐ |
| 12 | Phone | Open the link on a phone (and DevTools device mode, 375 px wide) | No sideways scrolling; charts, tables and chat usable; tap targets large enough | ☐ |
| 13 | Keyboard | Use Tab / Enter / arrow keys only | All controls reachable with visible focus; charts read values with ← →; scatter: Enter opens an engine | ☐ |
| 14 | Sensor data failure | DevTools → block `*test-engines*`, reload | Chart area shows "Could not load the sensor data." with **Try again**; results still shown | ☐ |

---

## Design notes

- **Charts:** hand-made SVG, no charting library. Only a line chart and a scatter chart are needed. This keeps the
  bundle small, lets every chart have keyboard access, a hover tooltip and a table view, and renders Georgian labels
  with the page font.
- **Languages:** all static text comes from `src/i18n/en.ts` and `src/i18n/ka.ts`. The Georgian file is typed with the
  English keys, so a missing or extra key fails the build. No translation library. Numbers and dates are formatted from
  the dictionaries, because browsers do not reliably ship Georgian locale data.
- **Fonts:** Noto Serif / Noto Serif Georgian for headings and Noto Sans / Noto Sans Georgian for text, from Google
  Fonts (visitors' browsers load them from Google). All four cover Georgian.
- **Themes:** light (warm paper background) and dark (navy). The colours are tokens in `src/styles.css`; the chart
  colours were checked with a colour-blindness and contrast validator against both backgrounds. An inline script in
  `index.html` applies the saved theme before the first paint, so the page does not flash.
- **Accessibility:** keyboard-usable controls, visible focus, skip link, urgency never shown by colour alone
  (icon + text), table views for charts, `prefers-reduced-motion` respected.

## Honesty notes

- The app and this README contain no invented users, survey results or statistics. Every number comes from the NASA
  files or from the scripts in this repository.
- The data is simulated; the model is a baseline; the inspection thresholds are assumptions.
