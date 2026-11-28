import type { Facility } from '../types';

/**
 * Demo care network. Coordinates are offset around two anchors:
 *  - Rural: Rampur block, Bihar (25.6123, 85.1445)
 *  - Urban: Indiranagar, Bengaluru (12.9716, 77.5946)
 */
export const FACILITIES: Facility[] = [
  // ---------------- RURAL NETWORK ----------------
  {
    id: 'fac-r1',
    name: 'Rampur Primary Health Center',
    type: 'PHC',
    context: 'rural',
    lat: 25.6249,
    lng: 85.1551,
    address: 'Main Road, Rampur Block, Bihar 844101',
    phone: '+91-98XXX-11204',
    beds: 6,
    icuBeds: 0,
    open24x7: false,
    capability: 2,
    services: ['General Medicine', 'First Aid', 'Maternal Care', 'Immunization', 'Dressing'],
    languages: ['Hindi', 'Bhojpuri'],
  },
  {
    id: 'fac-r2',
    name: 'Chandpur Community Health Centre',
    type: 'CHC',
    context: 'rural',
    lat: 25.5852,
    lng: 85.1108,
    address: 'Chandpur Crossing, Block Rd, Bihar 844102',
    phone: '+91-98XXX-22318',
    beds: 30,
    icuBeds: 2,
    open24x7: true,
    capability: 3,
    services: ['24x7 Emergency', 'X-Ray', 'Pediatrics', 'Maternity', 'Minor Surgery'],
    languages: ['Hindi', 'Bhojpuri', 'English'],
  },
  {
    id: 'fac-r3',
    name: 'Bela Sub-Centre (ASHA Kendra)',
    type: 'Sub-Centre',
    context: 'rural',
    lat: 25.6338,
    lng: 85.1302,
    address: 'Bela Village, near Panchayat Bhawan',
    phone: '+91-98XXX-33451',
    beds: 0,
    icuBeds: 0,
    open24x7: false,
    capability: 1,
    services: ['First Aid', 'BP & Sugar Check', 'Referral Support'],
    languages: ['Bhojpuri', 'Hindi'],
  },
  {
    id: 'fac-r4',
    name: 'District Sadar Hospital',
    type: 'District Hospital',
    context: 'rural',
    lat: 25.5231,
    lng: 85.2101,
    address: 'Hospital Road, District HQ, Bihar 844101',
    phone: '+91-98XXX-55670',
    beds: 220,
    icuBeds: 12,
    open24x7: true,
    capability: 5,
    services: ['Trauma Care', 'Cardiology', 'CT Scan', 'Blood Bank', 'ICU', 'Ambulance'],
    languages: ['Hindi', 'English', 'Bhojpuri'],
  },
  {
    id: 'fac-r5',
    name: '108 EMS Base — Rampur',
    type: 'EMS Station',
    context: 'rural',
    lat: 25.6075,
    lng: 85.1698,
    address: 'Block Office Compound, Rampur',
    phone: '108',
    beds: 0,
    icuBeds: 0,
    open24x7: true,
    capability: 3,
    services: ['Advanced Life Support Ambulance', 'Oxygen', 'ECG', 'Stretcher'],
    languages: ['Hindi', 'Bhojpuri'],
  },

  // ---------------- URBAN NETWORK ----------------
  {
    id: 'fac-u1',
    name: 'Metro Urgent Care & Polyclinic',
    type: 'Urgent Care',
    context: 'urban',
    lat: 12.9789,
    lng: 77.6002,
    address: '100 Ft Road, Indiranagar, Bengaluru 560038',
    phone: '+91-80XXX-44100',
    beds: 12,
    icuBeds: 1,
    open24x7: true,
    capability: 3,
    services: ['Walk-in Urgent Care', 'ECG', 'IV Fluids', 'Pharmacy', 'X-Ray'],
    languages: ['Kannada', 'Hindi', 'English', 'Tamil'],
  },
  {
    id: 'fac-u2',
    name: 'City General Hospital',
    type: 'District Hospital',
    context: 'urban',
    lat: 12.9552,
    lng: 77.5841,
    address: 'Richmond Circle, Bengaluru 560025',
    phone: '+91-80XXX-55210',
    beds: 450,
    icuBeds: 24,
    open24x7: true,
    capability: 5,
    services: ['24x7 Emergency', 'Cardiology', 'Cath Lab', 'Trauma', 'CT & MRI', 'Blood Bank'],
    languages: ['Kannada', 'Hindi', 'English', 'Telugu'],
  },
  {
    id: 'fac-u3',
    name: 'Sri Jayadeva Cardiac Centre',
    type: 'Specialty Hospital',
    context: 'urban',
    lat: 12.9896,
    lng: 77.5712,
    address: 'Bannerghatta Road, Bengaluru 560004',
    phone: '+91-80XXX-66880',
    beds: 300,
    icuBeds: 40,
    open24x7: true,
    capability: 5,
    services: ['Cardiac ICU', 'Cath Lab', 'Chest Pain Unit', 'Heart Failure Clinic'],
    languages: ['Kannada', 'English', 'Hindi'],
  },
  {
    id: 'fac-u4',
    name: 'Indiranagar Community Health Centre',
    type: 'CHC',
    context: 'urban',
    lat: 12.9648,
    lng: 77.6108,
    address: '12th Main, HAL 2nd Stage, Bengaluru 560008',
    phone: '+91-80XXX-77331',
    beds: 24,
    icuBeds: 2,
    open24x7: false,
    capability: 2,
    services: ['General OPD', 'Dressing', 'Immunization', 'Maternal Care'],
    languages: ['Kannada', 'Tamil', 'English'],
  },
  {
    id: 'fac-u5',
    name: '108 EMS Station — Metro Zone 4',
    type: 'EMS Station',
    context: 'urban',
    lat: 12.9702,
    lng: 77.5768,
    address: 'Domlur Flyover, Bengaluru',
    phone: '108',
    beds: 0,
    icuBeds: 0,
    open24x7: true,
    capability: 4,
    services: ['Cardiac Ambulance', 'Defibrillator', 'Oxygen', 'Paramedic Crew'],
    languages: ['Kannada', 'Hindi', 'English'],
  },
];

export const CONTEXT_ANCHORS = {
  rural: { lat: 25.6123, lng: 85.1445, label: 'Rampur Block, Bihar' },
  urban: { lat: 12.9716, lng: 77.5946, label: 'Indiranagar, Bengaluru' },
} as const;

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
