// Frequently asked questions. Copy must stay in sync with LANDING_COPY.md.
// Native <details> elements are keyboard friendly without extra JavaScript.

const QUESTIONS = [
  {
    question: "Is my data stored?",
    answer:
      "Your form entries are saved only in your own browser so they survive a page reload. Nothing is sent to a server until you choose to save a report. If you later share a report link, your email and company name are never shown on the public version.",
  },
  {
    question: "How accurate is this?",
    answer:
      "It is an estimate based on the averages you enter and published provider prices, each traced to an official pricing page with the date it was checked. Real bills vary with your exact prompts and traffic, so treat the savings as a strong signal, not a guarantee.",
  },
  {
    question: "Do I need to create an account?",
    answer:
      "No. There is no login. You see your results first, and only then are you offered the option to enter an email address to save the report.",
  },
  {
    question: "Which providers are supported?",
    answer:
      "OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and open-weight models served by hosted providers such as Groq or Together — each with flagship, mid-tier, and smallest models.",
  },
  {
    question: "What is Meterline, and what is the 20% discount?",
    answer:
      "Meterline is the fictional company behind this tool in the assignment. It sells committed-use LLM capacity, assumed here at a flat 20% off list price. That assumption is always stated next to the number, never hidden inside it.",
  },
];

export default function FaqSection() {
  return (
    <section aria-labelledby="faq-heading" className="mx-auto max-w-5xl px-6 py-14">
      <h2 id="faq-heading" className="text-2xl font-bold text-slate-900">
        Questions
      </h2>

      <div className="mt-6 space-y-3">
        {QUESTIONS.map((item) => (
          <details
            key={item.question}
            className="rounded-lg border border-slate-200 bg-white px-5 py-4"
          >
            <summary className="cursor-pointer font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
              {item.question}
            </summary>
            <p className="mt-3 text-slate-700">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
