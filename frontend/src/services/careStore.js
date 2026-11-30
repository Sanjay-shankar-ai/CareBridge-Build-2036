// Shared localStorage-backed mock store so Patient UI and Doctor UI stay in live sync
// (e.g., pinning a question in the Patient Report Dashboard appears on Doctor's Pre-Visit Brief;
// Doctor adding report advice immediately updates the Patient's Recap card).

import {
  MOCK_USERS,
  MOCK_REPORTS,
  INITIAL_FOLLOWUPS,
  INITIAL_DOCTOR_APPOINTMENTS,
  INITIAL_DROPOFF_FUNNEL,
} from '../mock/seedData.js';
import { REPLIES } from '../mock/i18nReplies.js';

const STORAGE_KEY = 'carebridge_frontend_mock_v3';

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function createInitialState() {
  return {
    patient: deepClone(MOCK_USERS.patient),
    doctorProfile: deepClone(MOCK_USERS.doctor),
    currentStep: 0, // 0: Symptoms, 1: Doctor, 2: Tests, 3: Report, 4: Follow-up, 5: Recap
    lastLanguage: 'en',
    caregiverMode: false,
    autoSendOnSilence: false,
    symptomSummary: null,
    appointmentStatus: {
      state: 'locked', // locked | choosing | confirmed
      doctor: null,
      options: [],
      chosenOptionId: null,
    },
    testOrders: [
      {
        id: 'to_cbc_initial',
        testName: 'Complete Blood Count (CBC) & Iron',
        orderedBy: 'Dr. Ananya Iyer',
        urgency: 'soon',
        whyPlain:
          'Checks your red blood cells and iron stores to find out what is causing dizziness or tiredness climbing stairs.',
        prep: 'Fast 8–10 hours overnight; plain water is okay.',
        status: 'Ordered', // Ordered | Booked | Done
        bookedLab: null,
        bookedSlot: null,
        bookedPrice: null,
      },
    ],
    reports: deepClone(MOCK_REPORTS),
    followUps: deepClone(INITIAL_FOLLOWUPS),
    recap: null, // Populated once doctor adds advice or patient reaches Recap step
    pendingOptions: null, // { messageId, options: [...], language }
    pendingConfirmation: null, // { messageId, kind: 'booking'|'share_report'|'med_check'|'caregiver', payload, language }
    messages: [
      {
        id: 'msg_welcome',
        role: 'assistant',
        lang: 'en',
        text: REPLIES.greeting.en,
        timestamp: 'Just now',
        card: null,
      },
    ],
    timelineEvents: [
      {
        id: 'tl_prev_visit',
        date: '14 Sep 2026',
        category: 'Appointment',
        title: 'Routine check-up with Dr. Ananya Iyer',
        detail: 'Olive Grove Family Clinic · Blood pressure stable on Amlodipine 5mg.',
      },
      {
        id: 'tl_prev_report',
        date: '24 Nov 2026',
        category: 'Report',
        title: 'Complete Blood Count & Wellness Panel',
        detail: 'Prana Diagnostics · 12 normal, 2 slightly off, 1 needs attention (Hemoglobin 10.4).',
        reportId: 'rep_lakshmi_latest',
      },
    ],
    humanCallbacks: [],
    // Doctor workspace state
    doctorAppointments: deepClone(INITIAL_DOCTOR_APPOINTMENTS),
    dropoffFunnel: deepClone(INITIAL_DROPOFF_FUNNEL),
  };
}

let memoryState = null;
const storeListeners = new Set();

export function getStoreState() {
  if (memoryState) return memoryState;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      memoryState = JSON.parse(saved);
      return memoryState;
    }
  } catch {
    // ignore corrupted storage
  }
  memoryState = createInitialState();
  persistState(memoryState);
  return memoryState;
}

function persistState(next) {
  memoryState = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota issues
  }
  storeListeners.forEach((fn) => {
    try {
      fn(next);
    } catch {
      // ignore listener error
    }
  });
}

export function updateStoreState(updater) {
  const current = deepClone(getStoreState());
  const next = updater(current) || current;
  persistState(next);
  return next;
}

export function resetStoreState() {
  const fresh = createInitialState();
  persistState(fresh);
  return fresh;
}

export function subscribeStore(fn) {
  storeListeners.add(fn);
  return () => storeListeners.delete(fn);
}
