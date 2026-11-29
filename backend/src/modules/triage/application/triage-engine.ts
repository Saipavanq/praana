type ContextMode = 'RURAL' | 'URBAN';
type TriageLevel = 'CRITICAL' | 'URGENT' | 'ROUTINE';

type Severity = 'high' | 'moderate' | 'low';
export interface AcousticMetrics { breathlessnessScore: number; coughBurstCount: number; vocalStrain: number; cadenceWpm: number; distressDetected: boolean; cues: string[]; }
export interface Symptom { label: string; category: string; severity: Severity; confidence: number; }

const RULES: Array<{ label: string; category: string; severity: Severity; weight: number; patterns: RegExp[] }> = [
  { label: 'Chest Pain / Tightness', category: 'cardiac', severity: 'high', weight: 45, patterns: [/chest\s*(pain|tight|pressure|heavy)/i, /सीने|seene|நெஞ்சு|ಎದೆ|ఛాతీ|বুকের|छातीत/i] },
  { label: 'Acute Difficulty Breathing', category: 'respiratory', severity: 'high', weight: 42, patterns: [/breath|dyspnea|can't breathe|shortness of breath/i, /सांस|saans|மூச்சு|ಉಸಿರ|ఊపిరి|শ্বাস|श्वास/i] },
  { label: 'Severe / Persistent Coughing', category: 'respiratory', severity: 'moderate', weight: 22, patterns: [/cough/i, /खांसी|khansi|இருமல்|ಕೆಮ್ಮು|దగ్గు|কাশি|खोकला/i] },
  { label: 'Mild Fever', category: 'general', severity: 'low', weight: 12, patterns: [/fever|temperature/i, /बुखार|bukhar|காய்ச்சல்|ಜ್ವರ|జ్వరం|জ্বর|ताप/i] },
  { label: 'Dizziness / Fainting', category: 'neurological', severity: 'high', weight: 30, patterns: [/dizz|faint|unconscious|चक्कर|chakkar/i] },
];

export function extractSymptoms(text: string): Symptom[] {
  const found: Symptom[] = [];
  for (const r of RULES) if (r.patterns.some((p) => p.test(text))) found.push({ label: r.label, category: r.category, severity: r.severity, confidence: r.severity === 'high' ? 0.94 : r.severity === 'moderate' ? 0.88 : 0.85 });
  return found.length ? found : [{ label: 'General Unspecified Discomfort', category: 'general', severity: 'low', confidence: 0.72 }];
}

export function runTriage(input: { patientName: string; age: number; dialect: string; contextMode: ContextMode; rawTranscript: string; englishTranslation?: string; acousticMetrics: AcousticMetrics; gpsLocation?: unknown }) {
  const symptoms = extractSymptoms(`${input.rawTranscript} ${input.englishTranslation ?? ''}`);
  let riskScore = 8;
  for (const s of symptoms) riskScore += s.severity === 'high' ? 20 : s.severity === 'moderate' ? 10 : 5;
  if (input.acousticMetrics.breathlessnessScore >= 60) riskScore += 12;
  else if (input.acousticMetrics.breathlessnessScore >= 35) riskScore += 6;
  if (input.acousticMetrics.coughBurstCount >= 2) riskScore += 6;
  if (input.acousticMetrics.vocalStrain >= 60) riskScore += 8;
  const hasCardiac = symptoms.some((s) => s.category === 'cardiac');
  const hasResp = symptoms.some((s) => s.category === 'respiratory');
  if (input.age >= 60 && (hasCardiac || hasResp)) riskScore += 8;
  riskScore = Math.min(97, Math.max(12, riskScore));

  let triageLevel: TriageLevel = 'ROUTINE';
  if ((hasCardiac && input.age >= 55 && riskScore >= 78) || riskScore >= 92) triageLevel = 'CRITICAL';
  else if (riskScore >= 60 || (hasResp && input.acousticMetrics.distressDetected) || (hasCardiac && riskScore >= 70)) triageLevel = 'URGENT';

  const routingTarget = triageLevel === 'CRITICAL'
    ? (input.contextMode === 'URBAN' ? '108 Emergency Cardiac Response Unit — Metro Zone 4' : 'District Emergency Trauma & Cardiac Referral Unit')
    : triageLevel === 'URGENT'
      ? (input.contextMode === 'RURAL' ? 'Rampur Primary Health Center (PHC)' : 'City Urgent Care & Polyclinic')
      : 'Praana Tele-Health & Automated Voice Follow-Up';
  const etaMinutes = triageLevel === 'CRITICAL' ? 6 : triageLevel === 'URGENT' ? 14 : 0;
  const shortSymptoms = symptoms.slice(0, 2).map((s) => s.label.split(' ')[0]).join('+');
  const smsMessage = `[PRAANA-${triageLevel}] ${input.patientName}(${input.age}y) | ${input.dialect} | ${shortSymptoms} | Distress:${input.acousticMetrics.distressDetected ? 'HIGH' : 'LOW'} | Risk:${riskScore}/100`;

  return {
    symptoms, triageLevel, riskScore, etaMinutes, routingTarget, smsMessage,
    triageRationale: `${triageLevel} triage based on reported symptoms and acoustic distress signals. Decision support only; not a diagnosis.`,
    englishTranslation: input.englishTranslation || input.rawTranscript,
    spokenGuidanceNative: triageLevel === 'CRITICAL' ? 'तुरंत आपातकालीन सहायता लें।' : triageLevel === 'URGENT' ? 'जल्द से जल्द नज़दीकी क्लिनिक जाएँ।' : 'घर पर आराम करें और लक्षण बिगड़ें तो डॉक्टर से संपर्क करें।',
    spokenGuidanceEnglish: triageLevel === 'CRITICAL' ? 'Seek emergency help immediately.' : triageLevel === 'URGENT' ? 'Visit the nearest clinic as soon as possible.' : 'Rest at home and contact a doctor if symptoms worsen.',
    guidanceSteps: triageLevel === 'CRITICAL' ? ['Call emergency services', 'Stay with the patient', 'Share location and symptoms'] : triageLevel === 'URGENT' ? ['Visit nearest clinic', 'Carry prior records', 'Monitor symptoms'] : ['Hydrate and rest', 'Monitor symptoms', 'Follow up in 24 hours'],
    followUp: { scheduledAt: new Date(Date.now() + 86400000).toISOString(), channel: input.contextMode === 'RURAL' ? 'Vernacular Voice Call' : 'SMS + Voice Reminder', summary: 'Automated 24-hour follow-up check-in.' },
    status: triageLevel === 'CRITICAL' ? 'DISPATCHED' as const : 'INCOMING' as const,
  };
}
