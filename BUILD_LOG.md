# Build Log

One entry per day for all 6 days, written honestly as the work happens.
AI coding tools are used throughout and disclosed here and in `RETRO.md`.

## Day 1 — 2026-12-16
**Hours worked:** 2 (Day 1 slice; correct this to actual time before committing if it differs)
**Shipped today:** Project scaffold (Next.js + TypeScript + Tailwind), landing page with hero, mocked-and-labelled social proof, and FAQ, manual workload input form with add/remove lines and localStorage persistence across reloads, plain-English intake box as disabled UI only, first unit tests, CI workflow, README and LANDING_COPY. Built with AI coding assistance (Muse) under my direction: I chose the product name, stack, and day-by-day scope, and reviewed the output. No prices, models, or savings numbers are in the app yet, deliberately — those wait for sourced data.
**Learned:** The structure of the submission matters as much as the code: exact file names, commits spread across days, and honest documents are scored, so Day 1 had to produce a real, committable slice instead of starting with the hardest feature. Also, form state that must survive reloads needs a load-then-save order, or the blank starting form overwrites the user's saved input.
**Stuck on:** No pricing data collected yet, so the model field is free text for now. LLM API key for the Day 4 plain-English intake is not decided yet. Customer conversations not started — outreach must begin today because scheduling three real calls is the slowest part.
**Tomorrow:** Collect official pricing for six providers into PRICING_SOURCES.md, group models into quality tiers in MODEL_TIERS.md, and build the deterministic cost engine core (current cost + downgrade) with tests.
