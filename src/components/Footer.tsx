export function Footer() {
  return (
    <footer className="border-t-2 border-[#18181B] bg-[#FFFDF5] mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-[#18181B]">
          <span className="font-extrabold tracking-tight text-base">SCALER</span>
          <span aria-hidden="true" className="text-zinc-400 text-xs">
            ×
          </span>
          <span className="font-bold tracking-tight text-base">Flow</span>
          <span className="text-zinc-400" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-zinc-600">India Runs on Voice</span>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-xs font-semibold text-zinc-600">
          <a href="#tracks" className="hover:text-[#18181B] transition-colors">
            Tracks
          </a>
          <a href="#voice-studio" className="hover:text-[#18181B] transition-colors">
            Voice Studio
          </a>
          <a href="#rounds" className="hover:text-[#18181B] transition-colors">
            Rounds
          </a>
          <a href="#submit-idea" className="hover:text-[#18181B] transition-colors">
            Submit Idea
          </a>
        </nav>
      </div>
    </footer>
  );
}
