import { useMemo, useState } from 'react';
import {
  Activity,
  Columns2,
  Hospital,
  MapPinned,
  Mic,
  Pill,
  Settings,
  ShieldAlert,
  ShieldCheck,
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
  const { t, lang, setLang, autoDetect, setAutoDetect } = useLanguage();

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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-sky-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white">
                  PRAANA
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  PROTOTYPE v1.0
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {t('app.tag')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
          {/* View Mode Switcher */}
          <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800 overflow-x-auto">
            <button
              onClick={() => setViewMode('split')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'split'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              {t('nav.split')}
            </button>
            <button
              onClick={() => setViewMode('patient')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'patient'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              {t('nav.patient')}
            </button>
            <button
              onClick={() => setViewMode('clinic')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'clinic'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Hospital className="w-3.5 h-3.5" />
              {t('nav.clinic')}
            </button>
            <button
              onClick={() => setViewMode('hospitals')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'hospitals'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MapPinned className="w-3.5 h-3.5" />
              {t('nav.nearby')}
            </button>
            <button
              onClick={() => setViewMode('medicines')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                viewMode === 'medicines'
                  ? 'bg-violet-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Pill className="w-3.5 h-3.5" />
              {t('nav.medicines')}
            </button>
          </div>
          <button
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 text-xs font-semibold transition"
            aria-label={t('nav.settings')}
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">{t('nav.settings')}</span>
          </button>
          </div>
        </div>
      </header>

      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-emerald-400" /> {t('settings.title')}
              </h3>
              <button onClick={() => setShowSettings(false)} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-200">{t('settings.language')}</div>
                <p className="text-[11px] text-slate-400 mb-2">{t('settings.languageHint')}</p>
                <div className="grid grid-cols-2 gap-2">
                  {UI_LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => setLang(l.code)}
                      className={`px-3 py-2 rounded-xl text-xs font-medium border transition text-left ${
                        lang === l.code
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div>{l.native}</div>
                      <div className="text-[10px] opacity-70">{l.label}</div>
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-start gap-3 bg-slate-950/70 border border-slate-800 rounded-xl p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoDetect}
                  onChange={(e) => setAutoDetect(e.target.checked)}
                  className="mt-0.5 accent-emerald-500"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-200">{t('settings.autoDetect')}</div>
                  <div className="text-[11px] text-slate-400">{t('settings.autoDetectHint')}</div>
                </div>
              </label>
            </div>
            <div className="mt-4 flex justify-end">
              <button onClick={() => setShowSettings(false)} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                {t('settings.close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 sm:p-6">
        {/* Pipeline Strip */}
        <div className="mb-5 flex items-stretch gap-2 overflow-x-auto pb-1">
          {[
            { icon: Mic, label: t('pipeline.voice'), detail: t('pipeline.voiceD') },
            { icon: Activity, label: t('pipeline.analysis'), detail: t('pipeline.analysisD') },
            { icon: ShieldAlert, label: t('pipeline.triage'), detail: t('pipeline.triageD') },
            { icon: Hospital, label: t('pipeline.routing'), detail: t('pipeline.routingD') },
          ].map((stage, idx) => (
            <div key={stage.label} className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-2.5 bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2">
                <stage.icon className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="text-[11px] font-semibold text-slate-100 leading-tight">
                    {stage.label}
                  </div>
                  <div className="text-[10px] text-slate-500">{stage.detail}</div>
                </div>
              </div>
              {idx < 3 && <span className="text-slate-700 text-sm">→</span>}
            </div>
          ))}
        </div>

        <div
          className={`grid gap-6 ${
            viewMode === 'split'
              ? 'grid-cols-1 xl:grid-cols-12'
              : 'grid-cols-1 max-w-5xl mx-auto'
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
