import type { DomainId } from './voiceDomains';

export interface KiranaLedgerEntry {
  id: string;
  party: string;
  items: string;
  entryType: 'cash' | 'udhaar';
  amountInr: number;
  settled: boolean;
  timestamp: string;
  languageCode: string;
}

export interface KiranaTotals {
  cashTotal: number;
  pendingUdhaar: number;
  settledUdhaar: number;
  totalVolume: number;
  entryCount: number;
}

export interface IdeaSubmissionInput {
  builderName: string;
  email: string;
  domainId: DomainId | '';
  language: string;
  pitch: string;
}

export interface IdeaSubmission extends IdeaSubmissionInput {
  id: string;
  domainId: DomainId;
  createdAt: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof IdeaSubmissionInput, string>>;
}

export const INITIAL_KIRANA_LEDGER: KiranaLedgerEntry[] = [
  {
    id: 'k-101',
    party: 'Suresh Verma',
    items: '5 kg Basmati rice, 1 kg Toor dal',
    entryType: 'udhaar',
    amountInr: 640,
    settled: false,
    timestamp: '09:15 AM',
    languageCode: 'hi',
  },
  {
    id: 'k-102',
    party: 'Walk-in Counter',
    items: '4 packets Milk, 1 Bread loaf',
    entryType: 'cash',
    amountInr: 165,
    settled: true,
    timestamp: '10:02 AM',
    languageCode: 'kn',
  },
  {
    id: 'k-103',
    party: 'Meena Sharma',
    items: '2 L Cooking oil, 500 g Sugar',
    entryType: 'udhaar',
    amountInr: 345,
    settled: true,
    timestamp: '11:20 AM',
    languageCode: 'hi',
  },
];

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function calculateKiranaTotals(entries: KiranaLedgerEntry[]): KiranaTotals {
  let cashTotal = 0;
  let pendingUdhaar = 0;
  let settledUdhaar = 0;

  for (const entry of entries) {
    const amt = Number.isFinite(entry.amountInr) ? Math.max(0, entry.amountInr) : 0;
    if (entry.entryType === 'cash') {
      cashTotal += amt;
    } else if (entry.settled) {
      settledUdhaar += amt;
    } else {
      pendingUdhaar += amt;
    }
  }

  return {
    cashTotal,
    pendingUdhaar,
    settledUdhaar,
    totalVolume: cashTotal + pendingUdhaar + settledUdhaar,
    entryCount: entries.length,
  };
}

export function toggleLedgerSettlement(
  entries: KiranaLedgerEntry[],
  id: string
): KiranaLedgerEntry[] {
  return entries.map((entry) =>
    entry.id === id && entry.entryType === 'udhaar'
      ? { ...entry, settled: !entry.settled }
      : entry
  );
}

export function normalizeQuizScore(
  correct: number,
  total: number
): { correct: number; total: number; accuracyPct: number } {
  const safeTotal = Math.max(0, Math.floor(total));
  const safeCorrect = Math.min(safeTotal, Math.max(0, Math.floor(correct)));
  const accuracyPct = safeTotal === 0 ? 0 : Math.round((safeCorrect / safeTotal) * 100);
  return { correct: safeCorrect, total: safeTotal, accuracyPct };
}

export function buildCivicTicketId(sequenceNumber: number, departmentCode: string): string {
  const cleanCode =
    departmentCode
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 3) || 'CIV';
  const padded = String(Math.max(1, Math.floor(sequenceNumber))).padStart(4, '0');
  return `GRV-${cleanCode}-${padded}`;
}

export function validateIdeaSubmission(input: IdeaSubmissionInput): ValidationResult {
  const errors: Partial<Record<keyof IdeaSubmissionInput, string>> = {};

  if (!input.builderName.trim() || input.builderName.trim().length < 2) {
    errors.builderName = 'Enter your full name or team name (at least 2 characters).';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.email.trim() || !emailPattern.test(input.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }

  if (!input.domainId) {
    errors.domainId = 'Select one of the five voice tracks.';
  }

  if (!input.language.trim()) {
    errors.language = 'Select a primary Indian language.';
  }

  if (!input.pitch.trim() || input.pitch.trim().length < 15) {
    errors.pitch = 'Describe the voice workflow in at least 15 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function parseGeminiJsonSafe<T>(rawText: string | undefined): T | null {
  if (!rawText) return null;
  const trimmed = rawText.trim();
  const stripped = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();
  try {
    return JSON.parse(stripped) as T;
  } catch {
    return null;
  }
}

export function computeWaveformBars(
  frequencyData: Uint8Array,
  barCount: number = 28
): number[] {
  const safeCount = Math.max(4, Math.floor(barCount));
  if (frequencyData.length === 0) {
    return Array.from({ length: safeCount }, () => 0.08);
  }

  // Focus on lower ~70% of FFT spectrum where human voice energy lives
  const usableBins = Math.max(safeCount, Math.floor(frequencyData.length * 0.7));
  const step = usableBins / safeCount;
  const bars: number[] = [];

  for (let i = 0; i < safeCount; i++) {
    const start = Math.floor(i * step);
    const end = Math.min(frequencyData.length, Math.max(start + 1, Math.floor((i + 1) * step)));
    let sum = 0;
    for (let j = start; j < end; j++) {
      sum += frequencyData[j] ?? 0;
    }
    const avg = sum / Math.max(1, end - start);
    const normalized = Math.min(1, Math.max(0.08, avg / 210));
    bars.push(Number(normalized.toFixed(3)));
  }

  return bars;
}

export function computeInputLevelPct(timeDomainData: Uint8Array): number {
  if (timeDomainData.length === 0) return 0;
  let sumSquares = 0;
  for (let i = 0; i < timeDomainData.length; i++) {
    const centered = ((timeDomainData[i] ?? 128) - 128) / 128;
    sumSquares += centered * centered;
  }
  const rms = Math.sqrt(sumSquares / timeDomainData.length);
  // Scale typical speech RMS (~0.02 - 0.35) cleanly to 0 - 100
  return Math.min(100, Math.max(0, Math.round(rms * 280)));
}

export function formatRecordingDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

