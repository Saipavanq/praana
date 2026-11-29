import { describe, expect, it } from 'vitest';
import { runTriage } from '../../src/modules/triage/application/triage-engine.js';

describe('runTriage', () => {
  it('flags high-risk respiratory distress as urgent/critical', () => {
    const result = runTriage({
      patientName: 'Test', age: 65, dialect: 'hi-IN', contextMode: 'RURAL',
      rawTranscript: 'breathlessness and severe cough',
      acousticMetrics: { breathlessnessScore: 80, coughBurstCount: 3, vocalStrain: 70, cadenceWpm: 70, distressDetected: true, cues: ['cough'] },
    });
    expect(['URGENT', 'CRITICAL']).toContain(result.triageLevel);
    expect(result.riskScore).toBeGreaterThan(60);
  });

  it('returns routine for mild symptoms', () => {
    const result = runTriage({
      patientName: 'Test', age: 25, dialect: 'en-IN', contextMode: 'URBAN',
      rawTranscript: 'mild fever and sore throat',
      acousticMetrics: { breathlessnessScore: 10, coughBurstCount: 0, vocalStrain: 10, cadenceWpm: 110, distressDetected: false, cues: [] },
    });
    expect(result.triageLevel).toBe('ROUTINE');
  });
});
