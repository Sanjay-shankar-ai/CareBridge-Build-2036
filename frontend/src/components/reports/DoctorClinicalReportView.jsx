import React, { useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Volume2,
  Square,
  Download,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  PhoneCall,
  Plus,
  Check,
  Send,
  Loader2,
  Stethoscope,
  Sparkles,
  FlaskConical,
  X,
  Pill,
  UserRound,
  HeartHandshake,
  ClipboardList,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { RangeBar, StatusChip, TrendSparkline } from './RangeBarAndSparkline';

const LANG_OPTIONS = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'ta', label: 'த' },
  { code: 'te', label: 'తె' },
];

const LANG_NAMES = {
  en: 'English',
  hi: 'Hindi',
  ta: 'Tamil',
  te: 'Telugu',
};

const DIRECTION_BADGES = {
  improving: { label: 'Improving', cls: 'bg-[#E6ECDB] text-[#3F4E22]' },
  worsening: { label: 'Watch closely', cls: 'bg-[#F6E4DC] text-[#9A4426]' },
  stable: { label: 'Steady', cls: 'bg-[#EFE8D6] text-[#56554A]' },
};

function buildClinicalPresets(dashboard) {
  const allVals = (dashboard?.panels || []).flatMap((p) => p.values || []);
  const keys = new Set(allVals.map((v) => v.key));
  const hasCritical = Boolean(dashboard?.critical_alert);
  const hasHighK = allVals.some(
    (v) => v.key === 'potassium' && (v.status === 'critical' || v.direction === 'high')
  );
  const hasLowHb = allVals.some(
    (v) => v.key === 'hemoglobin' && v.direction === 'low'
  );
  const hasHighSugar = allVals.some(
    (v) => (v.key === 'fasting_glucose' || v.key === 'hba1c') && v.direction === 'high'
  );
  const hasHighLipid = allVals.some(
    (v) => (v.key === 'ldl' || v.key === 'triglycerides' || v.key === 'total_cholesterol') && v.direction === 'high'
  );

  const chips = [];
  if (hasCritical) {
    chips.push({
      label: 'Urgent OPD review today',
      text: 'Please visit the clinic urgently today for an in-person clinical evaluation.',
    });
  }
  if (hasHighK) {
    chips.push(
      {
        label: 'Stat 12-lead ECG',
        text: 'Get a 12-lead ECG done immediately today to check heart rhythm.',
      },
      {
        label: 'Hold ARB / K+ meds',
        text: 'Temporarily hold Telmisartan and avoid any potassium supplements until reviewed.',
      },
      {
        label: 'Low-potassium diet',
        text: 'Follow a low-potassium diet (avoid coconut water, bananas, orange juice, raw tomato).',
      },
      {
        label: 'Repeat K+ in 48h',
        text: 'Repeat serum potassium and kidney function test in 48 hours.',
      }
    );
  }
  if (hasLowHb) {
    chips.push({
      label: 'Oral iron + repeat CBC',
      text: 'Start iron-rich meals and ferrous ascorbate once daily after lunch for 30 days; repeat CBC in 4–6 weeks.',
    });
  }
  if (hasHighSugar) {
    chips.push({
      label: 'Glycemic diet & recheck',
      text: 'Limit refined carbs and sugary drinks, walk 30 minutes daily, and repeat fasting sugar in 6 weeks.',
    });
  }
  if (hasHighLipid) {
    chips.push({
      label: 'Heart-healthy diet',
      text: 'Reduce fried foods and saturated fats; repeat lipid profile in 3 months.',
    });
  }
  if (!hasCritical && chips.length < 3) {
    chips.push(
      {
        label: 'Follow-up in 2 weeks',
        text: 'Book a routine follow-up visit in 2 weeks to review progress.',
      },
      {
        label: 'Continue current meds',
        text: 'Continue your current medications as prescribed without skipping doses.',
      }
    );
  }
  if (keys.size === 0 && chips.length === 0) {
    chips.push({
      label: 'Routine follow-up',
      text: 'Results reviewed. Continue your regular routine and check in at your next visit.',
    });
  }
  return chips.slice(0, 5);
}

