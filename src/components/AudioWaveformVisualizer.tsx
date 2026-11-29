import { useEffect, useRef, useState } from 'react';
import {
  computeInputLevelPct,
  computeWaveformBars,
  formatRecordingDuration,
} from '../lib/voiceLogic';

interface AudioWaveformVisualizerProps {
  analyser: AnalyserNode | null;
  isRecording: boolean;
  isTranscribing: boolean;
  elapsedSeconds: number;
}

const BAR_COUNT = 28;

export function AudioWaveformVisualizer({
  analyser,
  isRecording,
  isTranscribing,
  elapsedSeconds,
}: AudioWaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inputLevelPct, setInputLevelPct] = useState<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawBars = (bars: number[], active: boolean) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(180, Math.round(rect.width));
      const height = Math.max(44, Math.round(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const gap = 4;
      const totalGap = gap * (bars.length - 1);
      const barWidth = Math.max(2, (width - totalGap) / bars.length);
      const maxBarHeight = height - 8;
      const centerY = height / 2;

      for (let i = 0; i < bars.length; i++) {
        const ratio = bars[i] ?? 0.08;
        const barH = Math.max(4, ratio * maxBarHeight);
        const x = i * (barWidth + gap);
        const y = centerY - barH / 2;

        ctx.fillStyle = active
          ? ratio > 0.45
            ? '#2563EB'
            : '#18181B'
          : '#A1A1AA';

        const radius = Math.min(barWidth / 2, 3);
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, radius);
        ctx.fill();
      }
    };

    if (!isRecording || !analyser) {
      setInputLevelPct(0);
      const idleBars = Array.from({ length: BAR_COUNT }, () => 0.08);
      drawBars(idleBars, false);
      return;
    }

    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const timeData = new Uint8Array(analyser.fftSize);
    let rafId = 0;
    let frameCount = 0;

    const renderFrame = () => {
      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);

      const bars = computeWaveformBars(freqData, BAR_COUNT);
      drawBars(bars, true);

      // Update numeric readout ~6 times/sec to avoid excessive React re-renders
      frameCount += 1;
      if (frameCount % 10 === 0) {
        setInputLevelPct(computeInputLevelPct(timeData));
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [analyser, isRecording]);

  return (
    <div
      data-testid="voice-waveform"
      data-recording={isRecording ? 'true' : 'false'}
      data-level={inputLevelPct}
      aria-label={
        isRecording
          ? `Live microphone waveform active, input level ${inputLevelPct}%`
          : isTranscribing
            ? 'Transcribing recorded audio'
            : 'Microphone waveform idle'
      }
      className={`rounded-xl border-[1.5px] px-3.5 py-2.5 transition-colors ${
        isRecording
          ? 'border-[#18181B] bg-[#FFFCEB]'
          : 'border-zinc-300 bg-white'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-700">
          {isRecording
            ? 'Live Mic Input'
            : isTranscribing
              ? 'Transcribing Audio'
              : 'Mic Waveform'}
        </span>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-zinc-700">
          {isRecording && (
            <span data-testid="voice-waveform-level" className="text-[#1D4ED8] font-bold">
              Level {inputLevelPct}%
            </span>
          )}
          <span data-testid="voice-waveform-timer">
            {formatRecordingDuration(elapsedSeconds)}
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full h-11 block"
      />
    </div>
  );
}
