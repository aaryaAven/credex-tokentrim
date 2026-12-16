# TokenTrim

**Live URL:** _Pending deployment (Day 1 — not deployed yet)._

TokenTrim is a free LLM cost optimizer for engineers and founders who pay for
LLM APIs. You describe your AI workload — models, request volume, token sizes,
task type — and it shows what you spend today and how much you could save with
cheaper models, prompt caching, batch pricing, and routing. It is built for
Meterline, a fictional company in a 6-day take-home assignment, as a
lead-generation tool: teams with large, inefficient workloads are exactly who
Meterline sells committed-use capacity to.

No login is required, and email is asked for only after results are shown.

## Status

Day 1 of 6: landing page, manual workload input form (multiple lines, saved in
the browser across reloads), and the plain-English intake box as UI only.
The cost engine, AI intake, results page, lead capture, and shareable reports
arrive on later days — see `BUILD_LOG.md`.

## Quick start

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000 in your browser.

Other commands:

```bash
npm run lint       # check code style and common mistakes
npm run typecheck  # check TypeScript types
npm test           # run unit tests
npm run build      # production build
```

## Environment variables

None yet. Day 1 runs with no API keys and no backend. Variables will be listed
here as later days add them (LLM intake, database, email), and real values
will live in `.env.local`, which is git-ignored and never committed.

## Deploy

_Pending._ Planned: Vercel, connected to the public GitHub repository, so every
push to `main` deploys automatically. The live URL will replace the pending
note at the top of this file once the first deployment exists.

## Screenshots and demo video

_Pending_ — added on Day 6 once the results page exists.
