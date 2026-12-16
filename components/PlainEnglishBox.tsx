// Plain-English intake box — UI only on Day 1.
//
// On Day 4 this will send the description to a server route that uses an LLM
// to fill the manual form below. Until then it is clearly disabled, and the
// manual form works fully without any AI. No API keys exist yet.
export default function PlainEnglishBox() {
  return (
    <section
      aria-labelledby="plain-english-heading"
      className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6"
    >
      <h3 id="plain-english-heading" className="text-lg font-semibold text-slate-900">
        Describe it in plain English
      </h3>
      <p className="mt-2 text-slate-700">
        Coming on Day 4: describe your workload in your own words and let AI
        fill the form for you to review. For now, please use the manual form
        below — it works without AI.
      </p>

      <label
        htmlFor="plain-english-input"
        className="mt-4 block font-medium text-slate-900"
      >
        Your workload, in your own words
      </label>
      <textarea
        id="plain-english-input"
        rows={3}
        disabled
        aria-describedby="plain-english-note"
        placeholder="Example: We run a support bot on a GPT-4-class model, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."
        className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-500 disabled:cursor-not-allowed"
      />
      <p id="plain-english-note" className="mt-2 text-sm text-slate-600">
        AI parsing is not switched on yet, so this box is disabled. Nothing you
        type here would be sent anywhere.
      </p>

      <button
        type="button"
        disabled
        className="mt-4 rounded-lg bg-slate-300 px-5 py-2 font-semibold text-slate-600 disabled:cursor-not-allowed"
      >
        Fill the form for me (Day 4)
      </button>
    </section>
  );
}
