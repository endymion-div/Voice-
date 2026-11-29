import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mic,
  Play,
  Send,
  Square,
  Volume2,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  VOICE_DOMAINS,
  type DomainId,
  type VoiceSample,
} from '../lib/voiceDomains';
import {
  INITIAL_KIRANA_LEDGER,
  buildCivicTicketId,
  calculateKiranaTotals,
  formatINR,
  normalizeQuizScore,
  toggleLedgerSettlement,
  type KiranaLedgerEntry,
} from '../lib/voiceLogic';
import { AudioWaveformVisualizer } from './AudioWaveformVisualizer';

interface VoiceStudioProps {
  activeDomainId: DomainId;
  onDomainChange: (id: DomainId) => void;
}

interface CivicTicketResult {
  id: string;
  spokenReply: string;
  englishSummary: string;
  department: string;
  departmentCode: string;
  location: string;
  urgency: string;
  nextStep: string;
}

interface HealthcareIntakeResult {
  spokenReply: string;
  chiefComplaint: string;
  duration: string;
  triageLevel: string;
  doctorNotes: string;
  followUpQuestion: string;
}

interface EducationQuizResult {
  spokenReply: string;
  isEvaluatingAnswer: boolean;
  isCorrect: boolean;
  topic: string;
  questionText: string;
  questionTranslation: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

interface SmallBusinessResult {
  spokenReply: string;
  party: string;
  items: string;
  entryType: 'cash' | 'udhaar';
  amountInr: number;
}

interface EverydayAccessResult {
  id: string;
  spokenReply: string;
  actionType: string;
  headline: string;
  scheduleOrDue: string;
  simpleDetails: string;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Could not read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export function VoiceStudio({ activeDomainId, onDomainChange }: VoiceStudioProps) {
  const activeDomain = useMemo(
    () => VOICE_DOMAINS.find((d) => d.id === activeDomainId) ?? VOICE_DOMAINS[0],
    [activeDomainId]
  );

  const [languageCode, setLanguageCode] = useState<string>('hi');
  const [assistantVoiceCode, setAssistantVoiceCode] = useState<string>('hi');
  const [isTranslatingReply, setIsTranslatingReply] = useState<boolean>(false);
  const [inputText, setInputText] = useState<string>('');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastSpokenReply, setLastSpokenReply] = useState<string>('');

  // Domain-specific outputs
  const [civicTickets, setCivicTickets] = useState<CivicTicketResult[]>([]);
  const [healthIntake, setHealthIntake] = useState<HealthcareIntakeResult | null>(null);
  const [quizState, setQuizState] = useState<EducationQuizResult | null>(null);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [quizStats, setQuizStats] = useState<{ correct: number; total: number }>({
    correct: 0,
    total: 0,
  });

  const [ledgerEntries, setLedgerEntries] = useState<KiranaLedgerEntry[]>(() => {
    try {
      const saved = localStorage.getItem('iro_kirana_ledger');
      if (saved) return JSON.parse(saved) as KiranaLedgerEntry[];
    } catch {
      // ignore storage failure
    }
    return INITIAL_KIRANA_LEDGER;
  });
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'cash' | 'udhaar'>('all');

  const [elderCards, setElderCards] = useState<EverydayAccessResult[]>([]);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const timerRef = useRef<number | null>(null);

  const cleanupMicAnalyser = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (micSourceRef.current) {
      micSourceRef.current.disconnect();
      micSourceRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAnalyserNode(null);
  };

  useEffect(() => {
    return () => {
      cleanupMicAnalyser();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('iro_kirana_ledger', JSON.stringify(ledgerEntries));
    } catch {
      // ignore storage failure
    }
  }, [ledgerEntries]);

  const activeLanguage = useMemo(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === languageCode) ?? SUPPORTED_LANGUAGES[0],
    [languageCode]
  );

