import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  CHALLENGE_ROUNDS,
  SUPPORTED_LANGUAGES,
  VOICE_DOMAINS,
  type DomainId,
} from '../lib/voiceDomains';
import {
  validateIdeaSubmission,
  type IdeaSubmission,
  type IdeaSubmissionInput,
} from '../lib/voiceLogic';

const SEED_SUBMISSIONS: IdeaSubmission[] = [
  {
    id: 'sub-1',
    builderName: 'Team Vaani (Bengaluru)',
    email: 'vaani@example.com',
    domainId: 'small-business',
    language: 'Kannada',
    pitch: 'Zero-tap evening stock and udhaar reconciliation spoken at shop closing time.',
    createdAt: 'Submitted · Round 01',
  },
  {
    id: 'sub-2',
    builderName: 'Asha & Karthik (Chennai)',
    email: 'asha@example.com',
    domainId: 'healthcare',
    language: 'Tamil',
    pitch: 'ASHA worker maternal check-in summary captured in spoken Tamil before clinic visits.',
    createdAt: 'Submitted · Round 01',
  },
];

export function RoundsSection() {
  const [submissions, setSubmissions] = useState<IdeaSubmission[]>(() => {
    try {
      const saved = localStorage.getItem('iro_submissions');
      if (saved) return JSON.parse(saved) as IdeaSubmission[];
    } catch {
      // ignore storage failure
    }
    return SEED_SUBMISSIONS;
  });

  const [form, setForm] = useState<IdeaSubmissionInput>({
    builderName: '',
    email: '',
    domainId: 'civic',
    language: 'Hindi',
    pitch: '',
  });
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof IdeaSubmissionInput, string>>
  >({});
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('iro_submissions', JSON.stringify(submissions));
    } catch {
      // ignore storage failure
    }
  }, [submissions]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validation = validateIdeaSubmission(form);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setSubmittedNotice(null);
      return;
    }

    const newItem: IdeaSubmission = {
      id: `sub-${Date.now()}`,
      builderName: form.builderName.trim(),
      email: form.email.trim(),
      domainId: form.domainId as DomainId,
      language: form.language,
      pitch: form.pitch.trim(),
      createdAt: 'Submitted · Just now',
    };

    setSubmissions((prev) => [newItem, ...prev]);
    setFieldErrors({});
    setSubmittedNotice(`Added "${newItem.builderName}" to the Round 01 concept board.`);
    setForm({
      builderName: '',
      email: '',
      domainId: 'civic',
      language: 'Hindi',
      pitch: '',
    });
  };

  return (
    <section id="rounds" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-zinc-600">
          ROUNDS
        </p>
        <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18181B]">
          How the challenge unfolds
        </h2>
      </div>

      {/* 3 Rounds editorial row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {CHALLENGE_ROUNDS.map((round) => (
          <article
            key={round.number}
            className="bg-[#FFFDF5] tactile-card rounded-[20px] p-6 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-600">
                <span className="font-mono font-bold text-[#1D4ED8] tabular-nums">
                  Round {round.number}
                </span>
                <span className="font-semibold">{round.window}</span>
              </div>
              <h3 className="mt-4 text-xl font-extrabold text-[#18181B] leading-snug">
                {round.title}
              </h3>
              <p className="mt-2 text-sm text-zinc-700 leading-relaxed">{round.summary}</p>
            </div>
            <p className="pt-3 border-t border-zinc-200 text-xs font-semibold text-[#1D4ED8]">
              Deliverable: {round.deliverable}
            </p>
          </article>
        ))}
      </div>

      {/* Submit Idea & Community Showcase */}
      <div id="submit-idea" className="scroll-mt-20 mt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 bg-[#FFFDF5] tactile-card rounded-[20px] p-6">
          <h3 className="text-2xl font-extrabold tracking-tight text-[#18181B]">
            Submit a voice-first concept
          </h3>
          <p className="mt-1.5 text-sm text-zinc-700">
            Propose a zero-typing workflow for one of the five tracks to join Round 01.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="builder-name"
                  className="block text-xs font-bold text-[#18181B] mb-1.5"
                >
                  Builder or Team Name
                </label>
                <input
                  id="builder-name"
                  type="text"
                  value={form.builderName}
                  onChange={(e) => setForm((f) => ({ ...f, builderName: e.target.value }))}
                  placeholder="e.g. Priya Nair"
                  className="w-full px-3.5 py-2.5 rounded-lg border-[1.5px] border-[#18181B] bg-white text-sm text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                />
                {fieldErrors.builderName && (
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                    {fieldErrors.builderName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="builder-email"
                  className="block text-xs font-bold text-[#18181B] mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="builder-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="priya@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border-[1.5px] border-[#18181B] bg-white text-sm text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="builder-track"
                  className="block text-xs font-bold text-[#18181B] mb-1.5"
                >
                  Voice Track
                </label>
                <select
                  id="builder-track"
                  value={form.domainId}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, domainId: e.target.value as DomainId }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border-[1.5px] border-[#18181B] bg-white text-sm font-semibold text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                >
                  {VOICE_DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.number}. {d.title}
                    </option>
                  ))}
                </select>
                {fieldErrors.domainId && (
                  <p className="mt-1 text-xs font-semibold text-[#DC2626]">
                    {fieldErrors.domainId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="builder-language"
                  className="block text-xs font-bold text-[#18181B] mb-1.5"
                >
                  Primary Language
                </label>
                <select
                  id="builder-language"
                  value={form.language}
                  onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-lg border-[1.5px] border-[#18181B] bg-white text-sm font-semibold text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.name}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="builder-pitch"
                className="block text-xs font-bold text-[#18181B] mb-1.5"
              >
                Workflow Pitch
              </label>
              <textarea
                id="builder-pitch"
                rows={3}
                value={form.pitch}
                onChange={(e) => setForm((f) => ({ ...f, pitch: e.target.value }))}
                placeholder="Describe who speaks, what they say, and what real-world output gets completed..."
                className="w-full px-3.5 py-2.5 rounded-lg border-[1.5px] border-[#18181B] bg-white text-sm text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              />
              {fieldErrors.pitch && (
                <p className="mt-1 text-xs font-semibold text-[#DC2626]">{fieldErrors.pitch}</p>
              )}
            </div>

            {submittedNotice && (
              <div
                role="status"
                className="rounded-lg bg-[#D5EFE3] border border-[#18181B] px-3.5 py-2.5 text-xs font-bold text-[#18181B] flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                <span>{submittedNotice}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 px-5 rounded-xl bg-[#18181B] hover:bg-[#2563EB] text-white text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              Submit Concept to Round 01
            </button>
          </form>
        </div>

        {/* Submitted Concepts Feed */}
        <div className="lg:col-span-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-extrabold text-[#18181B]">Submitted Concepts</h3>
            <span className="text-xs font-mono text-zinc-600 tabular-nums">
              {submissions.length} total
            </span>
          </div>

          <div className="space-y-4" data-testid="submitted-concepts-list">
            {submissions.map((item) => {
              const domain = VOICE_DOMAINS.find((d) => d.id === item.domainId) ?? VOICE_DOMAINS[0];
              return (
                <article
                  key={item.id}
                  className="bg-[#FFFDF5] rounded-2xl border-[1.5px] border-[#18181B] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
                    <span className="font-bold text-[#18181B]">{item.builderName}</span>
                    <span>
                      {domain.number} · {domain.title} · {item.language}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#18181B] leading-relaxed">{item.pitch}</p>
                  <p className="mt-2 text-xs text-zinc-500">{item.createdAt}</p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
