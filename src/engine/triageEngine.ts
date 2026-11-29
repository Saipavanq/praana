import { DIALECTS } from '../data/dialects';
import type {
  AcousticMetrics,
  ContextMode,
  DialectCode,
  ExtractedSymptom,
  GpsLocation,
  TriageLevel,
  TriageReport,
} from '../types';

interface SymptomRule {
  label: string;
  category: ExtractedSymptom['category'];
  severity: ExtractedSymptom['severity'];
  weight: number;
  patterns: RegExp[];
}

const SYMPTOM_RULES: SymptomRule[] = [
  {
    label: 'Chest Pain / Tightness',
    category: 'cardiac',
    severity: 'high',
    weight: 45,
    patterns: [
      /chest\s*(pain|tight|pressure|heavy|crush|discomfort)/i,
      /सीने\s*(में|मे)?\s*(दर्द|दबाव|जकड़न|भारी)/,
      /seene\s*(mein|me)?\s*(dard|dabaav|jakdan)/i,
      /நெஞ்சு|நெஞ்சின்.*(வலி|இறுக்கம்)/,
      /nenj/i,
      /ಎದೆಯ.*(ನೋವು|ಬಿಗಿತ)/,
      /edeya/i,
      /ఛాతీ.*(నొప్పి|బిగుతు)/,
      /chhaati/i,
      /বুকের.*(ব্যথা|চাপ)/,
      /buker/i,
      /छातीत.*(वेदना|दडपण)/,
      /chhatit/i,
    ],
  },
  {
    label: 'Left Arm / Radiating Numbness',
    category: 'cardiac',
    severity: 'high',
    weight: 30,
    patterns: [
      /left\s*arm|radiat|numb/i,
      /बायां\s*हाथ|सुन्न/,
      /baayan\s*haath|sunn/i,
    ],
  },
  {
    label: 'Diaphoresis (Sudden Sweating)',
    category: 'cardiac',
    severity: 'moderate',
    weight: 20,
    patterns: [
      /sweat|clammy/i,
      /पसीना/,
      /paseena/i,
      /வியர்/,
      /ಬೆವರು/,
      /చెమట/,
      /ঘাম/,
      /घाम/,
    ],
  },
  {
    label: 'Acute Difficulty Breathing (Dyspnea)',
    category: 'respiratory',
    severity: 'high',
    weight: 42,
    patterns: [
      /breath|dyspnea|suffocat|struggling to breathe|can'?t breathe|shortness of breath/i,
      /सांस\s*(फूल|लेने|नहीं|कठिनाई)/,
      /saans/i,
      /மூச்சு/,
      /moochu/i,
      /ಉಸಿರಾಡಲು/,
      /usiraad/i,
      /ఊపిరి/,
      /oopiri/i,
      /শ্বাস/,
      /shash/i,
      /श्वास/,
      /shwas/i,
    ],
  },
  {
    label: 'Severe / Persistent Coughing',
    category: 'respiratory',
    severity: 'moderate',
    weight: 22,
    patterns: [
      /cough/i,
      /खांसी/,
      /khansi/i,
      /இருமல்/,
      /irumal/i,
      /ಕೆಮ್ಮು/,
      /kemmu/i,
      /దగ్గు/,
      /daggu/i,
      /কাশি/,
      /kashi/i,
      /खोकला/,
      /khokla/i,
    ],
  },
  {
    label: 'Mild Fever',
    category: 'general',
    severity: 'low',
    weight: 12,
    patterns: [
      /fever|temperature/i,
      /बुखार/,
      /bukhar/i,
      /காய்ச்சல்/,
      /kaaichal/i,
      /ಜ್ವರ/,
      /jwara/i,
      /జ్వరం/,
      /jwaram/i,
      /জ্বর/,
      /jor/i,
      /ताप/,
      /taap/i,
    ],
  },
  {
    label: 'Sore Throat',
    category: 'general',
    severity: 'low',
    weight: 8,
    patterns: [
      /throat/i,
      /गले|गला/,
      /gale/i,
      /தொண்டை/,
      /thondai/i,
      /ಗಂಟಲು/,
      /gantalu/i,
      /గొంతు/,
      /gontu/i,
      /গলা/,
      /gola/i,
      /घसा/,
      /ghasa/i,
    ],
  },
  {
    label: 'Dizziness / Fainting',
    category: 'neurological',
    severity: 'high',
    weight: 30,
    patterns: [/dizz|faint|unconscious|चक्कर|chakkar/i],
  },
];