  const assistantLanguage = useMemo(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === assistantVoiceCode) ?? SUPPORTED_LANGUAGES[0],
    [assistantVoiceCode]
  );

  const kiranaTotals = useMemo(() => calculateKiranaTotals(ledgerEntries), [ledgerEntries]);
  const filteredLedger = useMemo(() => {
    if (ledgerFilter === 'all') return ledgerEntries;
    return ledgerEntries.filter((e) => e.entryType === ledgerFilter);
  }, [ledgerEntries, ledgerFilter]);

  const quizScore = useMemo(
    () => normalizeQuizScore(quizStats.correct, quizStats.total),
    [quizStats]
  );

  const stopAudioPlayback = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
  };

  const playVoiceReply = async (textToSpeak: string) => {
    if (!textToSpeak.trim()) return;
    stopAudioPlayback();
    setIsPlayingAudio(true);

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSpeak,
          languageName: assistantLanguage.name,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
        if (data.audioBase64) {
          const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
          audioElRef.current = audio;
          audio.onended = () => setIsPlayingAudio(false);
          audio.onerror = () => setIsPlayingAudio(false);
          await audio.play();
          return;
        }
      }
    } catch {
      // Fallback to browser SpeechSynthesis below
    }

    if ('speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(textToSpeak);
      utter.lang = assistantLanguage.bcp47;
      utter.onend = () => setIsPlayingAudio(false);
      utter.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utter);
    } else {
      setIsPlayingAudio(false);
    }
  };

  const processTranscript = async (
    textToProcess: string,
    overrideLangCode?: string,
    extraContext?: string
  ) => {
    const trimmed = textToProcess.trim();
    if (!trimmed) {
      setErrorMessage('Speak into the microphone or type a message first.');
      return;
    }

    const langObj =
      SUPPORTED_LANGUAGES.find((l) => l.code === (overrideLangCode ?? assistantVoiceCode)) ??
      assistantLanguage;

    setErrorMessage(null);
    setIsProcessing(true);

    try {
      const response = await fetch('/api/voice/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domainId: activeDomainId,
          languageName: langObj.name,
          transcript: trimmed,
          context: extraContext,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        structured?: Record<string, unknown>;
      };

      if (!response.ok || !payload.structured) {
        throw new Error(payload.error || 'Could not process the voice request.');
      }

      const data = payload.structured;
      const reply = typeof data.spokenReply === 'string' ? data.spokenReply : '';
      setLastSpokenReply(reply);

      if (activeDomainId === 'civic') {
        const result = data as unknown as Omit<CivicTicketResult, 'id'>;
        const ticketId = buildCivicTicketId(civicTickets.length + 1, result.departmentCode || 'CIV');
        setCivicTickets((prev) => [{ id: ticketId, ...result }, ...prev]);
      } else if (activeDomainId === 'healthcare') {
        setHealthIntake(data as unknown as HealthcareIntakeResult);
      } else if (activeDomainId === 'education') {
        const qRes = data as unknown as EducationQuizResult;
        if (qRes.isEvaluatingAnswer) {
          setQuizStats((prev) => ({
            correct: prev.correct + (qRes.isCorrect ? 1 : 0),
            total: prev.total + 1,
          }));
        }
        setSelectedQuizOption(null);
        setQuizState(qRes);
      } else if (activeDomainId === 'small-business') {
        const biz = data as unknown as SmallBusinessResult;
        const normalizedType: 'cash' | 'udhaar' =
          biz.entryType === 'udhaar' ? 'udhaar' : 'cash';
        const now = new Date();
        const timeStr = now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        });
        const newEntry: KiranaLedgerEntry = {
          id: `k-${Date.now()}`,
          party: biz.party || 'Walk-in Counter',
          items: biz.items || trimmed,
          entryType: normalizedType,
          amountInr: Number(biz.amountInr) || 0,
          settled: normalizedType === 'cash',
          timestamp: timeStr,
          languageCode: langObj.code,
        };
        setLedgerEntries((prev) => [newEntry, ...prev]);
      } else if (activeDomainId === 'everyday-access') {
        const acc = data as unknown as Omit<EverydayAccessResult, 'id'>;
        setElderCards((prev) => [{ id: `acc-${Date.now()}`, ...acc }, ...prev]);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong processing your voice input.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSampleClick = async (sample: VoiceSample) => {
    setLanguageCode(sample.language);
    setInputText(sample.utterance);
    await processTranscript(sample.utterance, assistantVoiceCode);
  };

  const handleAssistantVoiceChange = async (newCode: string) => {
    if (newCode === assistantVoiceCode) return;
    stopAudioPlayback();
    setAssistantVoiceCode(newCode);

    const targetLang = SUPPORTED_LANGUAGES.find((l) => l.code === newCode);
    if (!targetLang || !lastSpokenReply.trim()) return;

    setIsTranslatingReply(true);
    try {
      const res = await fetch('/api/voice/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: lastSpokenReply,
          targetLanguageName: targetLang.name,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { translatedText?: string };
        if (data.translatedText) {
          setLastSpokenReply(data.translatedText);
        }
      }
    } catch {
      // Keep existing reply text if translation request fails
    } finally {
      setIsTranslatingReply(false);
    }
  };

  const handleToggleRecord = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      cleanupMicAnalyser();
      return;
    }

    setErrorMessage(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage(
        'Microphone capture is not supported in this browser. Use a sample utterance or type below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);

        audioContextRef.current = audioCtx;
        micSourceRef.current = source;
        setAnalyserNode(analyser);
      }

      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        cleanupMicAnalyser();
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (audioBlob.size < 100) return;

        setIsTranscribing(true);
        try {
          const audioBase64 = await blobToBase64(audioBlob);
          const res = await fetch('/api/voice/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64,
              mimeType: audioBlob.type || 'audio/webm',
              languageName: activeLanguage.name,
            }),
          });
          const data = (await res.json()) as { transcript?: string; error?: string };
          if (!res.ok || !data.transcript) {
            throw new Error(data.error || 'Could not transcribe recording.');
          }
          setInputText(data.transcript);
          await processTranscript(data.transcript);
        } catch (err) {
          setErrorMessage(
            err instanceof Error ? err.message : 'Audio transcription failed. Try typing instead.'
          );
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      cleanupMicAnalyser();
      setErrorMessage(
        'Microphone permission was denied or no mic was found. Pick a regional sample below or type your message.'
      );
    }
  };

  const handleQuizOptionSelect = (index: number) => {
    if (!quizState || selectedQuizOption !== null) return;
    setSelectedQuizOption(index);
    const isCorrect = index === quizState.correctOptionIndex;
    setQuizStats((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
  };

  return (
    <section id="voice-studio" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1D4ED8]">
            Interactive Workspace
          </p>
          <h2 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18181B]">
            Live Voice Studio
          </h2>
        </div>
        <p className="text-sm text-zinc-700 max-w-md">
          Speak, type, or tap a regional sample in seven Indian languages to turn natural speech
          into real structured action.
        </p>
      </div>

      <div className="bg-[#FFFDF5] tactile-card rounded-[20px] p-4 sm:p-6">
        {/* Track tabs & Language selector */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b-2 border-[#18181B]">
          <div
            role="tablist"
            aria-label="Voice workflow tracks"
            className="flex flex-wrap items-center gap-2"
          >
            {VOICE_DOMAINS.map((domain) => {
              const isSelected = domain.id === activeDomainId;
              return (
                <button
                  key={domain.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => {
                    onDomainChange(domain.id);
                    setErrorMessage(null);
                  }}
                  style={isSelected ? { backgroundColor: domain.pastelBg } : undefined}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold border-[1.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    isSelected
                      ? 'border-[#18181B] text-[#18181B]'
                      : 'border-zinc-300 bg-white text-zinc-700 hover:border-[#18181B] hover:text-[#18181B]'
                  }`}
                >
                  <span className="font-mono text-xs tabular-nums">{domain.number}</span>
                  <span>{domain.shortTitle}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <label htmlFor="studio-language" className="text-xs font-bold text-zinc-700 whitespace-nowrap">
              Input Language
            </label>
            <select
              id="studio-language"
              value={languageCode}
              onChange={(e) => setLanguageCode(e.target.value)}
              className="px-3 py-2 rounded-lg border-[1.5px] border-[#18181B] bg-white text-sm font-semibold text-[#18181B] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.nativeLabel})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* AI Assistant Voice Regional Language Toggle Group */}
        <div className="py-3.5 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-700 whitespace-nowrap shrink-0">
            AI Assistant Voice
          </span>
          <div
            role="group"
            aria-label="AI assistant voice language"
            data-testid="assistant-voice-group"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isSelected = lang.code === assistantVoiceCode;
              return (
                <button
                  key={lang.code}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => void handleAssistantVoiceChange(lang.code)}
                  className={`px-3 py-1.5 rounded-lg border-[1.5px] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    isSelected
                      ? 'bg-[#18181B] border-[#18181B] text-white'
                      : 'bg-white border-zinc-300 text-[#18181B] hover:border-[#18181B] hover:bg-[#FFFCEB]'
                  }`}
                >
                  {lang.code === 'en' ? lang.name : `${lang.nativeLabel} · ${lang.name}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Workspace 2-column grid */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left column: Input & Regional Samples */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div
              style={{ backgroundColor: activeDomain.pastelBg }}
              className="rounded-xl border-[1.5px] border-[#18181B] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold font-mono text-[#18181B] tabular-nums">
                  TRACK {activeDomain.number}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                  {activeDomain.title}
                </span>
              </div>
              <p className="mt-1 font-serif italic text-sm text-[#18181B]">
                {activeDomain.example}
              </p>
              <p className="mt-1.5 text-xs text-zinc-700">{activeDomain.unlocks}</p>
            </div>

            {/* Mic + Text Input form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const ctx =
                  activeDomainId === 'education' && quizState
                    ? `Current active question: "${quizState.questionText}".`
                    : undefined;
                processTranscript(inputText, undefined, ctx);
              }}
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="voice-transcript-input"
                  className="text-sm font-bold text-[#18181B]"
                >
                  Spoken or typed input
                </label>

                <button
                  type="button"
                  onClick={handleToggleRecord}
                  disabled={isTranscribing || isProcessing}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border-[1.5px] border-[#18181B] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                    isRecording
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-white text-[#18181B] hover:bg-[#18181B] hover:text-white'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop Recording</span>
                    </>
                  ) : isTranscribing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Transcribing...</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      <span>Record Voice</span>
                    </>
                  )}
                </button>
              </div>

              <AudioWaveformVisualizer
                analyser={analyserNode}
                isRecording={isRecording}
                isTranscribing={isTranscribing}
                elapsedSeconds={recordingSeconds}
              />

              <textarea
                id="voice-transcript-input"
                rows={3}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={activeDomain.studioPromptPlaceholder}
                className="w-full rounded-xl border-[1.5px] border-[#18181B] bg-white p-3.5 text-sm text-[#18181B] placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              />

              <button
                type="submit"
                disabled={isProcessing || isTranscribing}
                className="w-full py-3 px-4 rounded-xl bg-[#18181B] hover:bg-[#2563EB] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Replying in {assistantLanguage.name}...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Run Voice Workflow</span>
                  </>
                )}
              </button>
            </form>

            {/* One-tap Regional Samples */}
            <div className="pt-2 border-t border-zinc-200">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-600 mb-2.5">
                Quick-try regional samples
              </p>
              <div className="flex flex-col gap-2">
                {activeDomain.samples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleSampleClick(sample)}
                    className="text-left p-3 rounded-xl border border-zinc-300 bg-white hover:border-[#18181B] hover:bg-[#FFFCEB] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                      {sample.label}
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#18181B] leading-snug">
                      “{sample.utterance}”
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-600">{sample.translation}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right column: Structured Output & Audio Reply */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border-[1.5px] border-[#DC2626] bg-[#FEF2F2] p-4 flex items-start gap-3 text-sm text-[#991B1B]"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Action could not be completed</p>
                  <p className="mt-0.5">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Spoken Assistant Reply Bar */}
            {lastSpokenReply && (
              <div className="rounded-xl border-[1.5px] border-[#18181B] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Volume2 className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                      Spoken Assistant Reply ({assistantLanguage.name}
                      {assistantLanguage.code !== 'en' ? ` · ${assistantLanguage.nativeLabel}` : ''})
                      {isTranslatingReply ? ' — Updating...' : ''}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#18181B] leading-relaxed">
                      {lastSpokenReply}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    isPlayingAudio ? stopAudioPlayback() : playVoiceReply(lastSpokenReply)
                  }
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border-[1.5px] border-[#18181B] bg-[#FFFCEB] hover:bg-[#18181B] hover:text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {isPlayingAudio ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop Audio</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play Voice Reply</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Track 01: Civic Services Output */}
            {activeDomainId === 'civic' && (
              <div className="rounded-xl border-[1.5px] border-[#18181B] bg-white p-5">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                  <h3 className="text-base font-extrabold text-[#18181B]">
                    Civic Grievance Tickets
                  </h3>
                  <span className="text-xs font-mono text-zinc-600 tabular-nums">
                    {civicTickets.length} filed
                  </span>
                </div>

                {civicTickets.length === 0 ? (
                  <p className="py-8 text-sm text-zinc-600 text-center">
                    Speak or tap a civic sample on the left to automatically file a structured
                    municipal ticket without filling a form.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {civicTickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="rounded-xl border border-zinc-300 bg-[#FFFCEB] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                            {ticket.id}
                          </span>
                          <span className="text-xs font-bold text-[#18181B]">
                            {ticket.department} · {ticket.urgency}
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-bold text-[#18181B]">
                          {ticket.englishSummary}
                        </p>
                        <p className="mt-1 text-xs text-zinc-700">
                          Location: {ticket.location} · Next: {ticket.nextStep}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Track 02: Healthcare Symptom Intake */}
            {activeDomainId === 'healthcare' && (
              <div className="rounded-xl border-[1.5px] border-[#18181B] bg-white p-5">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                  <h3 className="text-base font-extrabold text-[#18181B]">
                    Structured Clinical Intake
                  </h3>
                  <span className="text-xs text-zinc-600">Doctor-ready summary</span>
                </div>

                {!healthIntake ? (
                  <p className="py-8 text-sm text-zinc-600 text-center">
                    Describe symptoms in Tamil, Hindi, Telugu, or any language to generate a
                    triage-ready intake sheet for the clinic doctor.
                  </p>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-lg bg-[#FADCEB] p-3 border border-[#18181B]">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                          Triage Level
                        </p>
                        <p className="mt-1 text-sm font-extrabold text-[#18181B]">
                          {healthIntake.triageLevel}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#FFFCEB] p-3 border border-zinc-300">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                          Duration
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#18181B]">
                          {healthIntake.duration}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#FFFCEB] p-3 border border-zinc-300">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                          Chief Complaint
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#18181B]">
                          {healthIntake.chiefComplaint}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-zinc-200 p-3.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                        Clinician Notes
                      </p>
                      <p className="mt-1 text-sm text-[#18181B] leading-relaxed">
                        {healthIntake.doctorNotes}
                      </p>
                    </div>

                    <div className="rounded-lg border border-zinc-300 bg-[#FFFCEB] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                          Suggested Follow-Up Question
                        </p>
                        <p className="mt-1 text-sm font-medium text-[#18181B]">
                          {healthIntake.followUpQuestion}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInputText(healthIntake.followUpQuestion)}
                        className="px-3 py-1.5 rounded-lg border border-[#18181B] bg-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#18181B] hover:text-white transition-colors"
                      >
                        Reply to Question
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Track 03: Education Oral Quiz */}
            {activeDomainId === 'education' && (
              <div className="rounded-xl border-[1.5px] border-[#18181B] bg-white p-5">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                  <h3 className="text-base font-extrabold text-[#18181B]">
                    Spoken Oral Quiz
                  </h3>
                  <span className="text-xs font-mono font-bold text-[#1D4ED8] tabular-nums">
                    Score: {quizScore.correct} / {quizScore.total} ({quizScore.accuracyPct}%)
                  </span>
                </div>

                {!quizState ? (
                  <div className="py-8 text-center">
                    <p className="text-sm text-zinc-600">
                      Pick a sample quiz prompt or ask for a spoken question on any school subject.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        processTranscript(
                          `Ask one simple Class 7 science quiz question in ${activeLanguage.name} with 3 short options.`
                        )
                      }
                      className="mt-4 px-4 py-2 rounded-lg bg-[#DEE4FD] border-[1.5px] border-[#18181B] text-xs font-bold text-[#18181B] hover:bg-[#18181B] hover:text-white transition-colors cursor-pointer"
                    >
                      Start {activeLanguage.name} Oral Quiz
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                        {quizState.topic}
                      </p>
                      <p className="mt-1.5 text-lg font-extrabold text-[#18181B] leading-snug">
                        {quizState.questionText}
                      </p>
                      <p className="mt-1 text-xs font-serif italic text-zinc-600">
                        {quizState.questionTranslation}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {quizState.options.map((opt, idx) => {
                        const isPicked = selectedQuizOption === idx;
                        const isRight = idx === quizState.correctOptionIndex;
                        const revealed = selectedQuizOption !== null;
                        let styleClass =
                          'border-zinc-300 bg-white hover:border-[#18181B] text-[#18181B]';
                        if (revealed && isRight) {
                          styleClass =
                            'border-[#15803D] bg-[#DCFCE7] text-[#14532D] font-bold';
                        } else if (revealed && isPicked && !isRight) {
                          styleClass =
                            'border-[#DC2626] bg-[#FEE2E2] text-[#7F1D1D]';
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={revealed}
                            onClick={() => handleQuizOptionSelect(idx)}
                            className={`w-full text-left px-4 py-3 rounded-xl border-[1.5px] text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${styleClass}`}
                          >
                            <span>
                              <strong className="font-mono mr-2">
                                {String.fromCharCode(65 + idx)}.
                              </strong>
                              {opt}
                            </span>
                            {revealed && isRight && (
                              <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {selectedQuizOption !== null && (
                      <div className="rounded-xl bg-[#DEE4FD] border border-[#18181B] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs text-[#18181B] leading-relaxed">
                          <strong>Explanation:</strong> {quizState.explanation}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            processTranscript(
                              `Ask the next fresh school quiz question on ${quizState.topic} in ${activeLanguage.name}.`
                            )
                          }
                          className="px-3.5 py-2 rounded-lg bg-[#18181B] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#2563EB] transition-colors"
                        >
                          Next Question
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Track 04: Small Business Kirana Voice Khata */}
            {activeDomainId === 'small-business' && (
              <div className="rounded-xl border-[1.5px] border-[#18181B] bg-white p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200">
                  <div>
                    <h3 className="text-base font-extrabold text-[#18181B]">
                      Kirana Voice Khata Ledger
                    </h3>
                    <p className="text-xs text-zinc-600">
                      Every spoken sale or credit entry updates your daily register immediately.
                    </p>
                  </div>

                  {/* Segmented Filter */}
                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#FFFCEB] border border-zinc-300 self-start">
                    {(['all', 'cash', 'udhaar'] as const).map((filterKey) => (
                      <button
                        key={filterKey}
                        type="button"
                        onClick={() => setLedgerFilter(filterKey)}
                        className={`px-2.5 py-1 rounded text-xs font-bold capitalize transition-colors cursor-pointer ${
                          ledgerFilter === filterKey
                            ? 'bg-[#18181B] text-white'
                            : 'text-zinc-700 hover:text-[#18181B]'
                        }`}
                      >
                        {filterKey}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live KPI Strip */}
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#D5EFE3] p-3 border border-[#18181B]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-700">
                      Cash / UPI
                    </p>
                    <p
                      data-testid="kirana-cash-total"
                      className="mt-1 text-lg font-extrabold font-mono text-[#18181B] tabular-nums"
                    >
                      {formatINR(kiranaTotals.cashTotal)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FDE5D0] p-3 border border-[#18181B]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-700">
                      Pending Udhaar
                    </p>
                    <p
                      data-testid="kirana-udhaar-total"
                      className="mt-1 text-lg font-extrabold font-mono text-[#18181B] tabular-nums"
                    >
                      {formatINR(kiranaTotals.pendingUdhaar)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFFCEB] p-3 border border-zinc-300">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                      Total Volume
                    </p>
                    <p
                      data-testid="kirana-volume-total"
                      className="mt-1 text-lg font-extrabold font-mono text-[#18181B] tabular-nums"
                    >
                      {formatINR(kiranaTotals.totalVolume)}
                    </p>
                  </div>
                </div>

                {/* Ledger Rows */}
                <div className="mt-4 divide-y divide-zinc-200" data-testid="kirana-ledger-list">
                  {filteredLedger.map((entry) => (
                    <div
                      key={entry.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#18181B] truncate">
                            {entry.party}
                          </span>
                          <span aria-hidden="true" className="text-zinc-400">
                            ·
                          </span>
                          <span className="text-xs font-mono text-zinc-500 tabular-nums">
                            {entry.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-700 truncate">{entry.items}</p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-semibold text-zinc-600">
                          {entry.entryType === 'cash'
                            ? 'Cash Paid'
                            : entry.settled
                              ? 'Udhaar Settled'
                              : 'Udhaar Due'}
                        </span>
                        <span className="font-mono text-sm font-extrabold text-[#18181B] tabular-nums">
                          {formatINR(entry.amountInr)}
                        </span>
                        {entry.entryType === 'udhaar' && (
                          <button
                            type="button"
                            onClick={() =>
                              setLedgerEntries((prev) => toggleLedgerSettlement(prev, entry.id))
                            }
                            className="px-2.5 py-1 rounded border border-[#18181B] bg-[#FFFCEB] hover:bg-[#18181B] hover:text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {entry.settled ? 'Reopen' : 'Mark Paid'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Track 05: Everyday Access Large-Print Elder Cards */}
            {activeDomainId === 'everyday-access' && (
              <div className="rounded-xl border-[1.5px] border-[#18181B] bg-white p-5">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
                  <h3 className="text-base font-extrabold text-[#18181B]">
                    Hands-Free Elder Action Cards
                  </h3>
                  <span className="text-xs text-zinc-600">High-contrast large print</span>
                </div>

                {elderCards.length === 0 ? (
                  <p className="py-8 text-sm text-zinc-600 text-center">
                    Speak a medicine reminder, bill question, or call request to see a calm,
                    large-print confirmation card.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {elderCards.map((card) => (
                      <div
                        key={card.id}
                        className="rounded-xl border-2 border-[#18181B] bg-[#D5EFE3] p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                            {card.actionType}
                          </span>
                          <span className="text-xs font-mono font-bold text-[#18181B]">
                            {card.scheduleOrDue}
                          </span>
                        </div>
                        <h4 className="mt-2 text-xl font-extrabold text-[#18181B] leading-snug">
                          {card.headline}
                        </h4>
                        <p className="mt-2 text-base text-[#18181B] leading-relaxed">
                          {card.simpleDetails}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
