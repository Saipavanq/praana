import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 12);
  await prisma.user.upsert({
    where: { email: 'clinician@praana.local' },
    update: {},
    create: { email: 'clinician@praana.local', name: 'Demo Clinician', passwordHash, role: 'CLINICIAN' },
  });
  await prisma.user.upsert({
    where: { email: 'admin@praana.local' },
    update: {},
    create: { email: 'admin@praana.local', name: 'Demo Admin', passwordHash, role: 'ADMIN' },
  });

  const facilities = [
    { id: 'fac-r1', name: 'Rampur Primary Health Center', type: 'PHC', category: 'HOSPITAL', context: 'RURAL', lat: 25.6249, lng: 85.1551, address: 'Main Road, Rampur Block, Bihar 844101', phone: '+91-98XXX-11204', beds: 6, icuBeds: 0, open24x7: false, capability: 2, services: ['General Medicine','First Aid'], languages: ['Hindi','Bhojpuri'], hasDelivery: false },
    { id: 'fac-r7', name: 'Jeevan Medical Store', type: 'Medical Shop', category: 'PHARMACY', context: 'RURAL', lat: 25.6156, lng: 85.1479, address: 'Near Bus Stand, Rampur', phone: '+91-98XXX-88991', beds: 0, icuBeds: 0, open24x7: false, capability: 1, services: ['Prescription Medicines','OTC'], languages: ['Hindi'], hasDelivery: true },
    { id: 'fac-u7', name: 'Apollo Pharmacy — Indiranagar', type: 'Pharmacy', category: 'PHARMACY', context: 'URBAN', lat: 12.9732, lng: 77.5968, address: '100 Ft Road, Indiranagar, Bengaluru', phone: '+91-80XXX-99551', beds: 0, icuBeds: 0, open24x7: true, capability: 2, services: ['Prescription Medicines','Home Delivery'], languages: ['Kannada','English'], hasDelivery: true },
  ] as const;

  for (const f of facilities) await prisma.facility.upsert({ where: { id: f.id }, update: f as any, create: f as any });

  const medicines = [
    { id: 'med-1', name: 'Paracetamol 500mg', genericName: 'Paracetamol', category: 'Fever & Pain', form: 'Tablet', strength: '500mg', requiresPrescription: false, inStock: true, priceInr: 30, description: 'Fever and pain relief', usage: 'As directed' },
    { id: 'med-2', name: 'ORS Sachets', genericName: 'Oral Rehydration Salts', category: 'General', form: 'Sachet', strength: '21g', requiresPrescription: false, inStock: true, priceInr: 20, description: 'Hydration support', usage: 'Dissolve in water' },
  ] as const;
  for (const m of medicines) await prisma.medicine.upsert({ where: { id: m.id }, update: m as any, create: m as any });
}

main().finally(() => prisma.$disconnect());
