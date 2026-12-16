import FaqSection from "../components/FaqSection";
import LandingHero from "../components/LandingHero";
import PlainEnglishBox from "../components/PlainEnglishBox";
import WorkloadForm from "../components/WorkloadForm";

// The home page: hero, plain-English box, manual workload form, then FAQ.
// Each section is its own small component with one job.
export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <LandingHero />

      {/* Workload input section. The hero button jumps to this id. */}
      <section
        id="workload"
        aria-labelledby="workload-heading"
        className="mx-auto max-w-5xl scroll-mt-6 px-6 py-14"
      >
        <h2 id="workload-heading" className="text-2xl font-bold text-slate-900">
          Your LLM workload
        </h2>
        <p className="mt-3 max-w-3xl text-slate-700">
          Add one line for each job you run on an AI model — for example a
          support chat bot plus a nightly tagging job. Your entries are saved
          in this browser, so a reload will not lose them.
        </p>

        <div className="mt-8 space-y-6">
          <PlainEnglishBox />
          <WorkloadForm />
        </div>
      </section>

      <FaqSection />

      {/* Footer: honest about what this is. */}
      <footer className="border-t border-slate-200 py-8">
        <p className="mx-auto max-w-5xl px-6 text-sm text-slate-600">
          TokenTrim is a free tool built for Meterline, a fictional company in
          a take-home assignment. Savings are estimates from published prices,
          not guarantees.
        </p>
      </footer>
    </main>
  );
}