export default function DoctorClinicalReportView({
  dashboard,
  loading,
  error,
  lang,
  setLang,
  speakingTag,
  speakText,
  stopSpeaking,
  onClose,
  adviceText,
  setAdviceText,
  savingAdvice,
  adviceSavedRecap,
  handleSaveDoctorAdvice,
  acknowledging,
  handleAcknowledgeCritical,
  handleDownloadPdf,
  downloadingPdf,
  expandedKeys,
  toggleRow,
}) {
  const adviceInputRef = useRef(null);

  const allValues = useMemo(
    () => (dashboard?.panels || []).flatMap((p) => p.values || []),
    [dashboard]
  );

  const presets = useMemo(() => buildClinicalPresets(dashboard), [dashboard]);

  const hasHighPotassium = useMemo(
    () =>
      allValues.some(
        (v) => v.key === 'potassium' && (v.status === 'critical' || v.direction === 'high')
      ),
    [allValues]
  );

  const hasArbInteraction = useMemo(() => {
    if (!hasHighPotassium || !dashboard?.medications) return false;
    return /telmisartan|losartan|olmesartan|valsartan|enalapril|ramipril|lisinopril|spironolactone/i.test(
      dashboard.medications
    );
  }, [hasHighPotassium, dashboard?.medications]);

  const sortedQuestions = useMemo(() => {
    const qs = [...(dashboard?.questions || [])];
    qs.sort((a, b) => Number(Boolean(b.added)) - Number(Boolean(a.added)));
    return qs;
  }, [dashboard]);

  const appendAdvice = (snippet) => {
    setAdviceText((prev) => {
      const trimmed = (prev || '').trim();
      if (!trimmed) return snippet;
      if (trimmed.toLowerCase().includes(snippet.toLowerCase())) return trimmed;
      return `${trimmed} ${snippet}`;
    });
    setTimeout(() => adviceInputRef.current?.focus(), 40);
  };

  const outOfRangeCount =
    (dashboard?.counts?.slightly_off || 0) + (dashboard?.counts?.attention || 0);
  const patientLangName =
    LANG_NAMES[dashboard?.patient_language] ||
    (dashboard?.patient_language || 'EN').toUpperCase();

  return (
    <>
      {/* Top Clinical Chrome */}
      <div className="shrink-0 bg-[#EFE8D6] border-b border-[#D8CEB8] px-4 sm:px-7 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose?.();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C9BFA9] bg-[#F6F1E4] px-3.5 py-1.5 text-xs font-semibold text-[#24241E] hover:border-[#4A5A2A] hover:text-[#4A5A2A] transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to clinic desk</span>
          </button>

          <div className="hidden md:flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E2E7D5] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#3F4E22]">
              <Stethoscope className="h-3 w-3" />
              Clinical Lab Desk
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Language preview selector */}
          <div className="hidden sm:flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#56554A]">Patient view:</span>
            <div
              className="inline-flex items-center rounded-full border border-[#D4CCB8] bg-[#F6F1E4] p-0.5"
              aria-label="Preview patient language"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setLang(opt.code);
                  }}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    lang === opt.code
                      ? 'bg-[#4A5A2A] text-[#F6F1E4]'
                      : 'text-[#56554A] hover:text-[#24241E]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf || !dashboard}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C9BFA9] bg-[#F6F1E4] px-3.5 py-1.5 text-xs font-semibold text-[#24241E] hover:border-[#4A5A2A] hover:text-[#4A5A2A] disabled:opacity-50 transition cursor-pointer"
          >
            {downloadingPdf ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">PDF</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose?.();
            }}
            aria-label="Close clinical report"
            className="h-8 w-8 rounded-full border border-[#C9BFA9] bg-[#F6F1E4] flex items-center justify-center text-[#56554A] hover:text-[#24241E] hover:border-[#4A5A2A] transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Clinical Body */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 space-y-6 bg-[#F6F1E4]">
        {loading && !dashboard && (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-[#56554A]">
            <Loader2 className="h-6 w-6 animate-spin text-[#4A5A2A]" />
            <p className="text-sm font-medium">Loading clinical report desk…</p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-[#DBA495] bg-[#F6E4DC] px-4 py-3 text-sm text-[#842B1A]">
            {error}
          </div>
        )}

        {dashboard && (
          <>
            {/* 1. REPORT MASTHEAD */}
            <header className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                  <span>{dashboard.date_label}</span>
                  <span className="text-[#B8AE99]">•</span>
                  <span>{dashboard.lab}</span>
                  <span className="text-[#B8AE99]">•</span>
                  <span>Ordered by {dashboard.ordered_by}</span>
                </div>
                <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#24241E] leading-tight">
                  {dashboard.report_name}
                </h1>
              </div>

              <StatusChip
                status={dashboard.overall_status}
                label={dashboard.status_label}
                size="md"
              />
            </header>

            {/* 2. PATIENT DEMOGRAPHICS & CLINICAL CONTEXT BAR */}
            <section className="rounded-2xl border border-[#DDD4BE] bg-[#EFE8D6] p-4 sm:p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Patient */}
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                    <UserRound className="h-3 w-3" />
                    Patient
                  </p>
                  <p className="font-editorial text-lg font-semibold text-[#24241E] leading-snug">
                    {dashboard.patient_name || 'Patient'}
                    {dashboard.patient_age ? `, ${dashboard.patient_age}y` : ''}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {dashboard.patient_phone && (
                      <a
                        href={`tel:${dashboard.patient_phone}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A5A2A] hover:underline"
                      >
                        <PhoneCall className="h-3 w-3" />
                        {dashboard.patient_phone}
                      </a>
                    )}
                    <span className="rounded-full bg-[#F6F1E4] border border-[#D8CEB8] px-2 py-0.5 text-[10px] font-semibold text-[#56554A]">
                      {patientLangName}
                    </span>
                  </div>
                </div>

                {/* Caregiver */}
                <div className="space-y-1 sm:border-l sm:border-[#DDD4BE] sm:pl-4">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#56554A]">
                    <HeartHandshake className="h-3 w-3" />
                    Family Caregiver
                  </p>
                  <p className="text-sm font-semibold text-[#24241E] leading-snug">
                    {dashboard.caregiver_name || 'Not listed'}
                  </p>
                  {dashboard.caregiver_phone && (
                    <a
                      href={`tel:${dashboard.caregiver_phone}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A5A2A] hover:underline pt-0.5"
                    >
                      <PhoneCall className="h-3 w-3" />
                      {dashboard.caregiver_phone}
                    </a>
                  )}
                </div>

                {/* Active Medications */}
                <div className="space-y-1 lg:border-l lg:border-[#DDD4BE] lg:pl-4">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A4426]">
                    <Pill className="h-3 w-3" />
                    Active Medications
                  </p>
                  <p className="text-xs font-medium text-[#24241E] leading-relaxed">
                    {dashboard.medications || 'None recorded'}
                  </p>
                  {hasArbInteraction && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#F5D8CF] border border-[#DBA495] px-2 py-0.5 text-[10px] font-bold text-[#842B1A]">
                      ⚠ ARB/ACE-i: K+ retention risk
                    </span>
                  )}
                </div>

                {/* Medical History */}
                <div className="space-y-1 sm:border-l sm:border-[#DDD4BE] sm:pl-4">
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#56554A]">
                    <ClipboardList className="h-3 w-3" />
                    Known History
                  </p>
                  <p className="text-xs font-medium text-[#24241E] leading-relaxed">
                    {dashboard.medical_history || 'No chronic history recorded'}
                  </p>
                </div>
              </div>
            </section>

            {/* 3. CRITICAL LABORATORY ALERT HERO (compact, doctor-tailored) */}
            {dashboard.critical_alert && (
              <section className="rounded-2xl border border-[#C97860] border-l-4 border-l-[#8D2E1D] bg-[#F7E5DF] p-5 space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-xl bg-[#8D2E1D] text-[#F6F1E4] flex items-center justify-center shrink-0 mt-0.5">
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                    <div className="space-y-0.5">
                      <h2 className="font-editorial text-lg sm:text-xl font-semibold text-[#6F2214] leading-snug">
                        Critical Laboratory Alert · Immediate Clinical Review
                      </h2>
                      <p className="text-sm font-semibold text-[#842B1A]">
                        {dashboard.critical_alert.reason}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {dashboard.critical_alert.acknowledged_by_doctor ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6ECDB] border border-[#C5D3AE] px-3.5 py-1.5 text-xs font-bold text-[#3F4E22]">
                        <Check className="h-3.5 w-3.5" />
                        Alert Acknowledged
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleAcknowledgeCritical}
                        disabled={acknowledging}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#8D2E1D] text-[#F6F1E4] px-4 py-2 text-xs font-bold hover:bg-[#742416] disabled:opacity-60 transition cursor-pointer shadow-sm"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {acknowledging ? 'Acknowledging…' : 'Acknowledge Alert'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Context-aware Clinical Guidance */}
                <div className="rounded-xl bg-[#FBF6F1] border border-[#E6C5B8] px-4 py-3 text-xs text-[#5A1E13] leading-relaxed">
                  {hasHighPotassium ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
                      <p>
                        <strong className="text-[#7A291A]">Cardiac Risk:</strong> Severe hyperkalemia (&gt;6.0 mEq/L) — evaluate STAT 12-lead ECG for peaked T-waves or QRS widening.
                      </p>
                      <p>
                        <strong className="text-[#7A291A]">Medication Check:</strong>{' '}
                        {hasArbInteraction
                          ? 'Patient is on an ARB/ACE-i (impairs K+ excretion). Consider holding dose & urgent repeat electrolytes.'
                          : 'Review ACE-i, ARBs, NSAIDs, and potassium-sparing diuretics; arrange same-day clinical review.'}
                      </p>
                    </div>
                  ) : (
                    <p>
                      <strong className="text-[#7A291A]">Recommended Action:</strong> Critical threshold exceeded. Contact the patient or family caregiver directly to screen for urgent symptoms and coordinate same-day evaluation.
                    </p>
                  )}
                </div>

                {/* Direct Clinician Actions */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {dashboard.patient_phone && (
                    <a
                      href={`tel:${dashboard.patient_phone}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#8D2E1D] text-[#F6F1E4] px-4 py-2 text-xs font-semibold hover:bg-[#742416] transition"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      Call Patient ({dashboard.patient_phone})
                    </a>
                  )}
                  {dashboard.caregiver_phone && (
                    <a
                      href={`tel:${dashboard.caregiver_phone}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#8D2E1D] bg-[#FBF8F0] text-[#8D2E1D] px-4 py-2 text-xs font-semibold hover:bg-[#F5E5DC] transition"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      Call Caregiver
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      appendAdvice(
                        hasHighPotassium
                          ? 'Urgent clinic review today for high potassium. Get a 12-lead ECG, temporarily hold Telmisartan, avoid coconut water and bananas, and repeat electrolytes in 48 hours.'
                          : 'Urgent in-clinic review advised today based on your lab report.'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#C97860] bg-[#F6F1E4] text-[#7A291A] px-3.5 py-2 text-xs font-semibold hover:bg-[#EFE8D6] transition cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Draft urgent plan in advice box
                  </button>
                </div>
              </section>
            )}

            {/* 4. CLINICAL EXECUTIVE SUMMARY + COUNTS */}
            <section className="rounded-2xl bg-[#EFE8D6] border border-[#DDD4BE] p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#DFD6C0]">
                <h2 className="font-editorial text-lg font-semibold text-[#24241E] flex items-center gap-2">
                  <Stethoscope className="h-4 w-4 text-[#4A5A2A]" />
                  Clinical Executive Summary
                </h2>

                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  {(dashboard.counts?.critical || 0) > 0 && (
                    <span className="rounded-full bg-[#F5D8CF] border border-[#DBA495] text-[#842B1A] px-3 py-0.5">
                      {dashboard.counts.critical} Critical
                    </span>
                  )}
                  {outOfRangeCount > 0 && (
                    <span className="rounded-full bg-[#F3E7CC] border border-[#DFC793] text-[#7D5A18] px-3 py-0.5">
                      {outOfRangeCount} Out of Range
                    </span>
                  )}
                  <span className="rounded-full bg-[#E6ECDB] border border-[#C5D3AE] text-[#3F4E22] px-3 py-0.5">
                    {dashboard.counts?.normal || 0} Normal
                  </span>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#24241E]">{dashboard.summary}</p>

              {dashboard.doctor_advice && (
                <div className="rounded-xl border border-[#C5D3AE] bg-[#E8EFE0] px-4 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F4E22] inline-flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5" />
                      Active Clinician Advice Sent to Patient
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(dashboard.doctor_advice, 'doctor_advice', dashboard.language)
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F4E22] hover:underline cursor-pointer"
                    >
                      {speakingTag === 'doctor_advice' ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" />
                          Listen
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-[#24241E] leading-relaxed">
                    {dashboard.doctor_advice}
                  </p>
                </div>
              )}
            </section>

            {/* 5. STRUCTURED DIAGNOSTIC RESULTS TABLE (grouped by panel) */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-editorial text-xl font-semibold text-[#24241E] flex items-center gap-2">
                  <FlaskConical className="h-5 w-5 text-[#4A5A2A]" />
                  Diagnostic Parameters
                  <span className="rounded-full bg-[#EFE8D6] border border-[#DDD4BE] px-2.5 py-0.5 text-xs font-sans font-semibold text-[#56554A]">
                    {allValues.length}
                  </span>
                </h2>
                <span className="text-xs text-[#6B695D]">
                  Abnormal results pinned first · Click any row for notes &amp; quick-add
                </span>
              </div>

              {(dashboard.panels || []).map((panel) => (
                <div
                  key={panel.name}
                  className="rounded-2xl border border-[#DDD4BE] bg-[#FBF8F0] overflow-hidden shadow-xs"
                >
                  {/* Panel Header */}
                  <div className="bg-[#EFE8D6] px-5 py-2.5 border-b border-[#DFD6C0] flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                      {panel.name} Panel
                    </h3>
                    {panel.abnormal_count > 0 ? (
                      <span className="rounded-full bg-[#F6E4DC] border border-[#E4BFB0] px-2.5 py-0.5 text-[11px] font-semibold text-[#842B1A]">
                        {panel.abnormal_count} outside reference range
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#E6ECDB] px-2.5 py-0.5 text-[11px] font-semibold text-[#3F4E22]">
                        Within range
                      </span>
                    )}
                  </div>

                  {/* Desktop Column Headers */}
                  <div className="hidden md:grid md:grid-cols-12 gap-4 px-5 py-2 bg-[#F6F1E4]/80 border-b border-[#EAE2CF] text-[10px] font-bold uppercase tracking-wider text-[#6B695D]">
                    <div className="col-span-4">Parameter</div>
                    <div className="col-span-2">Observed Value</div>
                    <div className="col-span-4">Reference Scale</div>
                    <div className="col-span-2 text-right">Status</div>
                  </div>

                  {/* Parameter Rows */}
                  <div className="divide-y divide-[#EAE2CF]">
                    {(panel.values || []).map((val) => {
                      const isOpen = expandedKeys.has(val.key);
                      const isCritical = val.status === 'critical';
                      const isAbnormal = val.status !== 'normal';
                      const showLocalSub =
                        val.local_name &&
                        val.local_name.toLowerCase() !== val.name.toLowerCase();

                      const leftBorder = isCritical
                        ? 'border-l-4 border-l-[#8D2E1D] bg-[#FBF0EC]/65 hover:bg-[#FBF0EC]'
                        : isAbnormal
                        ? 'border-l-4 border-l-[#C48B2C] bg-[#FAF6EA]/65 hover:bg-[#FAF6EA]'
                        : 'border-l-4 border-l-transparent hover:bg-[#F6F1E4]/50';

                      return (
                        <div key={val.key} className={`transition-colors ${leftBorder}`}>
                          <button
                            type="button"
                            onClick={() => toggleRow(val.key)}
                            aria-expanded={isOpen}
                            className="w-full text-left px-5 py-3.5 cursor-pointer"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-3 md:gap-4">
                              {/* Parameter Name */}
                              <div className="md:col-span-4 min-w-0">
                                <p className="font-semibold text-[15px] text-[#24241E] truncate">
                                  {val.name}
                                </p>
                                {showLocalSub && (
                                  <p className="text-xs text-[#6B695D] truncate">
                                    Patient label: {val.local_name}
                                  </p>
                                )}
                              </div>

                              {/* Observed Value & Reference */}
                              <div className="md:col-span-2">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`text-base font-bold tabular-nums ${
                                      isCritical
                                        ? 'text-[#842B1A]'
                                        : isAbnormal
                                        ? 'text-[#8C5B14]'
                                        : 'text-[#24241E]'
                                    }`}
                                  >
                                    {val.value}
                                  </span>
                                  <span className="text-xs font-medium text-[#56554A]">
                                    {val.unit}
                                  </span>
                                  {val.direction === 'high' && (
                                    <ArrowUp className="h-3.5 w-3.5 text-[#8D2E1D] shrink-0" />
                                  )}
                                  {val.direction === 'low' && (
                                    <ArrowDown className="h-3.5 w-3.5 text-[#9A4426] shrink-0" />
                                  )}
                                </div>
                                <p className="text-[11px] text-[#6B695D] tabular-nums">
                                  Ref: {val.ref_range_text || 'See lab'}
                                </p>
                              </div>

                              {/* Visual Range Bar */}
                              <div className="md:col-span-4 w-full">
                                <RangeBar bar={val.bar} status={val.status} />
                              </div>

                              {/* Status Chip + Expand */}
                              <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2">
                                <StatusChip status={val.status} label={val.status_label} />
                                {isOpen ? (
                                  <ChevronUp className="h-4 w-4 text-[#6B695D] shrink-0" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 text-[#6B695D] shrink-0" />
                                )}
                              </div>
                            </div>
                          </button>

                          {/* Expandable Clinical Detail Drawer */}
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.16 }}
                                className="overflow-hidden"
                              >
                                <div className="px-5 pb-4 pt-3 border-t border-[#EAE2CF] bg-[#F5EFE0]/75 flex flex-wrap items-start justify-between gap-4">
                                  <div className="space-y-1 max-w-2xl">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A2A]">
                                      Patient-Facing Explanation Preview ({LANG_NAMES[lang] || lang.toUpperCase()})
                                    </p>
                                    <p className="text-xs sm:text-sm text-[#24241E] leading-relaxed">
                                      {val.explanation}
                                    </p>
                                    {val.trend?.change_text && (
                                      <p className="text-xs font-semibold text-[#56554A] pt-1">
                                        Prior comparison: {val.trend.change_text}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        appendAdvice(
                                          `Follow up on ${val.name} (${val.value} ${val.unit}, ref ${val.ref_range_text || 'normal'}).`
                                        );
                                      }}
                                      className="inline-flex items-center gap-1 rounded-full border border-[#C9BFA9] bg-[#FBF8F0] px-3 py-1.5 text-xs font-semibold text-[#4A5A2A] hover:border-[#4A5A2A] transition cursor-pointer"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                      Add to advice
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        speakText(val.spoken_line, `val_${val.key}`, dashboard.language);
                                      }}
                                      aria-label={`Preview audio for ${val.name}`}
                                      className={`h-8 w-8 rounded-full flex items-center justify-center border transition cursor-pointer ${
                                        speakingTag === `val_${val.key}`
                                          ? 'bg-[#4A5A2A] text-[#F6F1E4] border-[#4A5A2A]'
                                          : 'bg-[#FBF8F0] text-[#4A5A2A] border-[#D2C9B4] hover:border-[#4A5A2A]'
                                      }`}
                                    >
                                      {speakingTag === `val_${val.key}` ? (
                                        <Square className="h-3 w-3 fill-current" />
                                      ) : (
                                        <Volume2 className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>

            {/* 6. LONGITUDINAL TRENDS (when historical reports exist) */}
            {(dashboard.trends || []).length > 0 && (
              <section className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-editorial text-xl font-semibold text-[#24241E]">
                    Longitudinal Parameter Trends
                  </h2>
                  <span className="text-xs text-[#6B695D]">Shaded band = reference interval</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {dashboard.trends.slice(0, 6).map((tr) => {
                    const badge = DIRECTION_BADGES[tr.direction] || DIRECTION_BADGES.stable;
                    return (
                      <div
                        key={tr.key}
                        className="rounded-2xl bg-[#FBF8F0] border border-[#DDD4BE] p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm text-[#24241E]">{tr.name}</p>
                            <p className="text-xs text-[#56554A] mt-0.5 leading-snug">
                              {tr.change_text}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 text-[10px] font-bold px-2.5 py-0.5 rounded-full ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <TrendSparkline
                          points={tr.points}
                          refLow={tr.ref_low}
                          refHigh={tr.ref_high}
                          status={tr.status}
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 7. PATIENT PRE-VISIT QUESTIONS */}
            {sortedQuestions.length > 0 && (
              <section className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-editorial text-xl font-semibold text-[#24241E]">
                    Patient Questions for This Visit
                  </h2>
                  <span className="text-xs text-[#6B695D]">
                    Highlighted questions were pinned by {dashboard.patient_name} to their visit brief
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {sortedQuestions.map((q) => (
                    <div
                      key={q.id}
                      className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
                        q.added
                          ? 'bg-[#E8EFE0] border-[#B8C89E]'
                          : 'bg-[#FBF8F0] border-[#E4DCC9]'
                      }`}
                    >
                      <p className="text-sm text-[#24241E] leading-relaxed flex-1">“{q.text}”</p>
                      {q.added && (
                        <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#4A5A2A] text-[#F6F1E4] px-3 py-1 text-[11px] font-semibold">
                          <Check className="h-3 w-3" />
                          Added to Visit Brief
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 8. CLINICAL FOOTER */}
            <footer className="pt-3 pb-2 border-t border-[#E3DCC9] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#6B695D]">
                {dashboard.disclaimer ||
                  'CareBridge Clinical Laboratory Module · Verified NABL Reference Ranges'}
              </p>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#C9BFA9] bg-[#FBF8F0] px-4 py-1.5 text-xs font-semibold text-[#24241E] hover:border-[#4A5A2A] hover:text-[#4A5A2A] transition cursor-pointer"
              >
                {downloadingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Download Official PDF
              </button>
            </footer>
          </>
        )}
      </div>

      {/* DOCKED CLINICAL ADVICE & SPOKEN RECAP STUDIO */}
      {dashboard && (
        <form
          onSubmit={handleSaveDoctorAdvice}
          className="shrink-0 border-t border-[#D4CCB8] bg-[#EFE8D6] px-4 sm:px-7 py-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="doctor-report-advice"
              className="text-xs font-bold uppercase tracking-wider text-[#3F4E22] inline-flex items-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Clinical Advice &amp; Spoken Patient Recap
              <span className="font-normal normal-case tracking-normal text-[#56554A]">
                · auto-spoken to {dashboard.patient_name} in {patientLangName}
              </span>
            </label>

            {adviceSavedRecap && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#4A5A2A] text-[#F6F1E4] px-3 py-0.5 text-[11px] font-semibold">
                <Check className="h-3 w-3" />
                Sent to patient recap
              </span>
            )}
          </div>

          {/* 1-click Clinical Order Chips */}
          {presets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#56554A] mr-1">Quick orders:</span>
              {presets.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => appendAdvice(chip.text)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#C9BFA9] bg-[#FBF8F0] px-2.5 py-1 text-[11px] font-semibold text-[#24241E] hover:border-[#4A5A2A] hover:bg-[#E8EFE0] transition cursor-pointer"
                >
                  <Plus className="h-3 w-3 text-[#4A5A2A]" />
                  {chip.label}
                </button>
              ))}
            </div>
          )}

          {/* Dispatched Spoken Recap Preview */}
          {adviceSavedRecap?.spoken_recap && (
            <div className="rounded-xl bg-[#E8EFE0] border border-[#BFCF9F] px-3.5 py-2 flex items-start justify-between gap-3">
              <p className="text-xs text-[#24241E] leading-relaxed">
                <span className="font-bold text-[#3F4E22]">Spoken recap delivered: </span>
                “{adviceSavedRecap.spoken_recap}”
              </p>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    adviceSavedRecap.spoken_recap,
                    'recap_preview',
                    dashboard.patient_language || lang
                  )
                }
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#4A5A2A] text-[#F6F1E4] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#37451D] cursor-pointer"
              >
                {speakingTag === 'recap_preview' ? (
                  <>
                    <Square className="h-2.5 w-2.5 fill-current" />
                    Stop
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3 w-3" />
                    Audit audio
                  </>
                )}
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
            <textarea
              ref={adviceInputRef}
              id="doctor-report-advice"
              rows={2}
              value={adviceText}
              onChange={(e) => setAdviceText(e.target.value)}
              placeholder="Write clinical advice, medication adjustments, diet guidance, or repeat test timing…"
              className="flex-1 resize-none rounded-2xl border border-[#C9BFA9] bg-[#FBF8F0] px-4 py-2.5 text-sm text-[#24241E] placeholder:text-[#7E7B6F] focus:outline-none focus:border-[#4A5A2A]"
            />
            <button
              type="submit"
              disabled={!adviceText.trim() || savingAdvice}
              className="h-11 px-5 rounded-full bg-[#4A5A2A] text-[#F6F1E4] text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-[#37451D] disabled:opacity-45 transition cursor-pointer shrink-0 shadow-xs"
            >
              {savingAdvice ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Sending recap…
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Save &amp; Send Recap
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
