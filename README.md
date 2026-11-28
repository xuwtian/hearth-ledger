# Hearth & Ledger

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/xuwtian/hearth-ledger/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/xuwtian/hearth-ledger/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

A household budget book that lives entirely on your device: add income and spending, set a monthly limit for each category, and see where the money goes — no account, no cloud, no tracking.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. The site is plain static files with no build step and no network requests — any static server will do; serve the `app/` folder with `app/index.html` at its root.

## What it does

- **Dashboard** — the month at a glance: money in, money out, what is left, and the house that spends — every room is a budget category, the colour rising as the money goes out, red rooms over budget; click any room to see what it spent. Budget progress and recent transactions below.
- **Transactions** — every entry for the month, with add, edit and delete, filters by type, category, who spent it, and search text, and a CSV download.
- **Budgets** — every category is an envelope holding the month's money. Spend, and the envelope empties; go over and it bursts. Limits save on the spot.
- **Family** — one household, five people, one pot of money: Maya, Jordan, Lily, Noah and Biscuit the dog. Who spent what this month, plus the shared pot that is left over.
- **What if** — drag a slider and see what the month — and the year — would look like if the household spent a little less. Every figure is computed from the month's real spending.
- **Insights** — the money river: six months of spending as one flowing ribbon, wider where the household spent more, each colour a category, with the biggest month flagged. Below it, income vs spending over the last six months, the month's biggest numbers, and plain-language next steps based on your own figures.
- **Your data stays yours** — everything is saved in the browser's local storage. Demo data for a fictional household (Maya and Jordan, Lily and Noah, and Biscuit the dog) is preloaded so the site works the moment it opens; reset it or clear it from the footer.

## Layout

- `app/` — the site: `index.html`, `style.css`, and one JavaScript file per job (`data.js` owns the ledger, `views.js` renders the pages, `charts.js` draws the SVG charts, `format.js` formats money and dates, `main.js` wires it together).
- `main.ts` — the program make.fun runs: copies `app/` and `screenshots/` to the output folder and writes `dossier.json` with the vendored library.
- `screenshots/` — renders of the site running, desktop and phone.
- `vendor/makefun-frontend.ts` — the kit's library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=xuwtian&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
