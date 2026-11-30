// Thin async Doctor Service layer backed by src/mock/* and src/services/careStore.js.
// Replace each function body with real REST API calls later without touching Doctor UI components.

import { COMMON_LAB_TESTS } from '../mock/seedData.js';
import { getStoreState, updateStoreState, subscribeStore } from './careStore.js';
import { getReportDashboard } from './patientService.js';

function delay(ms = 110) {
  return new Promise((r) => setTimeout(r, ms));
}

function uid(prefix = 'doc') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
}

export function subscribeDoctorStore(listener) {
  return subscribeStore(listener);
}

export async function getDoctorWorkspace() {
  await delay(80);
  const state = getStoreState();

  const reports = await Promise.all(
    state.reports.map(async (r) => {
      const dash = await getReportDashboard(r.id, 'en');
      return dash;
    })
  );

  // Build unique patients roster from appointments + reports
  const patientsMap = new Map();
  state.doctorAppointments.forEach((a) => {
    patientsMap.set(a.patientId, {
      id: a.patientId,
      name: a.patientName,
      age: a.age,
      phone: a.phone,
      language: a.language,
      caregiver: a.caregiver,
      status: a.status,
      nextSlot: a.slotLabel,
      chiefComplaint: a.brief?.chiefComplaint || '',
      medications: a.brief?.currentMedications || '',
      medicalHistory: a.brief?.medicalHistory || '',
      hasCritical: Boolean(a.brief?.redFlags?.length),
      appointmentId: a.id,
    });
  });

  return {
    doctor: state.doctorProfile,
    appointments: state.doctorAppointments,
    patients: Array.from(patientsMap.values()),
    reports,
    dropoffFunnel: state.dropoffFunnel,
    testCatalog: COMMON_LAB_TESTS,
    humanCallbacks: state.humanCallbacks,
  };
}

export async function updateAppointmentStatus(appointmentId, status) {
  await delay(90);
  updateStoreState((s) => {
    const appt = s.doctorAppointments.find((a) => a.id === appointmentId);
    if (appt) appt.status = status;
  });
  return getDoctorWorkspace();
}

export async function orderLabTest({ patientId, testName, urgency, prep, whyPlain }) {
  await delay(140);
  const catalogMatch = COMMON_LAB_TESTS.find((t) => t.name === testName);
  const plainWhy =
    whyPlain ||
    catalogMatch?.whyPatient ||
    `Your doctor ordered ${testName} to check how your body is doing and guide your next step.`;

  updateStoreState((s) => {
    if (patientId === s.patient.id) {
      s.testOrders.unshift({
        id: uid('to'),
        testName,
        orderedBy: s.doctorProfile.name,
        urgency,
        whyPlain: plainWhy,
        prep,
        status: 'Ordered',
        bookedLab: null,
        bookedSlot: null,
        bookedPrice: null,
      });
      s.currentStep = Math.max(s.currentStep, 2);
      s.messages.push({
        id: uid('msg_order'),
        role: 'assistant',
        lang: s.lastLanguage || 'en',
        text: `${s.doctorProfile.name} ordered ${testName}. ${plainWhy} Prep: ${prep}`,
        timestamp: 'Just now',
      });
    }
  });
  return getDoctorWorkspace();
}

function buildRecapPreview(notes, doctorName, lang = 'en') {
  const clean = (notes || '').trim();
  if (!clean) return '';
  if (lang === 'ta') {
    return `${doctorName} அவர்களின் சந்திப்பு சுருக்கம்: ${clean}`;
  }
  if (lang === 'hi') {
    return `${doctorName} की सलाह का सार: ${clean}`;
  }
  if (lang === 'te') {
    return `${doctorName} సూచనల సారాంశం: ${clean}`;
  }
  return `Here is your post-visit recap from ${doctorName}: ${clean}`;
}

export async function savePostVisitNote({ appointmentId, notes }) {
  await delay(150);
  updateStoreState((s) => {
    const appt = s.doctorAppointments.find((a) => a.id === appointmentId);
    if (!appt) return;
    appt.postVisitNotes = notes.trim();
    appt.status = 'completed';
    const spokenText = buildRecapPreview(notes, s.doctorProfile.name, appt.language);
    appt.voiceRecap = {
      language: appt.language,
      text: spokenText,
      updatedAt: 'Just now',
    };

    // Feed Lakshmi's patient recap live!
    if (appt.patientId === s.patient.id) {
      s.currentStep = 5;
      s.recap = {
        doctorName: s.doctorProfile.name,
        dateLabel: 'Updated just now',
        language: appt.language,
        spokenText,
        bullets: notes
          .split(/[.\n]+/)
          .map((line) => line.trim())
          .filter(Boolean),
      };
      s.messages.push({
        id: uid('msg_recap'),
        role: 'assistant',
        lang: appt.language,
        text: spokenText,
        timestamp: 'Just now',
        card: { type: 'recap', recap: s.recap },
      });
    }
  });
  return getDoctorWorkspace();
}

export async function addReportAdvice({ reportId, advice }) {
  await delay(140);
  updateStoreState((s) => {
    const rep = s.reports.find((r) => r.id === reportId);
    if (!rep) return;
    rep.doctorAdvice = advice.trim();
    if (rep.isCritical) {
      rep.criticalAcknowledged = true;
    }

    const spokenText = buildRecapPreview(advice, s.doctorProfile.name, rep.patientLanguage);

    // Sync into appointment post-visit note & patient's Recap card
    const appt = s.doctorAppointments.find((a) => a.patientId === rep.patientId);
    if (appt) {
      appt.postVisitNotes = advice.trim();
      appt.voiceRecap = {
        language: rep.patientLanguage || 'en',
        text: spokenText,
        updatedAt: 'Just now',
      };
    }

    if (rep.patientId === s.patient.id) {
      s.currentStep = 5;
      s.recap = {
        doctorName: s.doctorProfile.name,
        dateLabel: 'From your lab report review',
        language: rep.patientLanguage || s.lastLanguage || 'en',
        spokenText,
        bullets: advice
          .split(/[.\n]+/)
          .map((line) => line.trim())
          .filter(Boolean),
      };
      s.messages.push({
        id: uid('msg_rep_adv'),
        role: 'assistant',
        lang: rep.patientLanguage || s.lastLanguage || 'en',
        text: spokenText,
        timestamp: 'Just now',
        card: { type: 'recap', recap: s.recap },
      });
    }
  });
  return getDoctorWorkspace();
}

export async function acknowledgeCriticalReport(reportId) {
  await delay(100);
  updateStoreState((s) => {
    const rep = s.reports.find((r) => r.id === reportId);
    if (rep) rep.criticalAcknowledged = true;
  });
  return getDoctorWorkspace();
}

export async function sendDropoffAction({ patientId, action }) {
  await delay(120);
  updateStoreState((s) => {
    const stuck = s.dropoffFunnel.stuckPatients.find((p) => p.id === patientId);
    if (stuck) {
      stuck.lastAction =
        action === 'nudge'
          ? 'Voice reminder nudge sent just now'
          : 'Clinic coordinator call-back queued just now';
    }
  });
  return getDoctorWorkspace();
}

export async function updateDoctorProfile(patch) {
  await delay(100);
  updateStoreState((s) => {
    s.doctorProfile = { ...s.doctorProfile, ...patch };
  });
  return getDoctorWorkspace();
}