export function extractSymptoms(text: string): ExtractedSymptom[] {
  const found: ExtractedSymptom[] = [];
  for (const rule of SYMPTOM_RULES) {
    if (rule.patterns.some((p) => p.test(text))) {
      found.push({
        label: rule.label,
        category: rule.category,
        severity: rule.severity,
        confidence: rule.severity === 'high' ? 0.94 : rule.severity === 'moderate' ? 0.88 : 0.85,
      });
    }
  }
  if (found.length === 0) {
    found.push({
      label: 'General Unspecified Discomfort',
      category: 'general',
      severity: 'low',
      confidence: 0.72,
    });
  }
  return found;
}

export function runTriageEngine(params: {
  patientName: string;
  age: number;
  gender?: TriageReport['gender'];
  mobile?: string;
  email?: string;
  address?: string;
  emergencyContact?: string;
  notes?: string;
  dialect: DialectCode;
  contextMode: ContextMode;
  rawTranscript: string;
  englishTranslation?: string;
  acousticMetrics: AcousticMetrics;
  gpsLocation?: GpsLocation;
}): TriageReport {
  const {
    patientName,
    age,
    gender,
    mobile,
    email,
    address,
    emergencyContact,
    notes,
    dialect,
    contextMode,
    rawTranscript,
    englishTranslation,
    acousticMetrics,
    gpsLocation,
  } = params;

  const dialectCfg = DIALECTS[dialect];
  const combinedText = `${rawTranscript} ${englishTranslation ?? ''}`;
  const symptoms = extractSymptoms(combinedText);

  let riskScore = 8;
  for (const s of symptoms) {
    if (s.severity === 'high') riskScore += 20;
    else if (s.severity === 'moderate') riskScore += 10;
    else riskScore += 5;
  }

  // Acoustic distress weighting
  if (acousticMetrics.breathlessnessScore >= 60) riskScore += 12;
  else if (acousticMetrics.breathlessnessScore >= 35) riskScore += 6;

  if (acousticMetrics.coughBurstCount >= 2) riskScore += 6;
  if (acousticMetrics.vocalStrain >= 60) riskScore += 8;

  // Age & cardiac risk factor adjustment
  const hasCardiac = symptoms.some((s) => s.category === 'cardiac');
  const hasRespiratory = symptoms.some((s) => s.category === 'respiratory');
  if (age >= 60 && (hasCardiac || hasRespiratory)) riskScore += 8;

  riskScore = Math.min(97, Math.max(12, riskScore));

  let triageLevel: TriageLevel = 'ROUTINE';
  if ((hasCardiac && age >= 55 && riskScore >= 78) || riskScore >= 92) {
    triageLevel = 'CRITICAL';
  } else if (
    riskScore >= 60 ||
    (hasRespiratory && acousticMetrics.distressDetected) ||
    (hasCardiac && riskScore >= 70)
  ) {
    triageLevel = 'URGENT';
  }

  // Rationale (strictly non-diagnostic triage stratification)
  const acousticNote = acousticMetrics.distressDetected
    ? `Acoustic biomarkers confirm distress (${acousticMetrics.cues.join(', ')}).`
    : 'Acoustic cadence within normal baseline.';

  const triageRationale =
    triageLevel === 'CRITICAL'
      ? `Potential acute cardiac/high-risk red flags detected (${symptoms
          .map((s) => s.label)
          .join(', ')}). ${acousticNote} Immediate emergency dispatch triggered without waiting for manual menu navigation.`
      : triageLevel === 'URGENT'
        ? `Significant respiratory/acute distress identified (${symptoms
            .map((s) => s.label)
            .join(', ')}). ${acousticNote} Pre-arrival PHC alert & SMS gateway notification dispatched.`
        : `Low-acuity self-reported symptoms (${symptoms
            .map((s) => s.label)
            .join(', ')}). ${acousticNote} Safe for home care with automated vernacular follow-up.`;

  // Routing target & ETA
  const routingTarget =
    triageLevel === 'CRITICAL'
      ? contextMode === 'urban'
        ? '108 Emergency Cardiac Response Unit — Metro Zone 4'
        : 'District Emergency Trauma & Cardiac Referral Unit'
      : triageLevel === 'URGENT'
        ? contextMode === 'rural'
          ? 'Rampur Primary Health Center (PHC) — Dr. A. Verma'
          : 'City Urgent Care & Polyclinic — Triage Desk B'
        : 'Praana Tele-Health & Automated Voice Follow-Up';

  const etaMinutes =
    triageLevel === 'CRITICAL' ? 6 : triageLevel === 'URGENT' ? 14 : 0;

  // Compact SMS Gateway Payload (works even on 2G/low-bandwidth rural networks)
  const shortSymptoms = symptoms
    .slice(0, 2)
    .map((s) => s.label.split(' ')[0])
    .join('+');
  const smsMessage = `[PRAANA-${triageLevel}] ${patientName}(${age}y) | ${dialectCfg.label} | ${shortSymptoms} | AcousticDistress:${
    acousticMetrics.distressDetected ? 'HIGH' : 'LOW'
  } | Risk:${riskScore}/100 | ${
    triageLevel === 'CRITICAL' && gpsLocation
      ? `GPS:${gpsLocation.lat.toFixed(4)},${gpsLocation.lng.toFixed(4)}`
      : `Target:${routingTarget.split('—')[0].trim()}`
  }`;

  const guidance = dialectCfg.guidance[triageLevel];

  const followUpDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const followUpTime = followUpDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const id = `PRN-${Math.floor(1000 + Math.random() * 9000)}`;

  return {
    id,
    timestamp: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    patientName,
    age,
    gender,
    mobile,
    email,
    address,
    emergencyContact,
    notes,
    dialect,
    dialectLabel: `${dialectCfg.label} (${dialectCfg.nativeName})`,
    contextMode,
    rawTranscript,
    englishTranslation:
      englishTranslation ||
      (dialect === 'en-IN' ? rawTranscript : `[Auto-translated from ${dialectCfg.label}] ${rawTranscript}`),
    symptoms,
    acousticMetrics,
    triageLevel,
    riskScore,
    triageRationale,
    routingTarget,
    etaMinutes,
    smsMessage,
    gpsLocation:
      contextMode === 'urban' || triageLevel === 'CRITICAL'
        ? gpsLocation ?? {
            lat: 12.9716,
            lng: 77.5946,
            address: '42, Indiranagar 100ft Rd, Metro Sector 4',
            landmark: 'Near Metro Pillar 118',
          }
        : undefined,
    spokenGuidanceNative: guidance.native,
    spokenGuidanceEnglish: guidance.english,
    guidanceSteps: guidance.steps,
    followUp: {
      scheduledAt: `Tomorrow, ${followUpTime}`,
      channel: contextMode === 'rural' ? 'Vernacular Voice Call' : 'SMS + Voice Reminder',
      summary: `Automated ${dialectCfg.label} voice check-in to verify symptom resolution & medication adherence.`,
    },
    status: triageLevel === 'CRITICAL' ? 'dispatched' : 'incoming',
  };
}
