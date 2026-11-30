import { useCallback, useEffect, useRef, useState } from 'react';
import type { AcousticMetrics, DialectCode } from '../types';

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function useVoiceIntake() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [waveform, setWaveform] = useState<number[]>(new Array(24).fill(8));
  const [micError, setMicError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [acousticMetrics, setAcousticMetrics] = useState<AcousticMetrics>({
    breathlessnessScore: 15,
    coughBurstCount: 0,
    vocalStrain: 18,
    cadenceWpm: 115,
    distressDetected: false,
    cues: [],
  });

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const peakSpikesRef = useRef<number>(0);

  const stopAudioMonitor = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setWaveform(new Array(24).fill(8));
  }, []);

  const stopListening = useCallback(() => {
    setIsListening(false);
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    stopAudioMonitor();
  }, [stopAudioMonitor]);

  const startListening = useCallback(
    async (speechLang: string) => {
      setMicError(null);
      setTranscript('');
      setFinalTranscript('');
      peakSpikesRef.current = 0;

      // Start Web Audio API analyser for real-time acoustic distress cues
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(dataArray);
          const bars: number[] = [];
          let sum = 0;
          let highFreqSum = 0;
          for (let i = 0; i < 24; i++) {
            const val = dataArray[i] ?? 0;
            sum += val;
            if (i > 12) highFreqSum += val;
            bars.push(Math.max(8, Math.round((val / 255) * 64)));
          }
          setWaveform(bars);

          const avgEnergy = sum / 24;
          const highRatio = highFreqSum / Math.max(1, sum);

          if (avgEnergy > 95) {
            peakSpikesRef.current += 1;
          }

          const breathlessness = Math.min(96, Math.round(avgEnergy * 0.75 + highRatio * 45));
          const strain = Math.min(95, Math.round(highRatio * 120 + avgEnergy * 0.35));
          const coughs = Math.floor(peakSpikesRef.current / 18);
          const distress = breathlessness > 58 || coughs >= 2 || strain > 65;

          const cues: string[] = [];
          if (breathlessness > 58) cues.push('Elevated Respiratory Cadence');
          if (coughs >= 2) cues.push('Acoustic Cough Bursts');
          if (strain > 65) cues.push('Vocal Strain / Gasping');

          setAcousticMetrics({
            breathlessnessScore: breathlessness,
            coughBurstCount: coughs,
            vocalStrain: strain,
            cadenceWpm: distress ? 74 : 118,
            distressDetected: distress,
            cues,
          });

          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch {
        setMicError(
          'Microphone access unavailable or blocked. You can still type symptoms or use the One-Click Scenario Demos below.'
        );
        return;
      }

      // Start Web Speech API recognition
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

      if (!SpeechRec) {
        setMicError('Speech recognition is not supported in this browser. Use Chrome/Edge, or type your symptoms instead.');
        stopAudioMonitor();
        return;
      }

      {
        const rec = new SpeechRec();
        // Use the language the patient is actually speaking (derived from the
        // selected/detected UI language). Never hard-code a dialect here.
        rec.lang = speechLang || navigator.language || 'en-IN';
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event) => {
          let final = '';
          let interim = '';
          for (let i = 0; i < event.results.length; i++) {
            const part = event.results[i][0].transcript + ' ';
            if (event.results[i].isFinal) final += part;
            else interim += part;
          }
          setTranscript((final + interim).trim());
          // Only final results drive language detection so the UI never flips
          // mid-sentence while the patient is still speaking.
          if (final.trim()) setFinalTranscript(final.trim());
        };
        rec.onerror = () => {
          // Keep audio monitor running even if speech API errors
        };
        rec.onend = () => {
          setIsListening(false);
          stopAudioMonitor();
        };
        recognitionRef.current = rec;
        try {
          rec.start();
        } catch {
          // ignore
        }
      }

      setIsListening(true);
    },
    [stopAudioMonitor]
  );

  const speakGuidance = useCallback((text: string, lang: DialectCode) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 0.92;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utter);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    isListening,
    transcript,
    finalTranscript,
    setTranscript,
    waveform,
    micError,
    acousticMetrics,
    setAcousticMetrics,
    isSpeaking,
    startListening,
    stopListening,
    speakGuidance,
    stopSpeaking,
  };
}
