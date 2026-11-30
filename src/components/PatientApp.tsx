import { useEffect, useRef, useState } from 'react';
import {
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
import { detectLanguageFromText, UI_LANGUAGES, type UiLanguage } from '../i18n/translations';
import { getCurrentPosition, reverseGeocode } from '../lib/location';
import type {
  AcousticMetrics,
  ContextMode,
  DialectCode,
  Gender,
  GpsLocation,
  PatientProfile,
  TriageReport,
} from '../types';

interface PatientAppProps {
  onNewReport: (report: TriageReport) => void;
  latestPatientReport: TriageReport | null;
}

const PROFILE_KEY = 'praana_patient_profile';
const emptyProfile: PatientProfile = { name: '', age: 0, gender: '', mobile: '', email: '', address: '', emergencyContact: '', notes: '' };

const LANG_TO_DIALECT: Record<UiLanguage, DialectCode> = {
  en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN', bn: 'bn-IN', mr: 'mr-IN',
};

export function PatientApp({ onNewReport, latestPatientReport }: PatientAppProps) {
  const [contextMode, setContextMode] = useState<ContextMode>('rural');
  const [profile, setProfile] = useState<PatientProfile>(() => {
    try { return { ...emptyProfile, ...JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}') }; } catch { return emptyProfile; }
  });
  const [customText, setCustomText] = useState('');
  const [activeScenarioLabel, setActiveScenarioLabel] = useState<string | null>(null);
  const [showProfile, setShowProfile] = useState(true);
  const [gps, setGps] = useState<GpsLocation | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'ready' | 'error'>('idle');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const skipDetectRef = useRef(false);
  const [speechLangChoice, setSpeechLangChoice] = useState<UiLanguage | 'auto'>(() => {
    try { return (localStorage.getItem('praana_speech_lang') as UiLanguage | 'auto') || 'auto'; } catch { return 'auto'; }
  });
  const { t, lang, autoDetect, setLang, detectedLang, setDetectedLang } = useLanguage();

  useEffect(() => { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch {} }, [profile]);
  const updateProfile = (patch: Partial<PatientProfile>) => setProfile((p) => ({ ...p, ...patch }));

  const captureGps = async () => {
    setGpsStatus('locating'); setGpsError(null);
    try {
      const pos = await getCurrentPosition();
      const resolved = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
      setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude, address: resolved.displayName || resolved.address, landmark: resolved.address || '' });
      setGpsStatus('ready');
    } catch (e) {
      setGpsStatus('error');
      setGpsError(e instanceof GeolocationPositionError
        ? e.code === e.PERMISSION_DENIED ? 'Location permission denied. Allow GPS for accurate live location.' : 'Could not get GPS location. Please retry.'
        : 'Could not get GPS location.');
    }
  };

  useEffect(() => { captureGps(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const {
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
  } = useVoiceIntake();

  // Website language drives triage text + guidance; the microphone uses an
  // explicit speaking language (or follows the website language in Auto mode).
  const dialect: DialectCode = LANG_TO_DIALECT[lang] ?? 'en-IN';
  const speakingLang: UiLanguage = speechLangChoice === 'auto' ? lang : speechLangChoice;
  const speakingDialect: DialectCode = LANG_TO_DIALECT[speakingLang] ?? 'en-IN';
  const dialectCfg = DIALECTS[dialect];

  const chooseSpeechLang = (choice: UiLanguage | 'auto') => {
    setSpeechLangChoice(choice);
    try { localStorage.setItem('praana_speech_lang', choice); } catch {}
    if (choice !== 'auto') {
      setLang(choice);
      setDetectedLang(choice);
    }
    if (isListening) stopListening();
  };

  useEffect(() => {
    if (!autoDetect) return;
    if (skipDetectRef.current) {
      skipDetectRef.current = false;
      return;
    }
    const detected = detectLanguageFromText(finalTranscript);
    if (detected && detected !== lang) {
      setDetectedLang(detected);
      setLang(detected, true);
    }
  }, [finalTranscript, autoDetect, lang, setLang, setDetectedLang]);

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      setActiveScenarioLabel(null);
      startListening(speakingDialect);
    }
  };

  const handleSubmitTriage = async (
    overrideText?: string,
    overrideEnglish?: string,
    overrideAcoustics?: AcousticMetrics,
    overrideContext?: ContextMode,
    overrideProfile?: Partial<PatientProfile>
  ) => {
    const raw = (overrideText ?? transcript) || customText;
    if (!raw.trim()) return;
    const p = { ...profile, ...overrideProfile };
    if (!p.name.trim()) { setShowProfile(true); return; }

    // Detect the language actually used for THIS report (not a previous one).
    // Quick examples keep the currently selected language on purpose.
    const skipScenarioDetect = skipDetectRef.current;
    const detected = autoDetect && !skipScenarioDetect ? detectLanguageFromText(raw) : null;
    const effectiveLang: UiLanguage = detected ?? lang;
    const effectiveDialect = LANG_TO_DIALECT[effectiveLang] ?? 'en-IN';
    if (detected && detected !== lang) {
      setDetectedLang(detected);
      setLang(detected, true);
    }

    if (isListening) stopListening();

    let gpsLocation = gps;
    if (!gpsLocation) {
      try {
        const pos = await getCurrentPosition();
        const resolved = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        gpsLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude, address: resolved.displayName || resolved.address, landmark: resolved.address || '' };
        setGps(gpsLocation); setGpsStatus('ready');
      } catch { /* submit without fake GPS */ }
    }

    const report = runTriageEngine({
      patientName: p.name.trim(),
      age: p.age || 0,
      gender: p.gender,
      mobile: p.mobile.trim(),
      email: p.email.trim(),
      address: p.address.trim(),
      emergencyContact: p.emergencyContact.trim(),
      notes: p.notes.trim(),
      dialect: effectiveDialect,
      contextMode: overrideContext ?? contextMode,
      rawTranscript: raw.trim(),
      englishTranslation: overrideEnglish,
      acousticMetrics: overrideAcoustics ?? acousticMetrics,
      gpsLocation: gpsLocation ?? undefined,
      usedVoice: !!(overrideAcoustics || isListening || transcript.trim()),
    });

    onNewReport(report);
    // Guidance text and voice both come from the report's own language.
    speakGuidance(report.spokenGuidanceNative, report.dialect);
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
    const demoProfile: Partial<PatientProfile> =
      type === 'rural'
        ? { name: 'Ramesh Yadav', age: 38, gender: 'male', mobile: '98XXXX1122', address: 'Rampur, Bihar' }
        : type === 'urban'
          ? { name: 'Lakshmi Devi', age: 68, gender: 'female', mobile: '99XXXX3344', address: 'Indiranagar, Bengaluru' }
          : { name: 'Anita Sharma', age: 29, gender: 'female', mobile: '97XXXX5566', address: 'Local area' };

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
    setProfile((p) => ({ ...p, ...demoProfile }));
    skipDetectRef.current = true;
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

    void handleSubmitTriage(sample.native, sample.english, simAcoustics, mode, demoProfile);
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

      {/* Speaking language — the browser must be told which language to transcribe */}
      <div className="ds-subpanel p-3 space-y-2">
        <div className="text-xs font-semibold text-[var(--color-text-muted)]">
          Speaking language <span className="font-normal text-[var(--color-text-subtle)]">— choose the language you will speak</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => chooseSpeechLang('auto')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${speechLangChoice === 'auto' ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary-strong)]' : 'bg-white border-[var(--color-border)] text-[var(--color-text-muted)]'}`}
          >
            Auto (website)
          </button>
          {UI_LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => chooseSpeechLang(l.code)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${speechLangChoice === l.code ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-[var(--color-primary-strong)]' : 'bg-white border-[var(--color-border)] text-[var(--color-text-muted)]'}`}
            >
              {l.native}
            </button>
          ))}
        </div>
        <div className="text-[10px] text-[var(--color-text-subtle)]">
          The website and spoken guidance will follow the language detected from what you say.
        </div>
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

      {/* Patient profile */}
      <div className="ds-subpanel p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
          <div className="text-sm">
            <div className="font-semibold text-[var(--color-text)]">Live location</div>
            <div className="text-xs text-[var(--color-text-muted)]">
              {gpsStatus === 'locating' ? 'Capturing GPS…' : gps ? `${gps.address} (${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)})` : gpsError || 'GPS not captured. Accurate live location requires permission.'}
            </div>
          </div>
          <button type="button" onClick={captureGps} disabled={gpsStatus === 'locating'} className="shrink-0 px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-white text-xs font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-soft)] disabled:opacity-60">
            {gpsStatus === 'locating' ? 'Locating…' : gps ? 'Refresh GPS' : 'Use GPS'}
          </button>
        </div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-[var(--color-text)]">Patient information</div>
            <div className="text-xs text-[var(--color-text-muted)]">Add your details so the clinic can identify and contact you.</div>
          </div>
          <button type="button" onClick={() => setShowProfile((v) => !v)} className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
            {showProfile ? 'Hide' : 'Edit'}
          </button>
        </div>
        {showProfile && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs text-[var(--color-text-muted)]">Full name *
              <input value={profile.name} onChange={(e) => updateProfile({ name: e.target.value })} placeholder="Your full name" className="mt-1 w-full bg-white border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none" />
            </label>
            <label className="text-xs text-[var(--color-text-muted)]">Age
              <input type="number" min={0} max={120} value={profile.age || ''} onChange={(e) => updateProfile({ age: Number(e.target.value) || 0 })} placeholder="Age" className="mt-1 w-full bg-white border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none" />
            </label>
            <label className="text-xs text-[var(--color-text-muted)]">Gender
              <select value={profile.gender} onChange={(e) => updateProfile({ gender: e.target.value as Gender })} className="mt-1 w-full bg-white border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none">
                <option value="">Select</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </label>
            <label className="text-xs text-[var(--color-text-muted)]">Mobile number
              <input value={profile.mobile} onChange={(e) => updateProfile({ mobile: e.target.value })} placeholder="+91 XXXXX XXXXX" inputMode="tel" className="mt-1 w-full bg-white border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none" />
            </label>
            <label className="text-xs text-[var(--color-text-muted)]">Email (optional)
              <input value={profile.email} onChange={(e) => updateProfile({ email: e.target.value })} placeholder="name@example.com" inputMode="email" className="mt-1 w-full bg-white border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none" />
            </label>
            <label className="text-xs text-[var(--color-text-muted)]">Emergency contact
              <input value={profile.emergencyContact} onChange={(e) => updateProfile({ emergencyContact: e.target.value })} placeholder="Name / phone" className="mt-1 w-full bg-white border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none" />
            </label>
            <label className="text-xs text-[var(--color-text-muted)] sm:col-span-2">Address / area
              <input value={profile.address} onChange={(e) => updateProfile({ address: e.target.value })} placeholder="Village, city, landmark" className="mt-1 w-full bg-white border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none" />
            </label>
            <label className="text-xs text-[var(--color-text-muted)] sm:col-span-2">Medical notes (optional)
              <textarea value={profile.notes} onChange={(e) => updateProfile({ notes: e.target.value })} rows={2} placeholder="Allergies, conditions, medications..." className="mt-1 w-full bg-white border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-text)] focus:outline-none" />
            </label>
          </div>
        )}
        {!showProfile && profile.name && (
          <div className="text-xs text-[var(--color-text-muted)]">{profile.name}{profile.age ? `, ${profile.age}y` : ''}{profile.mobile ? ` • ${profile.mobile}` : ''}{profile.address ? ` • ${profile.address}` : ''}</div>
        )}
      </div>

      {/* Transcript / Fallback Input */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--color-text-muted)]">
          <span className="font-medium">{t('patient.captured')}</span>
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

      {/* Care result & spoken guidance */}
      {latestPatientReport && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elev)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {latestPatientReport.triageLevel === 'CRITICAL' ? (
                <ShieldAlert className="w-5 h-5 text-[var(--color-critical)]" />
              ) : latestPatientReport.triageLevel === 'URGENT' ? (
                <AlertTriangle className="w-5 h-5 text-[var(--color-urgent)]" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-[var(--color-routine)]" />
              )}
              <span className={`text-sm font-bold tracking-wide ${
                latestPatientReport.triageLevel === 'CRITICAL' ? 'text-[var(--color-critical)]'
                : latestPatientReport.triageLevel === 'URGENT' ? 'text-[var(--color-urgent)]'
                : 'text-[var(--color-routine)]'
              }`}>
                {latestPatientReport.triageLevel === 'CRITICAL' ? 'Emergency' : latestPatientReport.triageLevel === 'URGENT' ? 'Urgent' : 'Normal'} {t('patient.priority')}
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
