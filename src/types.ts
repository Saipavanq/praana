export type DialectCode =
  | 'hi-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'kn-IN'
  | 'bn-IN'
  | 'mr-IN'
  | 'en-IN';

export type TriageLevel = 'CRITICAL' | 'URGENT' | 'ROUTINE';

export type ContextMode = 'rural' | 'urban';

export type CaseStatus = 'incoming' | 'acknowledged' | 'dispatched' | 'resolved';

export interface AcousticMetrics {
  breathlessnessScore: number; // 0-100
  coughBurstCount: number;
  vocalStrain: number; // 0-100
  cadenceWpm: number;
  distressDetected: boolean;
  cues: string[];
}

export interface ExtractedSymptom {
  label: string;
  category: 'respiratory' | 'cardiac' | 'neurological' | 'general' | 'gastrointestinal';
  severity: 'high' | 'moderate' | 'low';
  confidence: number;
}

export interface GpsLocation {
  lat: number;
  lng: number;
  address: string;
  landmark: string;
}

export interface FollowUpPlan {
  scheduledAt: string;
  channel: 'Vernacular Voice Call' | 'SMS + Voice Reminder';
  summary: string;
}

export interface SmsLogEntry {
  id: string;
  timestamp: string;
  recipient: string;
  message: string;
  gatewayStatus: 'DELIVERED' | 'SENT';
}

export interface TriageReport {
  id: string;
  timestamp: string;
  patientName: string;
  age: number;
  dialect: DialectCode;
  dialectLabel: string;
  contextMode: ContextMode;
  rawTranscript: string;
  englishTranslation: string;
  symptoms: ExtractedSymptom[];
  acousticMetrics: AcousticMetrics;
  triageLevel: TriageLevel;
  riskScore: number;
  triageRationale: string;
  routingTarget: string;
  etaMinutes: number;
  smsMessage: string;
  gpsLocation?: GpsLocation;
  spokenGuidanceNative: string;
  spokenGuidanceEnglish: string;
  guidanceSteps: string[];
  followUp: FollowUpPlan;
  status: CaseStatus;
  responderNote?: string;
}

export type FacilityType =
  | 'Sub-Centre'
  | 'PHC'
  | 'CHC'
  | 'District Hospital'
  | 'Specialty Hospital'
  | 'Urgent Care'
  | 'EMS Station';

export interface Facility {
  id: string;
  name: string;
  type: FacilityType;
  context: ContextMode;
  lat: number;
  lng: number;
  address: string;
  phone: string;
  beds: number;
  icuBeds: number;
  open24x7: boolean;
  capability: number; // 1-5
  services: string[];
  languages: string[];
}

export interface DialectConfig {
  code: DialectCode;
  label: string;
  nativeName: string;
  region: string;
  samples: {
    ruralRespiratory: {
      native: string;
      transliteration: string;
      english: string;
    };
    urbanCardiac: {
      native: string;
      transliteration: string;
      english: string;
    };
    routineFever: {
      native: string;
      transliteration: string;
      english: string;
    };
  };
  guidance: {
    CRITICAL: {
      native: string;
      english: string;
      steps: string[];
    };
    URGENT: {
      native: string;
      english: string;
      steps: string[];
    };
    ROUTINE: {
      native: string;
      english: string;
      steps: string[];
    };
  };
}
