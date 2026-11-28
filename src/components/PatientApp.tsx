import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  HeartPulse,
  MapPin,
  Mic,
  MicOff,
  PhoneCall,
  Play,
  Radio,
  Send,
  ShieldAlert,
  Square,
  Trees,
  Building2,
  Volume2,
  Wind,
} from 'lucide-react';
import { DIALECT_LIST, DIALECTS } from '../data/dialects';
import { runTriageEngine } from '../engine/triageEngine';
import { useVoiceIntake } from '../hooks/useVoiceIntake';
import type {
  AcousticMetrics,
  ContextMode,
  DialectCode,
  TriageReport,
} from '../types';

interface PatientAppProps {
  onNewReport: (report: TriageReport) => void;
  latestPatientReport: TriageReport | null;
}

export function PatientApp({ onNewReport, latestPatientReport }: PatientAppProps) {
  const [dialect, setDialect] = useState<DialectCode>('hi-IN');
  const [contextMode, setContextMode] = useState<ContextMode>('rural');
  const [patientName, setPatientName] = useState('Ramesh Kumar');
  const [age, setAge] = useState(42);
  const [customText, setCustomText] = useState('');
  const [activeScenarioLabel, setActiveScenarioLabel] = useState<string | null>(null);

  const {
    isListening,
    transcript,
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
  } = useVoiceIntake();

  const dialectCfg = DIALECTS[dialect];

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      setActiveScenarioLabel(null);
      startListening(dialect);
    }
  };

  const handleSubmitTriage = (
    overrideText?: string,
    overrideEnglish?: string,
    overrideAcoustics?: AcousticMetrics,
    overrideContext?: ContextMode,
    overrideName?: string,
    overrideAge?: number
  ) => {
    const raw = (overrideText ?? transcript) || customText;
    if (!raw.trim()) return;

    if (isListening) stopListening();

    const report = runTriageEngine({
      patientName: overrideName ?? patientName,
      age: overrideAge ?? age,
      dialect,
      contextMode: overrideContext ?? contextMode,
      rawTranscript: raw.trim(),
      englishTranslation: overrideEnglish,
      acousticMetrics: overrideAcoustics ?? acousticMetrics,
    });

    onNewReport(report);
    speakGuidance(report.spokenGuidanceNative, dialect);
  };

  const launchScenario = (type: 'rural' | 'urban' | 'routine') => {
    stopSpeaking();
    const sample =
      type === 'rural'
        ? dialectCfg.samples.ruralRespiratory
        : type === 'urban'
          ? dialectCfg.samples.urbanCardiac
          : dialectCfg.samples.routineFever;

    const mode: ContextMode = type === 'urban' ? 'urban' : 'rural';
    const pName =
      type === 'rural'
        ? 'Ramesh Yadav (Farm Laborer)'
        : type === 'urban'
          ? 'Smt. Lakshmi Devi (Senior Citizen)'
          : 'Anita Sharma';
    const pAge = type === 'rural' ? 38 : type === 'urban' ? 68 : 29;

    const simAcoustics: AcousticMetrics =
      type === 'rural'
        ? {
            breathlessnessScore: 82,
            coughBurstCount: 4,
            vocalStrain: 74,
            cadenceWpm: 68,
            distressDetected: true,
            cues: ['Shortness of Breath', 'Severe Coughing Bursts', 'Elevated Respiratory Cadence'],
          }
        : type === 'urban'
          ? {
              breathlessnessScore: 76,
              coughBurstCount: 0,
              vocalStrain: 84,
              cadenceWpm: 62,
              distressDetected: true,
              cues: ['Vocal Strain / Pain Cadence', 'Shallow Rapid Breathing'],
            }
          : {
              breathlessnessScore: 14,
              coughBurstCount: 0,
              vocalStrain: 16,
              cadenceWpm: 118,
              distressDetected: false,
              cues: [],
            };

    setContextMode(mode);
    setPatientName(pName);
    setAge(pAge);
    setTranscript(sample.native);
    setCustomText(sample.native);
    setAcousticMetrics(simAcoustics);
    setActiveScenarioLabel(
      type === 'rural'
        ? 'Scenario 1: Rural Respiratory Distress'
        : type === 'urban'
          ? 'Scenario 2: Urban Cardiac Emergency'
          : 'Scenario 3: Routine Home Care'
    );

    handleSubmitTriage(
      sample.native,
      sample.english,
      simAcoustics,
      mode,
      pName,
      pAge
    );
  };

  const activeText = transcript || customText;

  return (
    <div className="flex flex-col gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">
              Patient Voice App
            </h2>
            <p className="text-xs text-slate-400">
              Zero-menu vernacular voice intake &amp; spoken guidance
            </p>
          </div>
        </div>

        {/* Context Toggle */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setContextMode('rural')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
              contextMode === 'rural'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trees className="w-3.5 h-3.5" />
            Rural PHC
          </button>
          <button
            onClick={() => setContextMode('urban')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
              contextMode === 'urban'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Urban EMS
          </button>
        </div>
      </div>

      {/* One-Click Scenario Demos */}
      <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Instant Scenario Prototypes (Click to Simulate End-to-End)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            onClick={() => launchScenario('rural')}
            className="text-left p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition group"
          >
            <div className="flex items-center gap-1.5 text-amber-400 font-semibold text-xs">
              <Wind className="w-3.5 h-3.5" />
              1. Rural Laborer
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
              Sudden breathing difficulty &rarr; PHC + SMS Alert
            </p>
          </button>

          <button
            onClick={() => launchScenario('urban')}
            className="text-left p-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition group"
          >
            <div className="flex items-center gap-1.5 text-rose-400 font-semibold text-xs">
              <HeartPulse className="w-3.5 h-3.5" />
              2. Urban Elderly
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
              Chest pain &amp; tightness &rarr; 108 EMS + Live GPS
            </p>
          </button>

          <button
            onClick={() => launchScenario('routine')}
            className="text-left p-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 transition group"
          >
            <div className="flex items-center gap-1.5 text-emerald-400 font-semibold text-xs">
              <CheckCircle2 className="w-3.5 h-3.5" />
              3. Routine Fever
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
              Mild fever &rarr; Home care + 24h Voice Follow-up
            </p>
          </button>
        </div>
      </div>

      {/* Dialect Selector */}
      <div>
        <div className="text-xs font-medium text-slate-400 mb-1.5">
          Select Patient Dialect (Vernacular Voice Input &amp; Output)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DIALECT_LIST.map((d) => (
            <button
              key={d.code}
              onClick={() => setDialect(d.code)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                dialect === d.code
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              <span>{d.nativeName}</span>
              <span className="ml-1 text-[10px] opacity-75">({d.label})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Voice Orb & Live Acoustic Analyzer */}
      <div className="relative flex flex-col items-center justify-center bg-slate-950 border border-slate-800 rounded-2xl p-5 overflow-hidden">
        {activeScenarioLabel && (
          <span className="mb-2 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            {activeScenarioLabel}
          </span>
        )}

        <div className="relative flex items-center justify-center my-2">
          {isListening && (
            <span className="absolute w-28 h-28 rounded-full bg-rose-500/30 animate-pulse-ring" />
          )}
          <button
            onClick={handleToggleMic}
            className={`relative z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center gap-1 font-semibold shadow-xl transition-transform active:scale-95 ${
              isListening
                ? 'bg-rose-600 hover:bg-rose-500 text-white ring-4 ring-rose-500/30'
                : 'bg-gradient-to-br from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white ring-4 ring-emerald-500/20'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-7 h-7" />
                <span className="text-[11px]">Stop</span>
              </>
            ) : (
              <>
                <Mic className="w-7 h-7" />
                <span className="text-[11px]">Tap to Speak</span>
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-slate-400 text-center mt-1">
          {isListening
            ? `Listening in ${dialectCfg.label} (${dialectCfg.nativeName}) — analyzing speech & acoustic distress...`
            : `Speak naturally in ${dialectCfg.nativeName}. No reading or menus required.`}
        </p>

        {/* Live Waveform */}
        <div className="flex items-end justify-center gap-1 h-10 mt-3 w-full max-w-xs">
          {waveform.map((h, i) => (
            <div
              key={i}
              style={{ height: `${isListening ? h : 6}px` }}
              className={`w-1.5 rounded-full transition-all duration-75 ${
                acousticMetrics.distressDetected
                  ? 'bg-rose-400'
                  : isListening
                    ? 'bg-emerald-400'
                    : 'bg-slate-800'
              }`}
            />
          ))}
        </div>

        {/* Acoustic Biomarkers */}
        <div className="w-full grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-800/80 text-center">
          <div className="bg-slate-900/80 rounded-lg p-2">
            <div className="text-[10px] text-slate-400">Breathlessness</div>
            <div
              className={`text-sm font-bold ${
                acousticMetrics.breathlessnessScore > 55
                  ? 'text-rose-400'
                  : 'text-emerald-400'
              }`}
            >
              {acousticMetrics.breathlessnessScore}%
            </div>
          </div>
          <div className="bg-slate-900/80 rounded-lg p-2">
            <div className="text-[10px] text-slate-400">Cough Bursts</div>
            <div
              className={`text-sm font-bold ${
                acousticMetrics.coughBurstCount >= 2
                  ? 'text-amber-400'
                  : 'text-slate-200'
              }`}
            >
              {acousticMetrics.coughBurstCount}
            </div>
          </div>
          <div className="bg-slate-900/80 rounded-lg p-2">
            <div className="text-[10px] text-slate-400">Vocal Strain</div>
            <div
              className={`text-sm font-bold ${
                acousticMetrics.vocalStrain > 60 ? 'text-rose-400' : 'text-slate-200'
              }`}
            >
              {acousticMetrics.vocalStrain}%
            </div>
          </div>
        </div>

        {micError && (
          <p className="mt-2 text-[11px] text-amber-400 text-center">{micError}</p>
        )}
      </div>

      {/* Transcript / Fallback Input */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>Captured Vernacular Speech / Custom Input</span>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <input
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              aria-label="Patient name"
              className="w-32 bg-slate-950 border border-slate-800 rounded-md px-1.5 py-0.5 text-slate-200 focus:outline-none focus:border-emerald-500"
            />
            <input
              type="number"
              min={1}
              max={120}
              value={age}
              onChange={(e) => setAge(Number(e.target.value) || 0)}
              aria-label="Patient age"
              className="w-14 bg-slate-950 border border-slate-800 rounded-md px-1.5 py-0.5 text-slate-200 focus:outline-none focus:border-emerald-500"
            />
            <span>yrs</span>
          </div>
        </div>
        <div className="flex gap-2">
          <textarea
            rows={2}
            value={activeText}
            onChange={(e) => {
              setTranscript(e.target.value);
              setCustomText(e.target.value);
            }}
            placeholder={`Speak or type symptoms in ${dialectCfg.label} or English...`}
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
          />
          <button
            onClick={() => handleSubmitTriage()}
            disabled={!activeText.trim()}
            className="px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs flex flex-col items-center justify-center gap-1 transition"
          >
            <Send className="w-4 h-4" />
            Triage
          </button>
        </div>
      </div>

      {/* Patient Triage Result & Spoken Guidance */}
      {latestPatientReport && (
        <div
          className={`rounded-2xl border p-4 space-y-3 transition-all ${
            latestPatientReport.triageLevel === 'CRITICAL'
              ? 'bg-rose-950/40 border-rose-500/50'
              : latestPatientReport.triageLevel === 'URGENT'
                ? 'bg-amber-950/40 border-amber-500/50'
                : 'bg-emerald-950/40 border-emerald-500/40'
          }`}
        >
          {/* Urgency Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {latestPatientReport.triageLevel === 'CRITICAL' ? (
                <ShieldAlert className="w-5 h-5 text-rose-400" />
              ) : latestPatientReport.triageLevel === 'URGENT' ? (
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              ) : (
                <Activity className="w-5 h-5 text-emerald-400" />
              )}
              <span
                className={`text-sm font-bold tracking-wide ${
                  latestPatientReport.triageLevel === 'CRITICAL'
                    ? 'text-rose-300'
                    : latestPatientReport.triageLevel === 'URGENT'
                      ? 'text-amber-300'
                      : 'text-emerald-300'
                }`}
              >
                {latestPatientReport.triageLevel} PRIORITY
              </span>
            </div>

            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-900/90 border border-slate-700 text-slate-200">
              Clinic Status:{' '}
              <span className="uppercase text-emerald-400">
                {latestPatientReport.status}
              </span>
            </span>
          </div>

          {/* Spoken Audio Guidance */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                <Volume2 className="w-4 h-4" />
                Spoken Audio Guidance ({latestPatientReport.dialectLabel})
              </div>
              <button
                onClick={() =>
                  isSpeaking
                    ? stopSpeaking()
                    : speakGuidance(
                        latestPatientReport.spokenGuidanceNative,
                        latestPatientReport.dialect
                      )
                }
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium transition"
              >
                {isSpeaking ? (
                  <>
                    <Square className="w-3 h-3" /> Stop Audio
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" /> Play Voice
                  </>
                )}
              </button>
            </div>
            <p className="text-sm font-medium text-white leading-relaxed">
              {latestPatientReport.spokenGuidanceNative}
            </p>
            <p className="text-xs text-slate-400 italic">
              {latestPatientReport.spokenGuidanceEnglish}
            </p>
            <ul className="space-y-1 pt-1">
              {latestPatientReport.guidanceSteps.map((step, idx) => (
                <li
                  key={idx}
                  className="text-xs text-slate-200 flex items-start gap-2"
                >
                  <span className="w-4 h-4 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Routing & Live GPS / Follow-Up */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
              <div className="text-slate-400 flex items-center gap-1 font-medium">
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                Routed To
              </div>
              <div className="text-slate-100 font-semibold mt-0.5">
                {latestPatientReport.routingTarget}
              </div>
              {latestPatientReport.etaMinutes > 0 && (
                <div className="text-emerald-400 text-[11px] mt-0.5">
                  ETA: ~{latestPatientReport.etaMinutes} mins • Pre-synced
                </div>
              )}
            </div>

            {latestPatientReport.gpsLocation && (
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
                <div className="text-slate-400 flex items-center gap-1 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-rose-400" />
                  Live GPS Transmitted
                </div>
                <div className="text-slate-100 font-semibold mt-0.5 truncate">
                  {latestPatientReport.gpsLocation.address}
                </div>
                <div className="text-rose-300 text-[11px] mt-0.5">
                  {latestPatientReport.gpsLocation.lat.toFixed(4)},{' '}
                  {latestPatientReport.gpsLocation.lng.toFixed(4)}
                </div>
              </div>
            )}

            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
              <div className="text-slate-400 flex items-center gap-1 font-medium">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                Automated Follow-Up
              </div>
              <div className="text-slate-100 font-semibold mt-0.5">
                {latestPatientReport.followUp.scheduledAt}
              </div>
              <div className="text-sky-300 text-[11px] mt-0.5">
                {latestPatientReport.followUp.channel}
              </div>
            </div>
          </div>

          {latestPatientReport.responderNote && (
            <div className="bg-emerald-500/15 border border-emerald-500/30 rounded-xl px-3 py-2 text-xs text-emerald-200">
              <span className="font-semibold">Clinic Update:</span>{' '}
              {latestPatientReport.responderNote}
            </div>
          )}

          <p className="text-[10px] text-slate-400 text-center">
            Clinical Disclaimer: Automated triage &amp; urgency stratification only. Does not constitute a formal medical diagnosis.
          </p>
        </div>
      )}
    </div>
  );
}
