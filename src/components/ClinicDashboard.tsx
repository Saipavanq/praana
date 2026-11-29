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

export function ClinicDashboard({ reports, smsLogs, onUpdateStatus }: ClinicDashboardProps) {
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

  const activeReport = sortedReports.find((r) => r.id === selectedId) ?? sortedReports[0] ?? null;
  const criticalCount = reports.filter((r) => r.triageLevel === 'CRITICAL').length;
  const urgentCount = reports.filter((r) => r.triageLevel === 'URGENT').length;

  const levelStyles = (level: string) => {
    if (level === 'CRITICAL') return 'bg-[var(--color-critical-soft)] text-[var(--color-critical)] border-[var(--color-border)]';
    if (level === 'URGENT') return 'bg-[var(--color-urgent-soft)] text-[var(--color-urgent)] border-[var(--color-border)]';
    return 'bg-[var(--color-routine-soft)] text-[var(--color-routine)] border-[var(--color-border)]';
  };

  return (
    <section aria-label={t('nav.clinic')} className="ds-panel flex flex-col gap-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-info-soft)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-info)]">
            <Hospital className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--color-text)] leading-tight tracking-tight">{t('nav.clinic')}</h2>
            <p className="text-sm text-[var(--color-text-muted)]">{t('pipeline.routingD')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-lg bg-[var(--color-critical-soft)] border border-[var(--color-border)] text-[var(--color-critical)] text-xs font-semibold">{criticalCount} Critical</span>
          <span className="px-3 py-1.5 rounded-lg bg-[var(--color-urgent-soft)] border border-[var(--color-border)] text-[var(--color-urgent)] text-xs font-semibold">{urgentCount} Urgent</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-text-subtle)]">Incoming case queue ({sortedReports.length})</div>
          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {sortedReports.map((r) => {
              const isSelected = activeReport?.id === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition ${isSelected ? 'bg-[var(--color-primary-soft)] border-[var(--color-primary)]/25' : 'bg-white border-[var(--color-border)] hover:bg-[var(--color-surface-soft)]'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--color-text)] truncate">{r.patientName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${levelStyles(r.triageLevel)}`}>{r.triageLevel} • {r.riskScore}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)] mt-1">
                    <span>{r.dialectLabel} • {r.contextMode.toUpperCase()}</span>
                    <span>{r.timestamp}</span>
                  </div>
                  <div className="text-xs text-[var(--color-text-muted)] mt-1.5 line-clamp-1">{r.symptoms.map((s) => s.label).join(', ')}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7">
          {activeReport ? (
            <div className="ds-subpanel p-4 space-y-4 bg-white">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-semibold text-[var(--color-text)]">{activeReport.patientName}{activeReport.age ? ` (${activeReport.age}y)` : ''}</span>
                    <span className="text-xs text-[var(--color-text-subtle)]">#{activeReport.id}</span>
                  </div>
                  <div className="text-sm text-[var(--color-text-muted)] mt-0.5">Routed to: <span className="text-[var(--color-info)] font-medium">{activeReport.routingTarget}</span></div>
                  {(activeReport.mobile || activeReport.gender || activeReport.address || activeReport.emergencyContact) && (
                    <div className="mt-2 text-xs text-[var(--color-text-muted)] space-y-0.5">
                      {activeReport.mobile && <div>Mobile: <span className="text-[var(--color-text)]">{activeReport.mobile}</span></div>}
                      {activeReport.gender && <div>Gender: <span className="text-[var(--color-text)] capitalize">{activeReport.gender.replaceAll('_', ' ')}</span></div>}
                      {activeReport.address && <div>Address: <span className="text-[var(--color-text)]">{activeReport.address}</span></div>}
                      {activeReport.emergencyContact && <div>Emergency contact: <span className="text-[var(--color-text)]">{activeReport.emergencyContact}</span></div>}
                      {activeReport.notes && <div>Notes: <span className="text-[var(--color-text)]">{activeReport.notes}</span></div>}
                    </div>
                  )}
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[var(--color-surface-soft)] border border-[var(--color-border)] text-xs font-semibold uppercase text-[var(--color-primary)]">{activeReport.status}</span>
              </div>

              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-subtle)] mb-2 flex items-center gap-1.5"><Stethoscope className="w-4 h-4 text-[var(--color-info)]" />{activeReport.usedVoice ? 'Symptoms & voice signs' : 'Symptoms'}</div>
                <div className="flex flex-wrap gap-1.5">
                  {activeReport.symptoms.map((s, i) => (
                    <span key={i} className={`px-2 py-1 rounded-lg text-xs font-medium border ${s.severity === 'high' ? 'bg-[var(--color-critical-soft)] border-[var(--color-border)] text-[var(--color-critical)]' : s.severity === 'moderate' ? 'bg-[var(--color-urgent-soft)] border-[var(--color-border)] text-[var(--color-urgent)]' : 'bg-[var(--color-surface-soft)] border-[var(--color-border)] text-[var(--color-text-muted)]'}`}>
                      {s.label} ({Math.round(s.confidence * 100)}%)
                    </span>
                  ))}
                  {activeReport.usedVoice && activeReport.acousticMetrics.cues.map((cue, idx) => (
                    <span key={`cue-${idx}`} className="px-2 py-1 rounded-lg text-xs font-medium bg-[var(--color-violet-soft)] border border-[var(--color-border)] text-[var(--color-violet)] flex items-center gap-1"><Volume2 className="w-3 h-3" />{cue}</span>
                  ))}
                </div>
              </div>

              <div className="ds-subpanel p-3 space-y-1.5 text-sm">
                <div className="text-[var(--color-text-muted)] font-medium">Patient voice ({activeReport.dialectLabel}):</div>
                <div className="text-[var(--color-text)]">{activeReport.rawTranscript}</div>
                <div className="text-[var(--color-text-muted)] pt-2 border-t border-[var(--color-border)]"><span className="font-medium text-[var(--color-info)]">English summary:</span> {activeReport.englishTranslation}</div>
              </div>

              <div className="text-sm text-[var(--color-text-muted)] bg-[var(--color-surface-soft)] border border-[var(--color-border)] rounded-xl p-3">
                <span className="font-semibold text-[var(--color-text)]">Why this needs attention: </span>{activeReport.triageRationale}
              </div>

              {activeReport.gpsLocation && (
                <div className="flex items-center justify-between gap-2 bg-[var(--color-critical-soft)] border border-[var(--color-border)] rounded-xl p-3 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[var(--color-critical)] shrink-0" />
                    <div>
                      <div className="font-semibold text-[var(--color-text)]">Live GPS: {activeReport.gpsLocation.address}</div>
                      <div className="text-xs text-[var(--color-text-muted)]">{activeReport.gpsLocation.landmark} • ({activeReport.gpsLocation.lat.toFixed(4)}, {activeReport.gpsLocation.lng.toFixed(4)})</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-white border border-[var(--color-border)] text-[var(--color-critical)] text-[10px] font-bold">LIVE</span>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button onClick={() => onUpdateStatus(activeReport.id, 'acknowledged', 'Care team notified and preparing for arrival.')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--color-urgent-soft)] hover:opacity-90 text-[var(--color-urgent)] border border-[var(--color-border)] text-xs font-semibold transition"><Activity className="w-3.5 h-3.5" />Received</button>
                <button onClick={() => onUpdateStatus(activeReport.id, 'dispatched', 'Emergency help sent to live location.')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--color-critical-soft)] hover:opacity-90 text-[var(--color-critical)] border border-[var(--color-border)] text-xs font-semibold transition"><Ambulance className="w-3.5 h-3.5" />Send Ambulance</button>
                <button onClick={() => onUpdateStatus(activeReport.id, 'resolved', 'Patient received care. Follow-up active.')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--color-routine-soft)] hover:opacity-90 text-[var(--color-routine)] border border-[var(--color-border)] text-xs font-semibold transition"><CheckCircle className="w-3.5 h-3.5" />Done</button>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-[var(--color-text-muted)] border border-dashed border-[var(--color-border)] rounded-xl p-8 bg-[var(--color-surface-soft)]">No cases yet. New triage reports will appear here.</div>
          )}
        </div>
      </div>

      <div className="ds-subpanel p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)]"><RadioTower className="w-4 h-4" />SMS gateway & clinic sync log</div>
          <span className="text-xs text-[var(--color-text-subtle)] flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Real-time</span>
        </div>
        <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
          {smsLogs.map((sms) => (
            <div key={sms.id} className="flex items-start justify-between gap-2 bg-white border border-[var(--color-border)] rounded-lg px-3 py-2 text-xs">
              <div className="flex items-start gap-2 min-w-0">
                <MessageSquareText className="w-4 h-4 text-[var(--color-info)] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="text-[var(--color-text-muted)] font-medium">To {sms.recipient}: </span>
                  <span className="text-[var(--color-text)] font-mono break-words">{sms.message}</span>
                </div>
              </div>
              <span className="text-[10px] font-semibold text-[var(--color-routine)] shrink-0">{sms.gatewayStatus}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-[var(--color-text-subtle)]">
        <ShieldAlert className="w-4 h-4" />
        <span>Care guidance only — not a medical diagnosis. A doctor or nurse should make the final medical decision.</span>
      </div>
    </section>
  );
}
