import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { VoiceDomain } from '../lib/voiceDomains';

interface DomainCardProps {
  domain: VoiceDomain;
  onSelect: (domainId: VoiceDomain['id']) => void;
}

export function DomainCard({ domain, onSelect }: DomainCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <article
      className="w-full tactile-card rounded-[20px] overflow-hidden bg-[#18181B] flex flex-col relative group"
      data-testid={`domain-card-${domain.id}`}
    >
      {/* Top photograph area */}
      <div className="relative h-64 sm:h-72 w-full overflow-hidden bg-zinc-800">
        {!imgError ? (
          <img
            src={domain.imagePath}
            alt={domain.imageAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            style={{ backgroundColor: domain.pastelBg }}
            className="w-full h-full flex items-center justify-center p-6 text-center"
          >
            <span className="font-bold text-lg text-[#18181B]">{domain.title}</span>
          </div>
        )}

        {/* Scrim for bottom card transition */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#18181B]/70 to-transparent pointer-events-none"
        />

        {/* Top-left numbered marker matching screenshot */}
        <span
          style={{ backgroundColor: domain.badgeBg }}
          className="absolute top-4 left-4 inline-flex items-center justify-center px-3 py-1 rounded-full border-[1.5px] border-[#18181B] text-xs font-bold font-mono text-[#18181B] tabular-nums"
        >
          {domain.number}
        </span>
      </div>

      {/* Inset ivory overlay card matching screenshot */}
      <div className="relative z-10 -mt-10 mx-3 mb-3 bg-[#FFFDF5] border-[1.5px] border-[#18181B] rounded-xl p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <h3 className="text-[22px] font-extrabold tracking-tight text-[#18181B] leading-snug">
            {domain.title}
          </h3>
          <p className="mt-1 font-serif italic text-[15px] text-zinc-700 leading-snug">
            {domain.example}
          </p>

          <div
            style={{ backgroundColor: domain.pastelBg }}
            className="mt-4 rounded-xl p-3.5"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1D4ED8]">
              UNLOCKS
            </p>
            <p className="mt-1 text-sm font-medium text-[#18181B] leading-snug">
              {domain.unlocks}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(domain.id)}
          className="w-full py-2.5 px-4 rounded-lg border-[1.5px] border-[#18181B] bg-white hover:bg-[#18181B] hover:text-white text-sm font-bold text-[#18181B] transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
        >
          <span className="whitespace-nowrap">Try {domain.shortTitle} Voice Flow</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </article>
  );
}
