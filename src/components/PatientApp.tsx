import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  HeartPulse,
  Languages,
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
import { DIALECTS } from '../data/dialects';
import { runTriageEngine } from '../engine/triageEngine';
import { useVoiceIntake } from '../hooks/useVoiceIntake';
import { useLanguage } from '../i18n/LanguageContext';
import { detectLanguageFromText, UI_LANGUAGES } from '../i18n/translations';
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
  const { t, lang, autoDetect, setLang, detectedLang, setDetectedLang } = useLanguage();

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

  useEffect(() => {
    if (!autoDetect) return;
    const detected = detectLanguageFromText(transcript);
    if (detected) {
      setDetectedLang(detected);
      if (detected !== lang) setLang(detected);
      const map: Record<string, DialectCode> = { en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN', kn: 'kn-IN', te: 'te-IN', bn: 'bn-IN', mr: 'mr-IN' };
      setDialect(map[detected]);
    }
  }, [transcript, autoDetect, lang, setLang, setDetectedLang]);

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
    <section aria-label={t('patient.title')} className="ds-panel flex flex-col gap-5 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-soft)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-primary)]">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--color-text)] leading-tight tracking-tight">
              {t('patient.title')}
            </h2>
            <p className="text-sm text-[var(--color-text-muted)]">
              {t('patient.subtitle')}
            </p>
          </div>
        </div>

        {/* Context Toggle */}
        <div className="flex items-center bg-[var(--color-surface-soft)] p-1 rounded-xl border border-[var(--color-border)]" role="group" aria-label="Care context">
          <button
            type="button"
            onClick={() => setContextMode('rural')}
            aria-pressed={contextMode === 'rural'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
              contextMode === 'rural'
                ? 'bg-white text-[var(--color-primary-strong)] shadow-sm border border-[var(--color-border)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            <Trees className="w-4 h-4" />
            {t('patient.rural')}
          </button>
          <button
            type="button"
            onClick={() => setContextMode('urban')}
            aria-pressed={contextMode === 'urban'}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
              contextMode === 'urban'
                ? 'bg-white text-[var(--color-primary-strong)] shadow-sm border border-[var(--color-border)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            <Building2 className="w-4 h-4" />
            {t('patient.urban')}
          </button>
        </div>
      </div>

      {/* One-Click Scenario Demos */}
      <div className="ds-subpanel p-4">
        <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-text-subtle)] mb-3">
          {t('patient.scenarios')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button onClick={() => launchScenario('rural')} className="text-left p-3 rounded-xl bg-white hover:bg-[var(--color-surface-soft)] border border-[var(--color-border)] transition">
            <div className="flex items-center gap-2 text-[var(--color-urgent)] font-semibold text-sm"><Wind className="w-4 h-4" />{t('patient.s1t')}</div>
            <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-relaxed">{t('patient.s1d')}</p>
          </button>
          <button onClick={() => launchScenario('urban')} className="text-left p-3 rounded-xl bg-white hover:bg-[var(--color-surface-soft)] border border-[var(--color-border)] transition">
            <div className="flex items-center gap-2 text-[var(--color-critical)] font-semibold text-sm"><HeartPulse className="w-4 h-4" />{t('patient.s2t')}</div>
            <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-relaxed">{t('patient.s2d')}</p>
          </button>
          <button onClick={() => launchScenario('routine')} className="text-left p-3 rounded-xl bg-white hover:bg-[var(--color-surface-soft)] border border-[var(--color-border)] transition">
            <div className="flex items-center gap-2 text-[var(--color-routine)] font-semibold text-sm"><CheckCircle2 className="w-4 h-4" />{t('patient.s3t')}</div>
            <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-relaxed">{t('patient.s3d')}</p>
          </button>
        </div>
      </div>

      {/* Voice status - dialects hidden, auto-detected or chosen in settings */}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--color-surface-soft)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
          <Languages className="w-4 h-4 text-[var(--color-primary)]" />
          {t('patient.detectedLang')}: <span className="font-semibold text-[var(--color-text)]">{UI_LANGUAGES.find(l => l.code === (detectedLang ?? lang))?.native ?? 'English'}</span>
        </span>
        <span className="text-xs text-[var(--color-text-subtle)]">{autoDetect ? 'Auto voice detection on' : 'Set language in Settings'}</span>
      </div>

      {/* Voice Orb & Live Acoustic Analyzer */}
      <div className="relative flex flex-col items-center justify-center ds-subpanel rounded-2xl p-6 overflow-hidden bg-[var(--color-bg-elev)]">
        {activeScenarioLabel && (
          <span className="mb-3 px-3 py-1 rounded-full text-xs font-medium bg-[var(--color-primary-soft)] text-[var(--color-primary-strong)] border border-[var(--color-border)]">
            {activeScenarioLabel}
          </span>
        )}

        <div className="relative flex items-center justify-center my-2">
          {isListening && (
            <span className="absolute w-28 h-28 rounded-full bg-[var(--color-critical)]/15 animate-pulse-ring" />
          )}
          <button
            onClick={handleToggleMic}
            aria-label={isListening ? t('patient.stop') : t('patient.tapSpeak')}
            className={`relative z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center gap-1 font-semibold shadow-sm transition active:scale-[0.98] ${
              isListening
                ? 'bg-[var(--color-critical)] hover:opacity-95 text-white'
                : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-strong)] text-white'
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="w-7 h-7" />
                <span className="text-[11px]">{t('patient.stop')}</span>
              </>
            ) : (
              <>
                <Mic className="w-7 h-7" />
                <span className="text-[11px]">{t('patient.tapSpeak')}</span>
              </>
            )}
          </button>
        </div>

        <p className="text-sm text-[var(--color-text-muted)] text-center mt-2">
          {isListening ? t('patient.listening') : t('patient.speakNaturally')}
        </p>

        {/* Live Waveform */}
        <div className="flex items-end justify-center gap-1 h-10 mt-4 w-full max-w-xs" aria-hidden="true">
          {waveform.map((h, i) => (
            <div
              key={i}
              style={{ height: `${isListening ? h : 6}px` }}
              className={`w-1.5 rounded-full transition-all duration-75 ${
                acousticMetrics.distressDetected
                  ? 'bg-[var(--color-critical)]/70'
                  : isListening
                    ? 'bg-[var(--color-primary)]/70'
                    : 'bg-[var(--color-border-strong)]'
              }`}
            />
          ))}
        </div>

        {/* Acoustic Biomarkers */}
        <div className="w-full grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-[var(--color-border)] text-center">
          <div className="bg-[var(--color-surface-soft)] border border-[var(--color-border)] rounded-xl p-3">
            <div className="text-[11px] text-[var(--color-text-muted)]">{t('patient.breath')}</div>
            <div className={`text-base font-bold ${acousticMetrics.breathlessnessScore > 55 ? 'text-[var(--color-critical)]' : 'text-[var(--color-routine)]'}`}>
              {acousticMetrics.breathlessnessScore}%
            </div>
          </div>
          <div className="bg-[var(--color-surface-soft)] border border-[var(--color-border)] rounded-xl p-3">
            <div className="text-[11px] text-[var(--color-text-muted)]">{t('patient.cough')}</div>
            <div className={`text-base font-bold ${acousticMetrics.coughBurstCount >= 2 ? 'text-[var(--color-urgent)]' : 'text-[var(--color-text)]'}`}>
              {acousticMetrics.coughBurstCount}
            </div>
          </div>
          <div className="bg-[var(--color-surface-soft)] border border-[var(--color-border)] rounded-xl p-3">
            <div className="text-[11px] text-[var(--color-text-muted)]">{t('patient.strain')}</div>
            <div className={`text-base font-bold ${acousticMetrics.vocalStrain > 60 ? 'text-[var(--color-critical)]' : 'text-[var(--color-text)]'}`}>
              {acousticMetrics.vocalStrain}%
            </div>
          </div>
        </div>

        {micError && (
          <p className="mt-3 text-sm text-[var(--color-urgent)] text-center">{micError}</p>
        )}
      </div>

      {/* Transcript / Fallback Input */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--color-text-muted)]">
          <span className="font-medium">{t('patient.captured')}</span>
          <div className="flex items-center gap-2 text-xs text-[var(--color-text-subtle)]">
            <input
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              aria-label="Patient name"
              className="w-36 bg-white border border-[var(--color-border)] rounded-lg px-2.5 py-1.5 text-[var(--color-text)] focus:outline-none"
            />
            <input
              type="number"
              min={1}
              max={120}
              value={age}
              onChange={(e) => setAge(Number(e.target.value) || 0)}
              aria-label="Patient age"
              className="w-16 bg-white border border-[var(--color-border)] rounded-lg px-2.5 py-1.5 text-[var(--color-text)] focus:outline-none"
            />
            <span>yrs</span>
          </div>
        </div>
        <div className="flex gap-3">
          <textarea
            rows={3}
            value={activeText}
            onChange={(e) => {
              setTranscript(e.target.value);
              setCustomText(e.target.value);
            }}
            placeholder={t('patient.placeholder')}
            className="flex-1 bg-white border border-[var(--color-border)] rounded-xl px-3 py-3 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] focus:outline-none"
          />
          <button
            onClick={() => handleSubmitTriage()}
            disabled={!activeText.trim()}
            className="px-5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-strong)] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm flex flex-col items-center justify-center gap-1.5 transition min-w-[96px]"
          >
            <Send className="w-4 h-4" />
            {t('patient.triage')}
          </button>
        </div>
      </div>

      {/* Patient Triage Result & Spoken Guidance */}
      {latestPatientReport && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elev)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {latestPatientReport.triageLevel === 'CRITICAL' ? (
                <ShieldAlert className="w-5 h-5 text-[var(--color-critical)]" />
              ) : latestPatientReport.triageLevel === 'URGENT' ? (
                <AlertTriangle className="w-5 h-5 text-[var(--color-urgent)]" />
              ) : (
                <Activity className="w-5 h-5 text-[var(--color-routine)]" />
              )}
              <span className={`text-sm font-bold tracking-wide ${
                latestPatientReport.triageLevel === 'CRITICAL' ? 'text-[var(--color-critical)]'
                : latestPatientReport.triageLevel === 'URGENT' ? 'text-[var(--color-urgent)]'
                : 'text-[var(--color-routine)]'
              }`}>
                {latestPatientReport.triageLevel} {t('patient.priority')}
              </span>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[var(--color-surface-soft)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
              {t('patient.clinicStatus')} <span className="uppercase text-[var(--color-primary)]">{latestPatientReport.status}</span>
            </span>
          </div>

          <div className="ds-subpanel p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-info)]">
                <Volume2 className="w-4 h-4" />
                {t('patient.guidance')}
              </div>
              <button
                onClick={() => isSpeaking ? stopSpeaking() : speakGuidance(latestPatientReport.spokenGuidanceNative, latestPatientReport.dialect)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-info-soft)] text-[var(--color-info)] text-xs font-semibold hover:opacity-90 transition"
              >
                {isSpeaking ? <><Square className="w-3 h-3" /> {t('patient.stopAudio')}</> : <><Play className="w-3 h-3" /> {t('patient.play')}</>}
              </button>
            </div>
            <p className="text-sm font-medium text-[var(--color-text)] leading-relaxed">{latestPatientReport.spokenGuidanceNative}</p>
            <p className="text-sm text-[var(--color-text-muted)] italic">{latestPatientReport.spokenGuidanceEnglish}</p>
            <ul className="space-y-2 pt-1">
              {latestPatientReport.guidanceSteps.map((step, idx) => (
                <li key={idx} className="text-sm text-[var(--color-text-muted)] flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-white border border-[var(--color-border)] text-[var(--color-text-subtle)] flex items-center justify-center text-[11px] shrink-0 mt-0.5">{idx + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="ds-subpanel p-3">
              <div className="text-[var(--color-text-muted)] flex items-center gap-1.5 font-medium"><PhoneCall className="w-4 h-4 text-[var(--color-primary)]" />{t('patient.routedTo')}</div>
              <div className="text-[var(--color-text)] font-semibold mt-1">{latestPatientReport.routingTarget}</div>
              {latestPatientReport.etaMinutes > 0 && <div className="text-[var(--color-primary)] text-xs mt-1">{t('patient.eta')}: ~{latestPatientReport.etaMinutes} {t('patient.mins')} • {t('patient.presynced')}</div>}
            </div>
            {latestPatientReport.gpsLocation && (
              <div className="ds-subpanel p-3">
                <div className="text-[var(--color-text-muted)] flex items-center gap-1.5 font-medium"><MapPin className="w-4 h-4 text-[var(--color-critical)]" />{t('patient.gps')}</div>
                <div className="text-[var(--color-text)] font-semibold mt-1 truncate">{latestPatientReport.gpsLocation.address}</div>
                <div className="text-[var(--color-text-subtle)] text-xs mt-1">{latestPatientReport.gpsLocation.lat.toFixed(4)}, {latestPatientReport.gpsLocation.lng.toFixed(4)}</div>
              </div>
            )}
            <div className="ds-subpanel p-3">
              <div className="text-[var(--color-text-muted)] flex items-center gap-1.5 font-medium"><Clock className="w-4 h-4 text-[var(--color-info)]" />{t('patient.followup')}</div>
              <div className="text-[var(--color-text)] font-semibold mt-1">{latestPatientReport.followUp.scheduledAt}</div>
              <div className="text-[var(--color-text-subtle)] text-xs mt-1">{latestPatientReport.followUp.channel}</div>
            </div>
          </div>

          {latestPatientReport.responderNote && (
            <div className="bg-[var(--color-primary-soft)] border border-[var(--color-border)] rounded-xl px-3 py-2.5 text-sm text-[var(--color-text-muted)]">
              <span className="font-semibold text-[var(--color-text)]">{t('patient.clinicUpdate')}</span> {latestPatientReport.responderNote}
            </div>
          )}
          <p className="text-xs text-[var(--color-text-subtle)] text-center">{t('patient.disclaimer')}</p>
        </div>
      )}
    </section>
  );
}
