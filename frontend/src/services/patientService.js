// Thin async Patient Service layer backed by src/mock/* and src/services/careStore.js.
// Swap the internals of each exported async function with fetch('/api/...') later
// without changing a single UI component.

import {
  MOCK_DOCTORS,
  MOCK_LABS,
  computeRangeBar,
} from '../mock/seedData.js';
import {
  REPLIES,
  OPTION_RANK_LABELS,
  detectLanguageByScript,
  parseOptionChoice,
  parseYesNo,
  detectRedFlags,
  inferSpecialty,
} from '../mock/i18nReplies.js';
import {
  getStoreState,
  updateStoreState,
  resetStoreState,
  subscribeStore,
} from './careStore.js';

const PANEL_ORDER = ['Blood count', 'Sugar', 'Lipids', 'Liver', 'Kidney', 'Thyroid', 'Other'];
const SEVERITY = { critical: 3, attention: 2, slightly_off: 1, normal: 0 };

function delay(ms = 140) {
  return new Promise((r) => setTimeout(r, ms));
}

function uid(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function nowLabel() {
  try {
    return new Date().toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

function pickFourDistinctOptions(specialty = 'General Medicine', lang = 'en') {
  const pool = MOCK_DOCTORS.filter((d) => d.specialty === specialty);
  const base = pool.length >= 4 ? pool : MOCK_DOCTORS.filter((d) => d.specialty === 'General Medicine');
  const prevDoc = MOCK_DOCTORS.find((d) => d.isPreviousDoctor) || base[1];

  const chosen = [];
  const usedIds = new Set();

  const pickOne = (candidates) => {
    const match = candidates.find((c) => c && !usedIds.has(c.id));
    if (match) {
      usedIds.add(match.id);
      return match;
    }
    const fallback = MOCK_DOCTORS.find((c) => !usedIds.has(c.id));
    if (fallback) usedIds.add(fallback.id);
    return fallback;
  };

  // Reserve Option 4 (Same doctor) first so it stays distinct from 1..3
  const sameDoctor = prevDoc;
  usedIds.add(sameDoctor.id);

  // Option 1: Earliest (earliest slot among remaining)
  const earliest = pickOne(base);

  // Option 2: Best fit (prefers doctor speaking patient's language & high rating)
  const bestFit = pickOne([
    ...base.filter((d) => d.languages.includes(lang)).sort((a, b) => b.rating - a.rating),
    ...base.sort((a, b) => b.rating - a.rating),
  ]);

  // Option 3: Lowest cost (cheapest fee among remaining)
  const lowestCost = pickOne([...base].sort((a, b) => a.fee - b.fee));

  chosen.push(earliest, bestFit, lowestCost, sameDoctor);

  const labels = OPTION_RANK_LABELS[lang] || OPTION_RANK_LABELS.en;
  return chosen.map((doc, idx) => ({
    index: idx + 1,
    id: `opt_${idx + 1}_${doc.id}`,
    rankKey: ['earliest', 'best_fit', 'lowest_cost', 'same_doctor'][idx],
    rankLabel: OPTION_RANK_LABELS.en[idx],
    localizedRankLabel: labels[idx],
    doctorId: doc.id,
    name: doc.name,
    specialty: doc.specialty,
    clinic: doc.clinic,
    area: doc.area,
    distanceKm: doc.distanceKm,
    slot: doc.slot,
    slotWeekday: doc.slotWeekday,
    slotTime: doc.slotTime,
    slotIso: doc.slotIso,
    fee: doc.fee,
    languages: doc.languages,
    narration: (REPLIES.optionNarration[lang] || REPLIES.optionNarration.en)(
      idx + 1,
      labels[idx],
      doc
    ),
  }));
}

function inferReplyLanguage(rawText, state) {
  const byScript = detectLanguageByScript(rawText);
  if (byScript !== 'en') return byScript;

  const lower = (rawText || '').toLowerCase();
  // Preserve active Tamil / Hindi / Telugu thread when patient dictates short transliterated replies
  if (/\b(aama|aam|illai|illa|randavathu|rendavathu|muthal|mudhal|moonravathu|naangavathu|anuppu)\b/.test(lower)) {
    return 'ta';
  }
  if (/\b(haan|nahi|nahin|dusra|doosra|pehla|teesra|chautha|bhejo|ji)\b/.test(lower)) {
    return 'hi';
  }
  if (/\b(avunu|sare|kadu|vaddu|randavadi|modati|moodava|naalgava|pampu)\b/.test(lower)) {
    return 'te';
  }
  if (state.pendingConfirmation || state.pendingOptions) {
    return state.pendingConfirmation?.language || state.pendingOptions?.language || state.lastLanguage || 'en';
  }
  return 'en';
}

function resolveLangText(obj, lang) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.en || Object.values(obj)[0] || '';
}

function buildReportSummary(report, lang) {
  const counts = { normal: 0, slightly_off: 0, attention: 0, critical: 0 };
  (report.values || []).forEach((v) => {
    counts[v.status] = (counts[v.status] || 0) + 1;
  });

  if (report.isCritical) {
    const crit = report.values.filter((v) => v.status === 'critical').map((v) => v.name).join(', ');
    if (lang === 'hi') {
      return `महत्वपूर्ण: ${crit} सामान्य सीमा से काफी बाहर है। कृपया आज ही अपने डॉक्टर से संपर्क करें। ${report.values.length} में से ${counts.normal} नतीजे सामान्य हैं। मैं डॉक्टर नहीं हूँ; कृपया डॉक्टर से बात करें।`;
    }
    if (lang === 'ta') {
      return `முக்கியம்: ${crit} சாதாரண வரம்பை விட மிக அதிகமாக உள்ளது. இன்றே உங்கள் மருத்துவரைத் தொடர்பு கொள்ளுங்கள். ${report.values.length}-ல் ${counts.normal} அளவுகள் சாதாரணமாக உள்ளன. நான் மருத்துவர் அல்ல.`;
    }
    if (lang === 'te') {
      return `ముఖ్యం: ${crit} సాధారణ పరిధి కంటే చాలా బయట ఉంది. ఈరోజే మీ డాక్టర్‌ను సంప్రదించండి. ${report.values.length}లో ${counts.normal} విలువలు సాధారణంగా ఉన్నాయి. నేను డాక్టర్‌ను కాను.`;
    }
    return `Important: ${crit} is far outside the normal range and needs prompt review today. ${counts.normal} of ${report.values.length} results are normal. I'm not a doctor, so please go over this with your doctor right away.`;
  }

  return (REPLIES.reportExplainSpoken[lang] || REPLIES.reportExplainSpoken.en);
}

export function subscribePatientStore(listener) {
  return subscribeStore(listener);
}

export async function getPatientJourney() {
  await delay(60);
  return getStoreState();
}

export async function resetDemoJourney() {
  await delay(60);
  return resetStoreState();
}

export async function updateSettings({ autoSendOnSilence }) {
  await delay(40);
  return updateStoreState((s) => {
    if (typeof autoSendOnSilence === 'boolean') {
      s.autoSendOnSilence = autoSendOnSilence;
    }
  });
}

export async function toggleCaregiverMode(nextValue, { askInChat = false } = {}) {
  await delay(80);
  if (askInChat && nextValue) {
    const state = getStoreState();
    const lang = state.lastLanguage || 'en';
    const msgId = uid('msg_conf_cg');
    const promptText = REPLIES.confirmCaregiver[lang] || REPLIES.confirmCaregiver.en;
    const next = updateStoreState((s) => {
      s.pendingConfirmation = {
        messageId: msgId,
        kind: 'caregiver',
        payload: { enable: true },
        language: lang,
      };
      s.messages.push({
        id: msgId,
        role: 'assistant',
        lang,
        text: promptText,
        timestamp: nowLabel(),
        card: {
          type: 'confirmation',
          kind: 'caregiver',
          resolved: null,
        },
      });
    });
    return { state: next, speakText: promptText, speakLang: lang, highlightCard: null };
  }

  const next = updateStoreState((s) => {
    s.caregiverMode = Boolean(nextValue);
  });
  return { state: next, speakText: null, speakLang: next.lastLanguage, highlightCard: null };
}

/**
 * Core single-conversation message handler for Patient UI.
 * Handles red flags, pending Yes/No confirmations, pending 4-option voice selection,
 * symptom intake -> 4 distinct options, tests/labs, report ready, medication check, and recap.
 */
export async function sendPatientMessage(rawText) {
  const trimmed = (rawText || '').trim();
  if (!trimmed) return null;

  await delay(220);

  const snapshot = getStoreState();
  const lang = inferReplyLanguage(trimmed, snapshot);

  // 1. Check pending confirmation (Yes / No)
  if (snapshot.pendingConfirmation) {
    const decision = parseYesNo(trimmed);
    if (decision) {
      return confirmPendingAction(decision, { spokenText: trimmed, lang });
    }
  }

  // 2. Check pending 4-option appointment selection ("the second one", "randavathu", "dusra", "option 2")
  if (snapshot.pendingOptions) {
    const optNum = parseOptionChoice(trimmed);
    if (optNum) {
      return chooseAppointmentOption(optNum, { spokenText: trimmed, lang });
    }
  }

  // 3. Red-flag safety check
  const redFlags = detectRedFlags(trimmed);
  if (redFlags.length > 0) {
    const replyText = REPLIES.emergency[lang] || REPLIES.emergency.en;
    const next = updateStoreState((s) => {
      s.lastLanguage = lang;
      s.symptomSummary = {
        chiefComplaint: trimmed,
        onset: 'Just reported',
        duration: 'Active now',
        severity: 'Urgent',
        suggestedSpecialty: 'Emergency / Cardiology',
        redFlags,
      };
      s.messages.push(
        {
          id: uid('msg_u'),
          role: 'patient',
          lang,
          text: trimmed,
          timestamp: nowLabel(),
        },
        {
          id: uid('msg_em'),
          role: 'assistant',
          lang,
          text: replyText,
          timestamp: nowLabel(),
          card: {
            type: 'emergency',
            redFlags,
          },
        }
      );
    });
    return {
      state: next,
      speakText: replyText,
      speakLang: lang,
      highlightCard: 'symptoms',
    };
  }

  const lower = trimmed.toLowerCase();

  // 4. Report intent -> show Report ready card
  if (/\b(report|results?|hemoglobin|sugar|cholesterol|pdf)\b|रिपोर्ट|अहवाल|அறிக்கை|రిపోర్ట్/.test(lower)) {
    const replyText = REPLIES.reportReady[lang] || REPLIES.reportReady.en;
    const latestReport = snapshot.reports.find((r) => r.patientId === snapshot.patient.id) || snapshot.reports[0];
    const next = updateStoreState((s) => {
      s.lastLanguage = lang;
      s.currentStep = Math.max(s.currentStep, 3);
      s.messages.push(
        { id: uid('msg_u'), role: 'patient', lang, text: trimmed, timestamp: nowLabel() },
        {
          id: uid('msg_rep'),
          role: 'assistant',
          lang,
          text: replyText,
          timestamp: nowLabel(),
          card: {
            type: 'report_ready',
            reportId: latestReport.id,
            reportName: latestReport.reportName,
            dateLabel: latestReport.dateLabel,
            lab: latestReport.lab,
            overallStatus: latestReport.overallStatus,
            statusLabel: latestReport.statusLabel,
          },
        }
      );
    });
    return { state: next, speakText: replyText, speakLang: lang, highlightCard: 'reports' };
  }

  // 5. Tests & Labs intent
  if (/\b(test|tests|lab|labs|fasting|blood\s*test|cbc)\b|जाँच|लैब|சோதனை|ஆய்வகம்|పరీక్ష|ల్యాబ్/.test(lower)) {
    const replyText = REPLIES.testsReady[lang] || REPLIES.testsReady.en;
    const next = updateStoreState((s) => {
      s.lastLanguage = lang;
      s.currentStep = Math.max(s.currentStep, 2);
      s.messages.push(
        { id: uid('msg_u'), role: 'patient', lang, text: trimmed, timestamp: nowLabel() },
        {
          id: uid('msg_lab'),
          role: 'assistant',
          lang,
          text: replyText,
          timestamp: nowLabel(),
          card: {
            type: 'tests_labs',
            testOrder: s.testOrders[0],
            labs: MOCK_LABS,
          },
        }
      );
    });
    return { state: next, speakText: replyText, speakLang: lang, highlightCard: 'tests' };
  }

  // 6. Medication / Follow-up check -> sensitive confirmation in chat
  if (/\b(medicine|medicines|tablet|pill|amlodipine|follow[\s-]?up|reminder)\b|दवाई|गोली|மாத்திரை|மருந்து|మందు|టాబ్లెట్/.test(lower)) {
    const msgId = uid('msg_med');
    const replyText = REPLIES.confirmMedCheck[lang] || REPLIES.confirmMedCheck.en;
    const next = updateStoreState((s) => {
      s.lastLanguage = lang;
      s.currentStep = Math.max(s.currentStep, 4);
      s.pendingConfirmation = {
        messageId: msgId,
        kind: 'med_check',
        payload: { followUpId: 'fu_med_morning' },
        language: lang,
      };
      s.messages.push(
        { id: uid('msg_u'), role: 'patient', lang, text: trimmed, timestamp: nowLabel() },
        {
          id: msgId,
          role: 'assistant',
          lang,
          text: replyText,
          timestamp: nowLabel(),
          card: { type: 'confirmation', kind: 'med_check', resolved: null },
        }
      );
    });
    return { state: next, speakText: replyText, speakLang: lang, highlightCard: 'followups' };
  }

  // 7. Share report confirmation intent
  if (/\b(share\s*(my\s*)?report|send\s*to\s*doctor)\b/.test(lower)) {
    return requestShareReportConfirmation(lang, trimmed);
  }

  // 8. Post-visit recap intent
  if (/\b(recap|visit\s*summary|advice|doctor\s*notes?)\b|सलाह|सार|சுருக்கம்|సారాంశం/.test(lower)) {
    const replyText = REPLIES.recapReady[lang] || REPLIES.recapReady.en;
    const next = updateStoreState((s) => {
      s.lastLanguage = lang;
      s.currentStep = 5;
      s.recap = {
        doctorName: 'Dr. Ananya Iyer',
        dateLabel: 'Updated today',
        language: lang,
        spokenText: replyText,
        bullets: [
          'Start iron-rich meals and ferrous ascorbate once daily after lunch for 30 days.',
          'Continue Amlodipine 5mg every morning after breakfast.',
          'Take a gentle 20-minute walk after dinner to steady fasting sugar.',
          'Repeat Complete Blood Count & Fasting Glucose in 6 weeks.',
        ],
      };
      s.messages.push(
        { id: uid('msg_u'), role: 'patient', lang, text: trimmed, timestamp: nowLabel() },
        {
          id: uid('msg_recap'),
          role: 'assistant',
          lang,
          text: replyText,
          timestamp: nowLabel(),
          card: { type: 'recap', recap: s.recap },
        }
      );
    });
    return { state: next, speakText: replyText, speakLang: lang, highlightCard: 'recap' };
  }

  // 9. Default primary demo flow: Patient describes symptoms (or asks for a doctor)
  // Updates Symptom Summary card + presents 4 distinct appointment option cards in chat!
  const specialty = inferSpecialty(trimmed);
  const options = pickFourDistinctOptions(specialty, lang);
  const symptomAck = REPLIES.symptomAck[lang] || REPLIES.symptomAck.en;
  const optionsIntro = REPLIES.fourOptionsIntro[lang] || REPLIES.fourOptionsIntro.en;
  const optMsgId = uid('msg_opts');

  const durationMatch = trimmed.match(/(\d+|two|three|four|five|दो|तीन|चार|இரண்டு|மூன்று|நான்கு|రెండు|మూడు)\s*(days?|weeks?|दिन|हफ्ते|நாட்களாக|நாள்|రోజులుగా|వారం)/i);
  const durationText = durationMatch ? durationMatch[0] : '3 days';

  const symptomSummary = {
    chiefComplaint: trimmed,
    onset: durationMatch ? `${durationText} ago` : '3 days ago',
    duration: durationText,
    severity: /severe|bad|strong|बहुत|அதிக|తీవ్ర/.test(lower) ? 'Moderate–High' : 'Moderate',
    suggestedSpecialty: specialty,
    redFlags: [],
  };

  const next = updateStoreState((s) => {
    s.lastLanguage = lang;
    s.currentStep = Math.max(s.currentStep, 1);
    s.symptomSummary = symptomSummary;
    s.appointmentStatus = {
      ...s.appointmentStatus,
      state: s.appointmentStatus.state === 'confirmed' ? 'confirmed' : 'choosing',
      options,
    };
    s.pendingOptions = {
      messageId: optMsgId,
      options,
      language: lang,
    };
    s.pendingConfirmation = null;
    s.messages.push(
      {
        id: uid('msg_u'),
        role: 'patient',
        lang,
        text: trimmed,
        timestamp: nowLabel(),
      },
      {
        id: uid('msg_sym'),
        role: 'assistant',
        lang,
        text: symptomAck,
        timestamp: nowLabel(),
        card: {
          type: 'symptom_summary',
          summary: symptomSummary,
        },
      },
      {
        id: optMsgId,
        role: 'assistant',
        lang,
        text: optionsIntro,
        timestamp: nowLabel(),
        card: {
          type: 'appointment_options',
          options,
          selectedOptionId: null,
        },
      }
    );
    s.timelineEvents.unshift({
      id: uid('tl_sym'),
      date: 'Today',
      category: 'Symptoms',
      title: `${specialty} symptom intake`,
      detail: trimmed,
    });
  });

  return {
    state: next,
    speakText: symptomAck,
    speakLang: lang,
    optionsToRead: options.map((o) => ({ id: o.id, text: o.narration })),
    optionsIntro,
    highlightCard: 'symptoms',
    secondaryHighlight: 'appointment',
  };
}

/**
 * Trigger the 4 appointment options flow directly (e.g., from Report Dashboard "What happens next" or Reschedule).
 */
export async function startBookingFlow({ specialty = 'General Medicine', reason = 'Follow-up review', userLine } = {}) {
  await delay(140);
  const snapshot = getStoreState();
  const lang = snapshot.lastLanguage || 'en';
  const options = pickFourDistinctOptions(specialty, lang);
  const optionsIntro = REPLIES.fourOptionsIntro[lang] || REPLIES.fourOptionsIntro.en;
  const optMsgId = uid('msg_opts');

  const next = updateStoreState((s) => {
    s.currentStep = Math.max(s.currentStep, 1);
    s.appointmentStatus = {
      state: 'choosing',
      doctor: null,
      options,
      chosenOptionId: null,
    };
    s.pendingOptions = {
      messageId: optMsgId,
      options,
      language: lang,
    };
    s.pendingConfirmation = null;
    if (userLine) {
      s.messages.push({
        id: uid('msg_u'),
        role: 'patient',
        lang,
        text: userLine,
        timestamp: nowLabel(),
      });
    }
    s.messages.push({
      id: optMsgId,
      role: 'assistant',
      lang,
      text: `${optionsIntro} (${reason})`,
      timestamp: nowLabel(),
      card: {
        type: 'appointment_options',
        options,
        selectedOptionId: null,
      },
    });
  });

  return {
    state: next,
    speakText: optionsIntro,
    speakLang: lang,
    optionsToRead: options.map((o) => ({ id: o.id, text: o.narration })),
    highlightCard: 'appointment',
  };
}

/**
 * Select option 1..4 by voice ("randavathu", "the second one") or tap ("Choose").
 * Collapses the other three into an "Other options" row and posts the inline Yes/No confirmation!
 */
export async function chooseAppointmentOption(optionIndexOrId, { spokenText, lang: overrideLang } = {}) {
  await delay(140);
  const snapshot = getStoreState();
  const pending = snapshot.pendingOptions;
  const options = pending?.options || snapshot.appointmentStatus?.options || [];
  const chosen =
    typeof optionIndexOrId === 'number'
      ? options.find((o) => o.index === optionIndexOrId)
      : options.find((o) => o.id === optionIndexOrId);

  if (!chosen) return null;

  const lang = overrideLang || pending?.language || snapshot.lastLanguage || 'en';
  const confirmMsgId = uid('msg_conf');
  const confirmQuestion = (REPLIES.confirmBooking[lang] || REPLIES.confirmBooking.en)(chosen);
  const patientBubbleText =
    spokenText || `Option ${chosen.index} — ${chosen.rankLabel}: ${chosen.name}`;

  const next = updateStoreState((s) => {
    // Collapse the 4-options card so the other three sit inside "Other options"
    if (pending?.messageId) {
      const targetMsg = s.messages.find((m) => m.id === pending.messageId);
      if (targetMsg?.card) {
        targetMsg.card.selectedOptionId = chosen.id;
      }
    }
    s.pendingOptions = null;
    s.pendingConfirmation = {
      messageId: confirmMsgId,
      kind: 'booking',
      payload: chosen,
      language: lang,
    };
    s.appointmentStatus = {
      ...s.appointmentStatus,
      state: 'choosing',
      chosenOptionId: chosen.id,
    };
    s.messages.push(
      {
        id: uid('msg_u'),
        role: 'patient',
        lang,
        text: patientBubbleText,
        timestamp: nowLabel(),
      },
      {
        id: confirmMsgId,
        role: 'assistant',
        lang,
        text: confirmQuestion,
        timestamp: nowLabel(),
        card: {
          type: 'confirmation',
          kind: 'booking',
          option: chosen,
          resolved: null,
        },
      }
    );
  });

  return {
    state: next,
    speakText: confirmQuestion,
    speakLang: lang,
    highlightCard: 'appointment',
  };
}

/**
 * Resolve any pending Yes / No confirmation (booking, share report, caregiver access, med check).
 */
export async function confirmPendingAction(decision, { spokenText, lang: overrideLang } = {}) {
  await delay(140);
  const snapshot = getStoreState();
  const pending = snapshot.pendingConfirmation;
  if (!pending) return null;

  const lang = overrideLang || pending.language || snapshot.lastLanguage || 'en';
  const defaultReplyLabel =
    decision === 'yes'
      ? { en: 'Yes', hi: 'हाँ', ta: 'ஆமா', te: 'అవును' }[lang] || 'Yes'
      : { en: 'No', hi: 'नहीं', ta: 'இல்லை', te: 'కాదు' }[lang] || 'No';
  const patientBubbleText = spokenText || defaultReplyLabel;

  let assistantText = '';
  let assistantCard = null;
  let highlightCard = null;

  const next = updateStoreState((s) => {
    const confMsg = s.messages.find((m) => m.id === pending.messageId);
    if (confMsg?.card) {
      confMsg.card.resolved = decision;
    }
    s.pendingConfirmation = null;

    if (pending.kind === 'booking') {
      if (decision === 'yes') {
        const doc = pending.payload;
        assistantText = (REPLIES.bookingConfirmed[lang] || REPLIES.bookingConfirmed.en)(doc);
        assistantCard = { type: 'booked', option: doc };
        highlightCard = 'appointment';
        s.currentStep = Math.max(s.currentStep, 2);
        s.appointmentStatus = {
          state: 'confirmed',
          doctor: doc,
          options: s.appointmentStatus.options,
          chosenOptionId: doc.id,
        };
        // Mark follow-up appointment reminder updated
        const apptFu = s.followUps.find((f) => f.id === 'fu_appt_review');
        if (apptFu) {
          apptFu.dueLabel = `${doc.slotWeekday} · ${doc.slotTime}`;
          apptFu.title = `Visit with ${doc.name} (${doc.clinic})`;
          apptFu.completed = true;
        }
        // Sync to Doctor Workspace appointments
        const existingAppt = s.doctorAppointments.find((a) => a.patientId === s.patient.id);
        if (existingAppt) {
          existingAppt.slotLabel = `${doc.slotWeekday} · ${doc.slotTime}`;
          existingAppt.status = 'confirmed';
          existingAppt.rankLabel = doc.rankLabel;
          existingAppt.fee = doc.fee;
          existingAppt.bookedViaCaregiver = s.caregiverMode;
          if (s.symptomSummary) {
            existingAppt.brief.chiefComplaint = s.symptomSummary.chiefComplaint;
            existingAppt.brief.onset = s.symptomSummary.onset;
            existingAppt.brief.duration = s.symptomSummary.duration;
            existingAppt.brief.severity = s.symptomSummary.severity;
          }
        }
        s.timelineEvents.unshift({
          id: uid('tl_bk'),
          date: 'Just now',
          category: 'Appointment',
          title: `Booked ${doc.name} (${doc.rankLabel})`,
          detail: `${doc.clinic} · ${doc.slotWeekday} ${doc.slotTime} · ₹${doc.fee}`,
        });
      } else {
        assistantText = REPLIES.bookingDeclined[lang] || REPLIES.bookingDeclined.en;
        highlightCard = 'appointment';
      }
    } else if (pending.kind === 'share_report') {
      if (decision === 'yes') {
        assistantText = REPLIES.shareReportConfirmed[lang] || REPLIES.shareReportConfirmed.en;
        highlightCard = 'reports';
      } else {
        assistantText =
          lang === 'en'
            ? 'Okay — your report stays private on your phone until you choose to share it.'
            : REPLIES.bookingDeclined[lang] || REPLIES.bookingDeclined.en;
      }
    } else if (pending.kind === 'med_check') {
      if (decision === 'yes') {
        assistantText = REPLIES.medTakenConfirmed[lang] || REPLIES.medTakenConfirmed.en;
        const fu = s.followUps.find((f) => f.id === pending.payload?.followUpId);
        if (fu) fu.completed = true;
        highlightCard = 'followups';
      } else {
        assistantText = REPLIES.medMissed[lang] || REPLIES.medMissed.en;
        const fu = s.followUps.find((f) => f.id === pending.payload?.followUpId);
        if (fu) fu.completed = false;
        highlightCard = 'followups';
      }
    } else if (pending.kind === 'caregiver') {
      if (decision === 'yes') {
        s.caregiverMode = true;
        assistantText = REPLIES.caregiverEnabled[lang] || REPLIES.caregiverEnabled.en;
      } else {
        s.caregiverMode = false;
        assistantText = 'Okay — keeping standard patient view active.';
      }
    }

    s.messages.push(
      {
        id: uid('msg_u'),
        role: 'patient',
        lang,
        text: patientBubbleText,
        timestamp: nowLabel(),
      },
      {
        id: uid('msg_res'),
        role: 'assistant',
        lang,
        text: assistantText,
        timestamp: nowLabel(),
        card: assistantCard,
      }
    );
  });

  return {
    state: next,
    speakText: assistantText,
    speakLang: lang,
    highlightCard,
  };
}

export async function requestShareReportConfirmation(langOverride, userLine) {
  await delay(100);
  const snapshot = getStoreState();
  const lang = langOverride || snapshot.lastLanguage || 'en';
  const msgId = uid('msg_share');
  const text = REPLIES.confirmShareReport[lang] || REPLIES.confirmShareReport.en;
  const next = updateStoreState((s) => {
    s.pendingConfirmation = {
      messageId: msgId,
      kind: 'share_report',
      payload: {},
      language: lang,
    };
    if (userLine) {
      s.messages.push({ id: uid('msg_u'), role: 'patient', lang, text: userLine, timestamp: nowLabel() });
    }
    s.messages.push({
      id: msgId,
      role: 'assistant',
      lang,
      text,
      timestamp: nowLabel(),
      card: { type: 'confirmation', kind: 'share_report', resolved: null },
    });
  });
  return { state: next, speakText: text, speakLang: lang, highlightCard: 'reports' };
}

export async function bookLabSlot(testOrderId, labId) {
  await delay(140);
  const snapshot = getStoreState();
  const lang = snapshot.lastLanguage || 'en';
  const lab = MOCK_LABS.find((l) => l.id === labId) || MOCK_LABS[0];
  const order = snapshot.testOrders.find((t) => t.id === testOrderId) || snapshot.testOrders[0];
  const price = lab.prices[order?.testName] || lab.prices.default;
  const replyText = (REPLIES.labBooked[lang] || REPLIES.labBooked.en)(lab, order?.testName || 'Blood test');

  const next = updateStoreState((s) => {
    const target = s.testOrders.find((t) => t.id === (order?.id || testOrderId));
    if (target) {
      target.status = 'Booked';
      target.bookedLab = lab.name;
      target.bookedSlot = lab.nextSlot;
      target.bookedPrice = price;
    }
    const testFu = s.followUps.find((f) => f.id === 'fu_test_cbc');
    if (testFu) {
      testFu.completed = true;
      testFu.dueLabel = `${lab.name} · ${lab.nextSlot}`;
    }
    s.currentStep = Math.max(s.currentStep, 3);
    s.messages.push(
      {
        id: uid('msg_u'),
        role: 'patient',
        lang,
        text: `Booked ${order?.testName || 'test'} at ${lab.name} (₹${price})`,
        timestamp: nowLabel(),
      },
      {
        id: uid('msg_lab_ok'),
        role: 'assistant',
        lang,
        text: replyText,
        timestamp: nowLabel(),
      }
    );
    s.timelineEvents.unshift({
      id: uid('tl_lab'),
      date: 'Just now',
      category: 'Tests',
      title: `Lab slot booked at ${lab.name}`,
      detail: `${order?.testName} · ${lab.nextSlot} · ₹${price}`,
    });
  });

  return { state: next, speakText: replyText, speakLang: lang, highlightCard: 'tests' };
}

export async function uploadMockReport({ fileName = 'CBC_Wellness_Panel.pdf' } = {}) {
  await delay(260);
  const snapshot = getStoreState();
  const lang = snapshot.lastLanguage || 'en';
  const latest = snapshot.reports.find((r) => r.patientId === snapshot.patient.id) || snapshot.reports[0];
  const replyText = REPLIES.reportReady[lang] || REPLIES.reportReady.en;

  const next = updateStoreState((s) => {
    s.currentStep = Math.max(s.currentStep, 3);
    // Mark first ordered test as Done
    if (s.testOrders[0]) {
      s.testOrders[0].status = 'Done';
    }
    const uploadFu = s.followUps.find((f) => f.id === 'fu_upload_report');
    if (uploadFu) {
      uploadFu.completed = true;
      uploadFu.dueLabel = 'Uploaded today';
    }
    s.messages.push(
      {
        id: uid('msg_u'),
        role: 'patient',
        lang,
        text: `Uploaded lab report: ${fileName}`,
        timestamp: nowLabel(),
      },
      {
        id: uid('msg_rep_ready'),
        role: 'assistant',
        lang,
        text: replyText,
        timestamp: nowLabel(),
        card: {
          type: 'report_ready',
          reportId: latest.id,
          reportName: latest.reportName,
          dateLabel: latest.dateLabel,
          lab: latest.lab,
          overallStatus: latest.overallStatus,
          statusLabel: latest.statusLabel,
        },
      }
    );
  });

  return { state: next, speakText: replyText, speakLang: lang, reportId: latest.id, highlightCard: 'reports' };
}

export async function toggleFollowUpItem(followUpId) {
  await delay(60);
  const next = updateStoreState((s) => {
    const item = s.followUps.find((f) => f.id === followUpId);
    if (item) {
      item.completed = !item.completed;
      if (item.completed) {
        s.currentStep = Math.max(s.currentStep, 4);
      }
    }
  });
  return next;
}

export async function requestHumanCallback(reason = 'Patient requested to speak with clinic coordinator') {
  await delay(140);
  const snapshot = getStoreState();
  const lang = snapshot.lastLanguage || 'en';
  const confirmText =
    lang === 'ta'
      ? 'கிளினிக் ஒருங்கிணைப்பாளருக்கு உங்கள் அழைப்பு கோரிக்கையை அனுப்பிவிட்டேன். சில நிமிடங்களில் அழைப்பார்கள்.'
      : lang === 'hi'
      ? 'मैंने क्लिनिक कोऑर्डिनेटर को आपका कॉल-बैक अनुरोध भेज दिया है। वे जल्द ही कॉल करेंगे।'
      : lang === 'te'
      ? 'క్లినిక్ కోఆర్డినేటర్‌కు మీ కాల్-బ్యాక్ అభ్యర్థనను పంపాను. వారు త్వరలో ఫోన్ చేస్తారు.'
      : 'I have requested a call-back from our clinic coordinator right away. Someone will call your number shortly.';

  const next = updateStoreState((s) => {
    s.humanCallbacks.unshift({
      id: uid('cb'),
      reason,
      createdAt: nowLabel(),
      status: 'Requested',
    });
    s.messages.push(
      {
        id: uid('msg_u'),
        role: 'patient',
        lang,
        text: `Requested to talk to a human (${reason})`,
        timestamp: nowLabel(),
      },
      {
        id: uid('msg_cb'),
        role: 'assistant',
        lang,
        text: confirmText,
        timestamp: nowLabel(),
      }
    );
  });

  return { state: next, speakText: confirmText, speakLang: lang };
}

/**
 * Build full structured Report Dashboard view model for any reportId.
 * Computes panel grouping (abnormal first), RangeBar geometry, and historical Sparkline trends.
 */
export async function getReportDashboard(reportId, langOverride) {
  await delay(90);
  const state = getStoreState();
  const lang = langOverride || state.lastLanguage || 'en';
  const report = state.reports.find((r) => r.id === reportId) || state.reports[0];
  if (!report) return null;

  // All reports for this same patient sorted chronologically (oldest -> newest) for sparklines
  const patientReports = state.reports
    .filter((r) => r.patientId === report.patientId)
    .slice()
    .reverse();

  const counts = { normal: 0, slightly_off: 0, attention: 0, critical: 0, total: 0 };
  const panelsMap = {};
  const trends = [];

  (report.values || []).forEach((v) => {
    counts[v.status] = (counts[v.status] || 0) + 1;
    counts.total += 1;

    const historyPoints = [];
    patientReports.forEach((pr) => {
      const match = (pr.values || []).find((pv) => pv.key === v.key);
      if (match && match.valueNum != null) {
        historyPoints.push({
          date: pr.shortDate || pr.dateLabel,
          value: match.valueNum,
          display: match.value,
        });
      }
    });

    let trendObj = null;
    if (historyPoints.length >= 2) {
      const prev = historyPoints[historyPoints.length - 2];
      const curr = historyPoints[historyPoints.length - 1];
      const diff = curr.value - prev.value;
      const absDiff = Math.abs(diff);
      const directionWord = absDiff < 0.05 ? 'steady from' : diff > 0 ? 'up from' : 'down from';

      // Determine whether movement is improving, worsening, or stable relative to reference range
      const dist = (val) => {
        if (v.refLow != null && val < v.refLow) return v.refLow - val;
        if (v.refHigh != null && val > v.refHigh) return val - v.refHigh;
        return 0;
      };
      const prevDist = dist(prev.value);
      const currDist = dist(curr.value);
      let direction = 'stable';
      if (currDist < prevDist - 0.05) direction = 'improving';
      else if (currDist > prevDist + 0.05) direction = 'worsening';

      trendObj = {
        key: v.key,
        name: v.name,
        unit: v.unit,
        refLow: v.refLow,
        refHigh: v.refHigh,
        status: v.status,
        points: historyPoints,
        direction,
        changeText: `${v.name} ${curr.display} ${v.unit}, ${directionWord} ${prev.display} (${prev.date})`,
      };
      trends.push(trendObj);
    }

    const row = {
      ...v,
      localName: resolveLangText(v.localNames, lang) || v.name,
      explanationText: resolveLangText(v.explanation, lang),
      bar: computeRangeBar(v.valueNum, v.refLow, v.refHigh),
      trend: trendObj,
    };

    const pName = v.panel || 'Other';
    if (!panelsMap[pName]) panelsMap[pName] = [];
    panelsMap[pName].push(row);
  });

  const panels = Object.entries(panelsMap).map(([name, values]) => {
    values.sort((a, b) => (SEVERITY[b.status] || 0) - (SEVERITY[a.status] || 0));
    const worst = Math.max(...values.map((v) => SEVERITY[v.status] || 0), 0);
    const abnormalCount = values.filter((v) => v.status !== 'normal').length;
    return { name, worst, abnormalCount, values };
  });

  panels.sort((a, b) => {
    if (b.worst !== a.worst) return b.worst - a.worst;
    const ia = PANEL_ORDER.indexOf(a.name);
    const ib = PANEL_ORDER.indexOf(b.name);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  trends.sort((a, b) => (SEVERITY[b.status] || 0) - (SEVERITY[a.status] || 0));

  const briefIds = new Set(report.briefQuestionIds || []);
  const questions = (report.questions || []).map((q) => ({
    id: q.id,
    text: resolveLangText(q.text, lang),
    added: briefIds.has(q.id),
  }));

  const nextSteps = (report.nextSteps || []).map((st) => ({
    ...st,
    text: resolveLangText(st.text, lang),
  }));

  return {
    reportId: report.id,
    patientName: report.patientName,
    patientAge: report.patientAge,
    patientPhone: report.patientPhone,
    patientLanguage: report.patientLanguage,
    caregiverName: report.caregiverName,
    caregiverPhone: report.caregiverPhone,
    medications: report.medications,
    medicalHistory: report.medicalHistory,
    reportName: report.reportName,
    dateLabel: report.dateLabel,
    lab: report.lab,
    orderedBy: report.orderedBy,
    overallStatus: report.overallStatus,
    statusLabel: report.statusLabel,
    isCritical: report.isCritical,
    criticalAcknowledged: report.criticalAcknowledged,
    criticalReason: report.criticalReason,
    doctorAdvice: report.doctorAdvice,
    language: lang,
    summary: buildReportSummary(report, lang),
    counts,
    panels,
    trends,
    questions,
    nextSteps,
    disclaimer: "I'm not a doctor. This explains your report; it does not diagnose.",
  };
}

export async function getPatientReportsList() {
  await delay(60);
  const state = getStoreState();
  const mine = state.reports.filter((r) => r.patientId === state.patient.id);
  const latestDash = mine[0] ? await getReportDashboard(mine[0].id, state.lastLanguage) : null;
  return {
    reports: mine.map((r) => {
      const counts = { normal: 0, slightly_off: 0, attention: 0, critical: 0 };
      (r.values || []).forEach((v) => {
        counts[v.status] = (counts[v.status] || 0) + 1;
      });
      return {
        id: r.id,
        reportName: r.reportName,
        dateLabel: r.dateLabel,
        lab: r.lab,
        orderedBy: r.orderedBy,
        overallStatus: r.overallStatus,
        statusLabel: r.statusLabel,
        counts,
        hasAdvice: Boolean(r.doctorAdvice),
      };
    }),
    keyTrends: latestDash?.trends?.slice(0, 3) || [],
  };
}

export async function toggleReportBriefQuestion(reportId, questionId) {
  await delay(70);
  const next = updateStoreState((s) => {
    const rep = s.reports.find((r) => r.id === reportId);
    if (!rep) return;
    const set = new Set(rep.briefQuestionIds || []);
    if (set.has(questionId)) set.delete(questionId);
    else set.add(questionId);
    rep.briefQuestionIds = Array.from(set);

    // Sync pinned questions into Doctor's Pre-Visit Brief for this patient
    const appt = s.doctorAppointments.find((a) => a.patientId === rep.patientId);
    if (appt?.brief) {
      appt.brief.patientQuestions = (rep.questions || [])
        .filter((q) => set.has(q.id))
        .map((q) => resolveLangText(q.text, 'en'));
    }
  });
  return next;
}

/**
 * Ask a question grounded strictly in the opened report; posts both Q and A into the main chat thread!
 */
export async function askAboutReport(reportId, questionText) {
  const q = (questionText || '').trim();
  if (!q) return null;
  await delay(180);

  const state = getStoreState();
  const lang = detectLanguageByScript(q) !== 'en' ? detectLanguageByScript(q) : state.lastLanguage || 'en';
  const rep = state.reports.find((r) => r.id === reportId) || state.reports[0];

  const lower = q.toLowerCase();
  const matchedVal = (rep?.values || []).find(
    (v) =>
      lower.includes(v.name.toLowerCase()) ||
      lower.includes(v.key.replace('_', ' ')) ||
      (v.key === 'hemoglobin' && /hb|iron|anemia|tired|dizzy|हीमोग्लोबिन|ஹீமோகுளோபின்|హిమోగ్లోబిన్/.test(lower)) ||
      (v.key === 'fasting_glucose' && /sugar|glucose|diabetes|शुगर|சர்க்கரை|షుగర్/.test(lower)) ||
      (v.key === 'ldl' && /cholesterol|ldl|lipid|कोलेस्ट्रॉल|கொழுப்பு|కొలెస్ట్రాల్/.test(lower)) ||
      (v.key === 'tsh' && /thyroid|tsh|थायरॉइड|தைராய்டு|థైరాయిడ్/.test(lower)) ||
      (v.key === 'creatinine' && /kidney|creatinine|गुर्दे|சிறுநீரகம்|కిడ్నీ/.test(lower))
  );

  let answer = '';
  if (matchedVal) {
    answer = `From your ${rep.reportName}: ${resolveLangText(matchedVal.explanation, lang)}`;
  } else {
    answer = `From your ${rep.reportName} (${rep.dateLabel}): ${buildReportSummary(rep, lang)}`;
  }

  const next = updateStoreState((s) => {
    s.lastLanguage = lang;
    s.messages.push(
      {
        id: uid('msg_u'),
        role: 'patient',
        lang,
        text: q,
        timestamp: nowLabel(),
      },
      {
        id: uid('msg_qa'),
        role: 'assistant',
        lang,
        text: answer,
        timestamp: nowLabel(),
      }
    );
  });

  return { state: next, answer, lang };
}
