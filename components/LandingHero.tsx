// The top section of the landing page: name, headline, and the main button.
// Copy here must stay in sync with LANDING_COPY.md.
export default function LandingHero() {
  return (
    <header className="bg-slate-950 text-white">
      <div className="mx-auto max-w-5xl px-6 py-16 sm:py-20">
        {/* Product name */}
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-300">
          TokenTrim
        </p>

        {/* Hero headline: 7 words (brief allows at most 10). */}
        <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
          See what your LLM bill should be.
        </h1>

        {/* Subheadline: 20 words (brief allows at most 25). */}
        <p className="mt-5 max-w-2xl text-lg text-slate-200">
          Enter your AI workload and find cheaper models, caching, and batch
          savings — free, no login, results in under a minute.
        </p>

        {/* Primary call to action: jumps straight to the form below. */}
        <a
          href="#workload"
          className="mt-8 inline-block rounded-lg bg-emerald-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-200"
        >
          Check my LLM bill
        </a>

        {/*
          Social proof is mocked for this assignment and labelled as such.
          It must never be presented as a real customer quote.
        */}
        <figure className="mt-12 max-w-2xl border-l-4 border-emerald-400 pl-4">
          <blockquote className="text-slate-200">
            “We found savings we had missed for months.”
          </blockquote>
          <figcaption className="mt-2 text-sm text-slate-400">
            Mocked social proof (placeholder for this assignment) — example
            quote, not a real customer.
          </figcaption>
        </figure>
      </div>
    </header>
  );
}
