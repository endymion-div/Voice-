import { ArrowRight, Mic } from 'lucide-react';
import type { DomainId, VoiceDomain } from '../lib/voiceDomains';

interface HeroProps {
  domains: VoiceDomain[];
  onLaunchStudio: (domainId?: DomainId) => void;
}

export function Hero({ domains, onLaunchStudio }: HeroProps) {
  return (
    <section id="top" className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Left editorial proposition */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1D4ED8] mb-3">
              SCALER × Flow · Voice-First India
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.06] text-[#18181B] max-w-xl">
              India runs on voice.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-zinc-700 leading-relaxed max-w-xl">
              Millions of citizens, shopkeepers, students, and elders think and transact in their
              mother tongue—not English keyboards. Explore five real-world domains and test live
              multilingual voice workflows below.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onLaunchStudio('small-business')}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-bold text-white bg-[#18181B] rounded-xl border-2 border-[#18181B] shadow-[3px_4px_0px_#2563EB] hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <Mic className="w-4 h-4" />
              <span>Try Voice Studio</span>
            </button>

            <a
              href="#tracks"
              className="inline-flex items-center gap-2 px-4 py-3 text-sm sm:text-base font-bold text-[#18181B] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Browse 5 tracks</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Right quick-index panel matching card aesthetics */}
        <div className="lg:col-span-5">
          <div className="h-full bg-[#FFFDF5] tactile-card rounded-[20px] p-5 sm:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-700">
                Five Voice Tracks
              </h2>
              <span className="text-xs font-mono text-zinc-500 tabular-nums">01 — 05</span>
            </div>

            <ul className="divide-y divide-zinc-200 my-2">
              {domains.map((domain) => (
                <li key={domain.id}>
                  <button
                    type="button"
                    onClick={() => onLaunchStudio(domain.id)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        style={{ backgroundColor: domain.badgeBg }}
                        className="inline-flex items-center justify-center w-8 h-7 rounded-md border-[1.5px] border-[#18181B] text-xs font-bold font-mono text-[#18181B] shrink-0 tabular-nums"
                      >
                        {domain.number}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#18181B] group-hover:text-[#2563EB] transition-colors truncate">
                          {domain.title}
                        </p>
                        <p className="text-xs font-serif italic text-zinc-600 truncate">
                          {domain.example}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                </li>
              ))}
            </ul>

            <p className="pt-2 border-t border-zinc-200 text-xs text-zinc-600">
              Select any track to test live speech or regional text input.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
