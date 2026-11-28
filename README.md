# PRAANA

**Vernacular Voice-First Symptom Triage & Clinic Routing** — web prototype.

PRAANA is a prototype for rural and underserved communities where language barriers, low health literacy, and limited primary-care access create triage bottlenecks. It demonstrates a voice-first flow from symptom intake to clinic/EMS routing.

## What the prototype demonstrates

- **Vernacular voice intake** — patients speak in local dialects; Web Speech API captures transcript and Web Audio API extracts acoustic distress cues (breathlessness, cough bursts, vocal strain).
- **Automated triage engine** — rule-based clinical logic stratifies urgency as `CRITICAL`, `URGENT`, or `ROUTINE` (triage support only, not diagnosis).
- **Real-time clinic routing & SMS simulation** — pre-arrival triage summary is pushed to the clinic dashboard and a 2G-resilient SMS gateway log.
- **Nearby care finder** — users can see nearby hospitals/PHCs/CHCs/EMS in the website, view distance/ETA/capability, and route the patient with one tap.
- **Spoken guidance & follow-up** — vernacular audio guidance via browser speech synthesis, plus automated follow-up scheduling.

## Built-in scenario demos

1. **Rural laborer** — sudden breathing difficulty/cough in local dialect → urgent PHC routing + SMS alert.
2. **Urban elderly** — chest pain/tightness → critical cardiac triage + 108 EMS dispatch + live GPS.
3. **Routine fever** — mild symptoms → home-care guidance + 24h vernacular voice follow-up.

## Tech stack

- React + TypeScript + Vite
- Tailwind CSS
- Lucide icons
- Browser APIs: Web Speech Recognition, Web Audio, Speech Synthesis

## Run locally

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
```

## Notes

- This is a **prototype**. Clinical outputs are simulated decision-support triage, not medical diagnosis.
- Nearby hospitals are demo data with simulated GPS for presentation.
- Real deployment would integrate certified clinical models, secure EMR/clinic systems, SMS gateways, and regulated emergency workflows.
