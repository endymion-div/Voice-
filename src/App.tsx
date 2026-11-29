import { useState } from 'react';
import { VOICE_DOMAINS, type DomainId } from './lib/voiceDomains';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { DomainCard } from './components/DomainCard';
import { VoiceStudio } from './components/VoiceStudio';
import { RoundsSection } from './components/RoundsSection';
import { Footer } from './components/Footer';

export default function App() {
  const [activeDomainId, setActiveDomainId] = useState<DomainId>('small-business');

  const handleLaunchStudio = (domainId?: DomainId) => {
    if (domainId) {
      setActiveDomainId(domainId);
    }
    const el = document.getElementById('voice-studio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFCEB] text-[#18181B] flex flex-col">
      <Header onLaunchStudio={() => handleLaunchStudio()} />

      <main className="flex-1">
        <Hero domains={VOICE_DOMAINS} onLaunchStudio={handleLaunchStudio} />

        {/* Five Core Voice Tracks (matching reference screenshots 01–05) */}
        <section id="tracks" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1D4ED8]">
                Where Voice Matters Most
              </p>
              <h2 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18181B]">
                Five tracks across everyday India
              </h2>
            </div>
            <p className="text-sm text-zinc-700 max-w-md">
              Each track replaces dense English forms with natural spoken conversations in a user’s
              own language.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
            {VOICE_DOMAINS.map((domain, index) => (
              <div
                key={domain.id}
                className={
                  index < 3
                    ? 'lg:col-span-2 flex'
                    : index === 3
                      ? 'lg:col-span-3 flex'
                      : 'md:col-span-2 lg:col-span-3 flex'
                }
              >
                <div className="w-full flex">
                  <DomainCard
                    domain={domain}
                    onSelect={(id) => handleLaunchStudio(id)}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <VoiceStudio
          activeDomainId={activeDomainId}
          onDomainChange={(id) => setActiveDomainId(id)}
        />

        <RoundsSection />
      </main>

      <Footer />
    </div>
  );
}
