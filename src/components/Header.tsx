import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface HeaderProps {
  onLaunchStudio: () => void;
}

export function Header({ onLaunchStudio }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFCEB]/95 backdrop-blur-sm border-b-2 border-[#18181B]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark (single-line) */}
        <a
          href="#top"
          className="flex items-center gap-2.5 text-[#18181B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] rounded"
        >
          <span className="font-extrabold tracking-tight text-lg">SCALER</span>
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#2563EB] text-white text-[11px] font-bold"
          >
            ↗
          </span>
          <span aria-hidden="true" className="text-zinc-400 text-sm font-medium">
            ×
          </span>
          <span aria-hidden="true" className="inline-flex items-end gap-[2px] h-4">
            <span className="w-[2.5px] h-2 bg-[#18181B] rounded-full" />
            <span className="w-[2.5px] h-4 bg-[#18181B] rounded-full" />
            <span className="w-[2.5px] h-2.5 bg-[#18181B] rounded-full" />
            <span className="w-[2.5px] h-3.5 bg-[#18181B] rounded-full" />
          </span>
          <span className="font-bold tracking-tight text-lg">Flow</span>
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-semibold text-zinc-700"
        >
          <a
            href="#tracks"
            className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Tracks
          </a>
          <a
            href="#voice-studio"
            className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Voice Studio
          </a>
          <a
            href="#rounds"
            className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Rounds
          </a>
          <a
            href="#submit-idea"
            className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Submit Idea
          </a>
        </nav>

        {/* Zone 3: 1 primary action + mobile drawer button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onLaunchStudio}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-bold text-white bg-[#18181B] rounded-lg hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            Launch Studio
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#FFFDF5] border-2 border-[#18181B] text-[#18181B] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#FFFDF5] border-t-2 border-[#18181B] px-4 py-4 flex flex-col gap-2"
        >
          <a
            href="#tracks"
            onClick={handleLinkClick}
            className="px-3 py-2.5 text-sm font-semibold text-[#18181B] rounded-lg hover:bg-[#FFFCEB]"
          >
            Tracks
          </a>
          <a
            href="#voice-studio"
            onClick={handleLinkClick}
            className="px-3 py-2.5 text-sm font-semibold text-[#18181B] rounded-lg hover:bg-[#FFFCEB]"
          >
            Voice Studio
          </a>
          <a
            href="#rounds"
            onClick={handleLinkClick}
            className="px-3 py-2.5 text-sm font-semibold text-[#18181B] rounded-lg hover:bg-[#FFFCEB]"
          >
            Rounds
          </a>
          <a
            href="#submit-idea"
            onClick={handleLinkClick}
            className="px-3 py-2.5 text-sm font-semibold text-[#18181B] rounded-lg hover:bg-[#FFFCEB]"
          >
            Submit Idea
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onLaunchStudio();
            }}
            className="mt-1 w-full py-2.5 px-4 text-sm font-bold text-white bg-[#18181B] rounded-lg hover:bg-[#2563EB] transition-colors cursor-pointer"
          >
            Launch Studio
          </button>
        </nav>
      )}
    </header>
  );
}
