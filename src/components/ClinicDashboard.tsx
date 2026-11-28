import { useEffect, useState } from 'react';
import {
  Activity,
  Ambulance,
  CheckCircle,
  Clock,
  Hospital,
  MapPin,
  MessageSquareText,
  RadioTower,
  ShieldAlert,
  Stethoscope,
  Volume2,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { CaseStatus, SmsLogEntry, TriageReport } from '../types';

interface ClinicDashboardProps {
  reports: TriageReport[];
  smsLogs: SmsLogEntry[];
  onUpdateStatus: (id: string, status: CaseStatus, note?: string) => void;
}

export function ClinicDashboard({
  reports,
  smsLogs,
  onUpdateStatus,
}: ClinicDashboardProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { t } = useLanguage();
  const newestId = reports[0]?.id;
  const newestIsCritical = reports[0]?.triageLevel === 'CRITICAL';

  useEffect(() => {
    if (newestIsCritical && newestId) setSelectedId(newestId);
  }, [newestId, newestIsCritical]);

  const sortedReports = [...reports].sort((a, b) => {
    const order = { CRITICAL: 0, URGENT: 1, ROUTINE: 2 };
    return order[a.triageLevel] - order[b.triageLevel];
  });

  const activeReport =
    sortedReports.find((r) => r.id === selectedId) ?? sortedReports[0] ?? null;

  const criticalCount = reports.filter((r) => r.triageLevel === 'CRITICAL').length;
  const urgentCount = reports.filter((r) => r.triageLevel === 'URGENT').length;

  return (
    <div className="flex flex-col gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Hospital className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">
              {t('nav.clinic')}
            </h2>
            <p className="text-xs text-slate-400">
              {t('pipeline.routingD')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold">
            {criticalCount} Critical
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold">
            {urgentCount} Urgent
          </span>
        </div>
      </div>

      {/* Incoming Triage Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Incoming Pre-Arrival Queue ({sortedReports.length})
          </div>
          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {sortedReports.map((r) => {
              const isSelected = activeReport?.id === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className={`w-full text-left p-3 rounded-xl border transition ${
                    isSelected
                      ? 'bg-slate-800/90 border-sky-500/60 shadow-lg'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">
                      {r.patientName}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.triageLevel === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : r.triageLevel === 'URGENT'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {r.triageLevel} • {r.riskScore}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                    <span>
                      {r.dialectLabel} • {r.contextMode.toUpperCase()}
                    </span>
                    <span>{r.timestamp}</span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1.5 line-clamp-1">
                    {r.symptoms.map((s) => s.label).join(', ')}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Pre-Arrival Report */}
        <div className="lg:col-span-7">
          {activeReport ? (
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">
                      {activeReport.patientName} ({activeReport.age}y)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      #{activeReport.id}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Routed to:{' '}
                    <span className="text-sky-300 font-medium">
                      {activeReport.routingTarget}
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-semibold uppercase text-emerald-400">
                  {activeReport.status}
                </span>
              </div>

              {/* NLP Extracted Symptoms */}
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                  <Stethoscope className="w-3.5 h-3.5 text-sky-400" />
                  NLP-Extracted Symptoms &amp; Acoustic Biomarkers
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeReport.symptoms.map((s, i) => (
                    <span
                      key={i}
                      className={`px-2 py-1 rounded-lg text-xs font-medium border ${
                        s.severity === 'high'
                          ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                          : s.severity === 'moderate'
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                            : 'bg-slate-800 border-slate-700 text-slate-200'
                      }`}
                    >
                      {s.label} ({Math.round(s.confidence * 100)}%)
                    </span>
                  ))}
                  {activeReport.acousticMetrics.cues.map((cue, idx) => (
                    <span
                      key={`cue-${idx}`}
                      className="px-2 py-1 rounded-lg text-xs font-medium bg-indigo-500/15 border border-indigo-500/40 text-indigo-200 flex items-center gap-1"
                    >
                      <Volume2 className="w-3 h-3" />
                      {cue}
                    </span>
                  ))}
                </div>
              </div>

              {/* Transcript & Translation */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 space-y-1 text-xs">
                <div className="text-slate-400 font-medium">
                  Patient Voice ({activeReport.dialectLabel}):
                </div>
                <div className="text-slate-100">{activeReport.rawTranscript}</div>
                <div className="text-slate-400 pt-1 border-t border-slate-800/80">
                  <span className="font-medium text-sky-300">English Summary:</span>{' '}
                  {activeReport.englishTranslation}
                </div>
              </div>

              {/* Triage Rationale */}
              <div className="text-xs text-slate-300 bg-slate-900/50 border border-slate-800/80 rounded-xl p-2.5">
                <span className="font-semibold text-white">Triage Engine Rationale: </span>
                {activeReport.triageRationale}
              </div>

              {/* Live GPS if Urban / Critical */}
              {activeReport.gpsLocation && (
                <div className="flex items-center justify-between bg-rose-950/30 border border-rose-500/30 rounded-xl p-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                    <div>
                      <div className="font-semibold text-rose-200">
                        Live Emergency GPS: {activeReport.gpsLocation.address}
                      </div>
                      <div className="text-[11px] text-rose-300/80">
                        {activeReport.gpsLocation.landmark} • (
                        {activeReport.gpsLocation.lat.toFixed(4)},{' '}
                        {activeReport.gpsLocation.lng.toFixed(4)})
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                    LIVE PIN
                  </span>
                </div>
              )}

              {/* Doctor / Dispatcher Actions */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() =>
                    onUpdateStatus(
                      activeReport.id,
                      'acknowledged',
                      'PHC Doctor notified & triage bay prepared for immediate arrival.'
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition"
                >
                  <Activity className="w-3.5 h-3.5" />
                  Acknowledge &amp; Prepare Bay
                </button>
                <button
                  onClick={() =>
                    onUpdateStatus(
                      activeReport.id,
                      'dispatched',
                      '108 Emergency Unit dispatched to live GPS coordinates (ETA 6 mins).'
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition"
                >
                  <Ambulance className="w-3.5 h-3.5" />
                  Dispatch 108 EMS
                </button>
                <button
                  onClick={() =>
                    onUpdateStatus(
                      activeReport.id,
                      'resolved',
                      'Patient received & stabilized. Automated follow-up active.'
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Mark Handled
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-2xl p-8">
              Select a patient report to view pre-arrival clinical summary.
            </div>
          )}
        </div>
      </div>

      {/* SMS Gateway Log (Low-Connectivity Rural Bridge) */}
      <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <RadioTower className="w-4 h-4" />
            2G-Resilient SMS Gateway &amp; Clinic Sync Log
          </div>
          <span className="text-[10px] text-slate-500 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Real-time push
          </span>
        </div>
        <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
          {smsLogs.map((sms) => (
            <div
              key={sms.id}
              className="flex items-start justify-between gap-2 bg-slate-900/80 border border-slate-800/80 rounded-lg px-2.5 py-1.5 text-[11px]"
            >
              <div className="flex items-start gap-2">
                <MessageSquareText className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-400 font-medium">
                    To {sms.recipient}:{' '}
                  </span>
                  <span className="text-slate-200 font-mono">{sms.message}</span>
                </div>
              </div>
              <span className="text-[10px] font-semibold text-emerald-400 shrink-0">
                {sms.gatewayStatus}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
        <ShieldAlert className="w-3.5 h-3.5 text-slate-400" />
        <span>
          Decision-support triage summary only — formal clinical assessment performed by attending medical staff.
        </span>
      </div>
    </div>
  );
}
