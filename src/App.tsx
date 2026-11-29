import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Columns2,
  Hospital,
  MapPinned,
  Mic,
  Moon,
  Pill,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { PatientApp } from './components/PatientApp';
import { ClinicDashboard } from './components/ClinicDashboard';
import { NearbyHospitals } from './components/NearbyHospitals';
import { MedicineAccess } from './components/MedicineAccess';
import { runTriageEngine } from './engine/triageEngine';
import { CONTEXT_ANCHORS, FACILITIES } from './data/facilities';
import { useLanguage } from './i18n/LanguageContext';
import { UI_LANGUAGES } from './i18n/translations';
import type { CaseStatus, Facility, MedicineOrder, SmsLogEntry, TriageReport } from './types';

type ViewMode = 'split' | 'patient' | 'clinic' | 'hospitals' | 'medicines';
type ThemeMode = 'dark' | 'light';

const INITIAL_REPORT = runTriageEngine({
  patientName: 'Mahesh Gowda (Village Resident)',
  age: 46,
  dialect: 'kn-IN',
  contextMode: 'rural',
  rawTranscript:
    'ಸಾರ್, ಹೊಲದಲ್ಲಿ ಕೆಲಸ ಮಾಡುವಾಗ ಇದ್ದಕ್ಕಿದ್ದಂತೆ ಉಸಿರಾಡಲು ಕಷ್ಟವಾಗುತ್ತಿದೆ ಮತ್ತು ಜೋರಾಗಿ ಕೆಮ್ಮು ಬರುತ್ತಿದೆ.',
  englishTranslation:
    'Sir, while working in the farm I suddenly have difficulty breathing and severe coughing.',
  acousticMetrics: {
    breathlessnessScore: 78,
    coughBurstCount: 3,
    vocalStrain: 69,
    cadenceWpm: 72,
    distressDetected: true,
    cues: ['Shortness of Breath', 'Acoustic Cough Bursts'],
  },
});

const INITIAL_SMS: SmsLogEntry = {
  id: 'sms-init-1',
  timestamp: INITIAL_REPORT.timestamp,
  recipient: 'Rampur PHC (+91-98XXX-11204)',
  message: INITIAL_REPORT.smsMessage,
  gatewayStatus: 'DELIVERED',
};

