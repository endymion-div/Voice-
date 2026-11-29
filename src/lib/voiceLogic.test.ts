import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_KIRANA_LEDGER,
  buildCivicTicketId,
  calculateKiranaTotals,
  computeInputLevelPct,
  computeWaveformBars,
  formatINR,
  formatRecordingDuration,
  normalizeQuizScore,
  parseGeminiJsonSafe,
  toggleLedgerSettlement,
  validateIdeaSubmission,
} from './voiceLogic';

test('formatINR formats Indian rupee currency accurately', () => {
  assert.equal(formatINR(265), '₹265');
  assert.equal(formatINR(12450), '₹12,450');
  assert.equal(formatINR(-40), '₹0');
});

test('calculateKiranaTotals computes cash, pending udhaar, and settled totals', () => {
  const totals = calculateKiranaTotals(INITIAL_KIRANA_LEDGER);
  assert.equal(totals.cashTotal, 165);
  assert.equal(totals.pendingUdhaar, 640);
  assert.equal(totals.settledUdhaar, 345);
  assert.equal(totals.totalVolume, 1150);
  assert.equal(totals.entryCount, 3);
});

test('toggleLedgerSettlement toggles udhaar entries without mutating cash entries', () => {
  const updated = toggleLedgerSettlement(INITIAL_KIRANA_LEDGER, 'k-101');
  const totals = calculateKiranaTotals(updated);
  assert.equal(totals.pendingUdhaar, 0);
  assert.equal(totals.settledUdhaar, 985);

  const unchangedCash = toggleLedgerSettlement(updated, 'k-102');
  assert.equal(unchangedCash[1]?.settled, true);
});

test('normalizeQuizScore clamps bounds and computes accuracy', () => {
  assert.deepEqual(normalizeQuizScore(0, 0), {
    correct: 0,
    total: 0,
    accuracyPct: 0,
  });
  assert.deepEqual(normalizeQuizScore(3, 4), {
    correct: 3,
    total: 4,
    accuracyPct: 75,
  });
  assert.deepEqual(normalizeQuizScore(8, 5), {
    correct: 5,
    total: 5,
    accuracyPct: 100,
  });
});

test('buildCivicTicketId builds deterministic ticket codes', () => {
  assert.equal(buildCivicTicketId(7, 'water'), 'GRV-WAT-0007');
  assert.equal(buildCivicTicketId(42, ''), 'GRV-CIV-0042');
});

test('validateIdeaSubmission catches invalid inputs and accepts valid submissions', () => {
  const invalid = validateIdeaSubmission({
    builderName: 'A',
    email: 'not-an-email',
    domainId: '',
    language: '',
    pitch: 'Too short',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.builderName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.domainId);
  assert.ok(invalid.errors.language);
  assert.ok(invalid.errors.pitch);

  const valid = validateIdeaSubmission({
    builderName: 'Ananya Rao',
    email: 'ananya@example.com',
    domainId: 'small-business',
    language: 'Kannada',
    pitch: 'Voice bookkeeping assistant for neighborhood kirana stores in Kannada.',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('parseGeminiJsonSafe strips code fences and parses JSON safely', () => {
  const parsed = parseGeminiJsonSafe<{ amount: number }>('```json\n{"amount": 240}\n```');
  assert.deepEqual(parsed, { amount: 240 });
  assert.equal(parseGeminiJsonSafe('not json'), null);
});

test('computeWaveformBars normalizes frequency bins and handles empty arrays', () => {
  const idleBars = computeWaveformBars(new Uint8Array(0), 12);
  assert.equal(idleBars.length, 12);
  assert.ok(idleBars.every((v) => v === 0.08));

  const loudBins = new Uint8Array(64).fill(210);
  const loudBars = computeWaveformBars(loudBins, 16);
  assert.equal(loudBars.length, 16);
  assert.ok(loudBars.every((v) => v === 1));
});

test('computeInputLevelPct computes 0 for silence and scales active speech', () => {
  const silence = new Uint8Array(64).fill(128);
  assert.equal(computeInputLevelPct(silence), 0);

  const active = new Uint8Array(64).map((_, i) => (i % 2 === 0 ? 180 : 76));
  const level = computeInputLevelPct(active);
  assert.ok(level > 50 && level <= 100);
});

test('formatRecordingDuration formats seconds as MM:SS', () => {
  assert.equal(formatRecordingDuration(0), '00:00');
  assert.equal(formatRecordingDuration(9), '00:09');
  assert.equal(formatRecordingDuration(75), '01:15');
});