export function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [reports, setReports] = useState<TriageReport[]>([INITIAL_REPORT]);
  const [latestPatientReport, setLatestPatientReport] =
    useState<TriageReport | null>(null);
  const [smsLogs, setSmsLogs] = useState<SmsLogEntry[]>([INITIAL_SMS]);
  const [medicineOrders, setMedicineOrders] = useState<MedicineOrder[]>([]);
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try { return (localStorage.getItem('praana_theme') as ThemeMode) || 'light'; } catch { return 'light'; }
  });
  const { t, lang, setLang, autoDetect, setAutoDetect } = useLanguage();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('praana_theme', theme); } catch {}
  }, [theme]);

  const handleNewReport = (report: TriageReport) => {
    setReports((prev) => [report, ...prev]);
    setLatestPatientReport(report);

    const newSms: SmsLogEntry = {
      id: `sms-${Date.now()}`,
      timestamp: report.timestamp,
      recipient:
        report.triageLevel === 'CRITICAL'
          ? '108 EMS Dispatch (+91-108)'
          : report.contextMode === 'rural'
            ? 'Rampur PHC (+91-98XXX-11204)'
            : 'City Urgent Care (+91-80XXX-44100)',
      message: report.smsMessage,
      gatewayStatus: 'DELIVERED',
    };
    setSmsLogs((prev) => [newSms, ...prev]);
  };

  const handleUpdateStatus = (
    id: string,
    status: CaseStatus,
    note?: string
  ) => {
    setReports((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status, responderNote: note ?? r.responderNote } : r
      )
    );
    setLatestPatientReport((prev) =>
      prev && prev.id === id
        ? { ...prev, status, responderNote: note ?? prev.responderNote }
        : prev
    );
  };

  const handleRouteFacility = (
    facility: Facility,
    distanceKm: number,
    etaMin: number
  ) => {
    const targetReport = latestPatientReport ?? reports[0] ?? null;
    const routingTarget = `${facility.name} — ${facility.type}`;
    const responderNote = `Patient self-routed via Nearby Care finder to ${facility.name} (${distanceKm.toFixed(
      1
    )} km, ~${etaMin} min). Pre-arrival triage summary pushed to facility.`;

    if (targetReport) {
      setReports((prev) =>
        prev.map((r) =>
          r.id === targetReport.id
            ? {
                ...r,
                routingTarget,
                etaMinutes: etaMin,
                status: 'incoming',
                responderNote,
              }
            : r
        )
      );
      setLatestPatientReport((prev) =>
        prev && prev.id === targetReport.id
          ? {
              ...prev,
              routingTarget,
              etaMinutes: etaMin,
              status: 'incoming',
              responderNote,
            }
          : prev
      );
    }

    setSmsLogs((prev) => [
      {
        id: `sms-route-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        recipient: `${facility.name} (${facility.phone})`,
        message: `[PRAANA-ROUTE] ${
          targetReport ? `${targetReport.patientName} (${targetReport.age}y)` : 'Walk-in patient'
        } routed to ${facility.type} ${facility.name}. ETA ${etaMin} min (${distanceKm.toFixed(
          1
        )} km). Triage summary synced.`,
        gatewayStatus: 'DELIVERED',
      },
      ...prev,
    ]);
  };

  const handleMedicineOrder = (order: MedicineOrder) => {
    setMedicineOrders((prev) => [order, ...prev]);
    setSmsLogs((prev) => [
      {
        id: `sms-med-${Date.now()}`,
        timestamp: order.timestamp,
        recipient: `${order.facilityName}`,
        message: `[PRAANA-MED] ${order.patientName} requested ${order.items.length} item(s) (${order.deliveryMode}) from ${order.facilityName}. Total ₹${order.totalInr}. ETA ${order.etaMin} min.`,
        gatewayStatus: 'DELIVERED',
      },
      ...prev,
    ]);
  };

  const activeContext = latestPatientReport?.contextMode ?? 'rural';
  const patientPos = useMemo(() => {
    const anchor = CONTEXT_ANCHORS[activeContext];
    return { lat: anchor.lat + 0.0018, lng: anchor.lng - 0.0012 };
  }, [activeContext]);

  const navItems: { id: ViewMode; label: string; icon: typeof Columns2 }[] = [
    { id: 'split', label: t('nav.split'), icon: Columns2 },
    { id: 'patient', label: t('nav.patient'), icon: Mic },
    { id: 'clinic', label: t('nav.clinic'), icon: Hospital },
    { id: 'hospitals', label: t('nav.nearby'), icon: MapPinned },
    { id: 'medicines', label: t('nav.medicines'), icon: Pill },
  ];

  return (
    <div className="ds-shell min-h-screen text-[var(--color-text)] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--color-primary)] focus:text-white focus:font-semibold"
      >
        Skip to content
      </a>

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-bg-elev)]/95 backdrop-blur supports-[backdrop-filter]:bg-[var(--color-bg-elev)]/90">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
          <div className="py-3 flex items-center justify-between gap-3 border-b border-[var(--color-border)]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] flex items-center justify-center text-white shrink-0 shadow-sm">
                <ShieldCheck className="w-5 h-5" strokeWidth={2.4} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-xl font-bold tracking-tight text-[var(--color-text)]">PRAANA</h1>
                  <span className="ds-chip text-[var(--color-primary)] border-[var(--color-border)] bg-[var(--color-primary-soft)]">Care coordination</span>
                </div>
                <p className="text-sm text-[var(--color-text-muted)] truncate max-w-[70ch]">{t('app.tag')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTheme((v) => (v === 'dark' ? 'light' : 'dark'))}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elev)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-soft)] text-sm font-medium transition"
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elev)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-soft)] text-sm font-medium transition"
                aria-label={t('nav.settings')}
                aria-haspopup="dialog"
              >
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">{t('nav.settings')}</span>
              </button>
            </div>
          </div>
          <nav aria-label="Primary" className="flex items-center gap-1 overflow-x-auto py-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setViewMode(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition border ${
                    active
                      ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary-strong)] border-transparent'
                      : 'text-[var(--color-text-muted)] border-transparent hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-text)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="ds-panel w-full max-w-lg p-5 sm:p-6 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 id="settings-title" className="text-lg font-semibold text-[var(--color-text)] flex items-center gap-2 font-display">
                <span className="w-9 h-9 rounded-lg bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center">
                  <Settings className="w-4 h-4" />
                </span>
                {t('settings.title')}
              </h3>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="p-2 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-soft)]"
                aria-label={t('settings.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-5">
              <div>
                <div className="text-sm font-semibold text-[var(--color-text)]">{t('settings.language')}</div>
                <p className="text-sm text-[var(--color-text-muted)] mt-0.5 mb-3">{t('settings.languageHint')}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="radiogroup" aria-label={t('settings.language')}>
                  {UI_LANGUAGES.map((l) => {
                    const active = lang === l.code;
                    return (
                      <button
                        key={l.code}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setLang(l.code)}
                        className={`px-3 py-2.5 rounded-xl text-sm border transition text-left ${
                          active
                            ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/25 text-[var(--color-primary-strong)]'
                            : 'bg-white border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-soft)]'
                        }`}
                      >
                        <div className="font-medium">{l.native}</div>
                        <div className="text-[11px] text-[var(--color-text-subtle)]">{l.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <label className="flex items-start gap-3 bg-[var(--color-surface-soft)] border border-[var(--color-border)] rounded-xl p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoDetect}
                  onChange={(e) => setAutoDetect(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[var(--color-primary)]"
                />
                <div>
                  <div className="text-sm font-semibold text-[var(--color-text)]">{t('settings.autoDetect')}</div>
                  <div className="text-sm text-[var(--color-text-muted)] mt-0.5 leading-relaxed">{t('settings.autoDetectHint')}</div>
                </div>
              </label>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-4 py-2.5 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-strong)] text-white text-sm font-semibold transition"
              >
                {t('settings.close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main id="main-content" className="flex-1 max-w-[1400px] w-full mx-auto p-4 sm:p-6 lg:p-8">
        <section aria-label="PRAANA workflow" className="mb-6">
          <div className="ds-panel p-5 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-5">
              <div>
                <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[var(--color-primary)] mb-2">Voice-first care support</p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--color-text)] tracking-tight max-w-3xl">
                  Simple triage and care routing for everyday healthcare
                </h2>
                <p className="text-sm sm:text-base text-[var(--color-text-muted)] mt-2 max-w-3xl leading-relaxed">
                  PRAANA captures symptoms in local language, highlights distress signals, and prepares a clear summary for clinics, pharmacies, and emergency routing. It supports decisions and does not replace a medical diagnosis.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 text-xs text-[var(--color-text-muted)] px-3 py-2 rounded-lg bg-[var(--color-surface-soft)] border border-[var(--color-border)]">
                <span className="w-2 h-2 rounded-full bg-[var(--color-routine)]" />
                Demo environment
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {[
                { icon: Mic, label: t('pipeline.voice'), detail: t('pipeline.voiceD') },
                { icon: Activity, label: t('pipeline.analysis'), detail: t('pipeline.analysisD') },
                { icon: ShieldAlert, label: t('pipeline.triage'), detail: t('pipeline.triageD') },
                { icon: Hospital, label: t('pipeline.routing'), detail: t('pipeline.routingD') },
              ].map((stage, idx) => (
                <div key={stage.label} className="ds-subpanel p-4 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                    <stage.icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[var(--color-text-subtle)] mb-0.5">Step {idx + 1}</div>
                    <div className="text-sm font-semibold text-[var(--color-text)] leading-tight">{stage.label}</div>
                    <div className="text-xs text-[var(--color-text-muted)] mt-1">{stage.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div
          className={`grid gap-6 ${
            viewMode === 'split'
              ? 'grid-cols-1 xl:grid-cols-12'
              : 'grid-cols-1 max-w-6xl mx-auto'
          }`}
        >
          {(viewMode === 'split' || viewMode === 'patient') && (
            <div className={viewMode === 'split' ? 'xl:col-span-5' : ''}>
              <PatientApp
                onNewReport={handleNewReport}
                latestPatientReport={latestPatientReport}
              />
            </div>
          )}

          {(viewMode === 'split' || viewMode === 'clinic') && (
            <div className={viewMode === 'split' ? 'xl:col-span-7' : ''}>
              <ClinicDashboard
                reports={reports}
                smsLogs={smsLogs}
                onUpdateStatus={handleUpdateStatus}
              />
            </div>
          )}

          {viewMode === 'hospitals' && (
            <div>
              <NearbyHospitals
                onRoute={handleRouteFacility}
                onOpenMedicines={(facilityId) => {
                  if (facilityId) setSelectedPharmacyId(facilityId);
                  setViewMode('medicines');
                }}
              />
            </div>
          )}

          {viewMode === 'medicines' && (
            <div>
              <MedicineAccess
                facilities={FACILITIES}
                patientPos={patientPos}
                contextMode={activeContext}
                patientName={latestPatientReport?.patientName ?? 'Patient'}
                onOrderPlaced={handleMedicineOrder}
                orders={medicineOrders}
                initialPharmacyId={selectedPharmacyId}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
