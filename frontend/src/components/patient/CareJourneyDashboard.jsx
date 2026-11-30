import React, { useRef } from 'react';
import {
  MapPin,
  CalendarPlus,
  RefreshCw,
  Upload,
  FileText,
  Volume2,
  Square,
  Check,
  ArrowRight,
  Users,
  ShieldCheck,
  Clock,
  FlaskConical,
  Stethoscope,
  Sparkles,
} from 'lucide-react';
import {
  Button,
  Card,
  Chip,
  Stepper,
  HandDrawnSprig,
  StethoscopeSketch,
  LabVialSketch,
  ReportFolderSketch,
} from '../ui';
import { MOCK_LABS } from '../../mock/seedData';

function downloadCalendarInvite(doctor) {
  if (!doctor) return;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CareBridge//Appointment//EN',
    'BEGIN:VEVENT',
    `SUMMARY:Doctor Visit — ${doctor.name} (${doctor.specialty})`,
    `LOCATION:${doctor.clinic}, ${doctor.area}`,
    `DESCRIPTION:Confirmed via CareBridge Voice. Fee: Rs. ${doctor.fee}.`,
    'DTSTART:20261201T053000Z',
    'DTEND:20261201T060000Z',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `carebridge-${doctor.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function CareJourneyDashboard({
  state,
  highlightedCards = [],
  speakingTag,
  onFocusComposer,
  onReschedule,
  onBookLab,
  onUploadReport,
  onOpenReport,
  onOpenReportsList,
  onToggleFollowUp,
  onSpeakRecap,
  onStopSpeaking,
  onRequestMedCheck,
  onExitCaregiver,
  onPreviewRecap,
}) {
  const sectionRefs = useRef({});
  const isHighlighted = (key) => highlightedCards.includes(key);

  const scrollToSection = (stepId) => {
    const el = sectionRefs.current[stepId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const patientReports = (state.reports || []).filter(
    (r) => r.patientId === state.patient?.id
  );
  const primaryTest = state.testOrders?.[0] || null;
  const completedFollowUps = (state.followUps || []).filter((f) => f.completed).length;

  const completedSteps = [];
  if (state.symptomSummary) completedSteps.push('symptoms');
  if (state.appointmentStatus?.state === 'confirmed') completedSteps.push('appointment');
  if (primaryTest && primaryTest.status !== 'Ordered') completedSteps.push('tests');
  if (patientReports.length > 0 && state.currentStep >= 3) completedSteps.push('reports');
  if (completedFollowUps >= 2) completedSteps.push('followups');
  if (state.recap) completedSteps.push('recap');

  // Determine the single "Next step for you" action
  const nextStep = (() => {
    if (!state.symptomSummary) {
      return {
        eyebrow: 'Step 1 of 6 · Start in the conversation',
        title: 'Tell CareBridge how you are feeling today',
        body: 'Speak in English, Hindi, Tamil, or Telugu — using your Wispr shortcut or the mic button. We will build your symptom summary and find four clinic slots.',
        cta: 'Start describing symptoms',
        onClick: () => onFocusComposer?.(),
      };
    }
    if (state.appointmentStatus?.state !== 'confirmed') {
      return {
        eyebrow: 'Step 2 of 6 · Doctor slot ready',
        title: 'Choose one of your four doctor options in chat',
        body: 'Say "the second one", "dusra", or "randavathu" — or tap Choose on any option in the conversation.',
        cta: 'Go to conversation',
        onClick: () => onFocusComposer?.(),
      };
    }
    if (primaryTest && primaryTest.status === 'Ordered') {
      return {
        eyebrow: 'Step 3 of 6 · Lab test ordered',
        title: `Book a morning slot for ${primaryTest.testName}`,
        body: 'Pick one of the three nearby NABL labs below with clear prices and home collection options.',
        cta: 'See nearby labs',
        onClick: () => scrollToSection('tests'),
      };
    }
    if (!state.recap) {
      return {
        eyebrow: 'Step 4 of 6 · Review your report',
        title: 'Open your latest lab report with range bars & trends',
        body: 'Hemoglobin is 10.4 g/dL and worth discussing with Dr. Ananya. Hear a plain-language summary or pin questions to your visit brief.',
        cta: 'Open full report',
        onClick: () => patientReports[0] && onOpenReport?.(patientReports[0].id),
      };
    }
    return {
      eyebrow: 'Step 6 of 6 · Post-visit recap ready',
      title: 'Listen to Dr. Ananya’s post-visit care plan',
      body: 'Your medication steps, walking goal, and repeat test date are saved on your timeline.',
      cta: 'Listen to recap',
      onClick: () => onSpeakRecap?.(),
    };
  })();

  return (
    <div className="space-y-6 pb-28 lg:pb-12">
      {/* CAREGIVER MODE BANNER (simplified family view context + consent badge) */}
      {state.caregiverMode && (
        <Card tone="sage" className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#4A5A2A] text-[#F6F1E4]">
                <Users className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-editorial text-xl font-medium text-[#24241E]">
                    Acting for {state.patient?.name}
                  </p>
                  <Chip tone="normal" label="Caregiver consent active" />
                </div>
                <p className="text-sm text-[#4A493F] leading-relaxed">
                  Signed in as family caregiver <strong>{state.patient?.caregiver?.name}</strong> (
                  {state.patient?.caregiver?.relation}). Consent recorded{' '}
                  {state.patient?.caregiver?.consentDate}. Bookings and report sharing are logged as caregiver-assisted.
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={onExitCaregiver}>
              Exit caregiver view
            </Button>
          </div>
        </Card>
      )}

      {/* Editorial Heading */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#4A5A2A]">
            My care journey
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-medium text-[#24241E] sm:text-4xl leading-tight">
            {state.caregiverMode
              ? `${state.patient?.name}’s care at a glance`
              : `Good day, ${state.patient?.name?.split(' ')[0] || 'Lakshmi'}.`}
          </h1>
          <p className="mt-1 text-sm text-[#56554A]">
            Everything updates here as you speak in the conversation on the right.
          </p>
        </div>
        <HandDrawnSprig className="hidden sm:block h-11 w-24 shrink-0" />
      </div>

      {/* (a) 6-STEP JOURNEY STEPPER */}
      <Stepper
        currentStep={state.currentStep}
        completedSteps={completedSteps}
        onSelectStep={(stepId) => scrollToSection(stepId)}
      />

      {/* (b) NEXT STEP FOR YOU — Editorial Anchor Card */}
      <Card tone="sage" className="p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#3F4E22]">
              Next step for you · {nextStep.eyebrow}
            </p>
            <h2 className="font-editorial text-2xl font-medium text-[#24241E] leading-snug">
              {nextStep.title}
            </h2>
            <p className="text-sm leading-relaxed text-[#48473D]">{nextStep.body}</p>
          </div>
          <Button variant="primary" size="md" onClick={nextStep.onClick} className="shrink-0">
            <span>{nextStep.cta}</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </Card>

      {/* ASYMMETRIC EDITORIAL ROW 1: (c) Symptom Summary + (d) Appointment STATUS Card */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* (c) Symptom Summary Card (5 cols) */}
        <div
          ref={(el) => {
            sectionRefs.current.symptoms = el;
          }}
          className="md:col-span-5"
        >
          {state.symptomSummary ? (
            <Card
              tone={state.symptomSummary.redFlags?.length ? 'terracotta' : 'cream'}
              highlighted={isHighlighted('symptoms')}
              className="flex h-full flex-col justify-between p-5 sm:p-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                    Symptom summary
                  </span>
                  <Chip
                    tone={state.symptomSummary.redFlags?.length ? 'critical' : 'normal'}
                    label={
                      state.symptomSummary.redFlags?.length
                        ? 'Urgent red flag'
                        : 'No red flags'
                    }
                  />
                </div>
                <p className="font-editorial text-xl font-medium text-[#24241E] leading-snug">
                  “{state.symptomSummary.chiefComplaint}”
                </p>
                <dl className="grid grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="rounded-xl bg-[#EFE8D6] px-3 py-2">
                    <dt className="text-[#6B695D]">Onset</dt>
                    <dd className="mt-0.5 font-semibold text-[#24241E]">
                      {state.symptomSummary.onset}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#EFE8D6] px-3 py-2">
                    <dt className="text-[#6B695D]">Duration</dt>
                    <dd className="mt-0.5 font-semibold text-[#24241E]">
                      {state.symptomSummary.duration}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#EFE8D6] px-3 py-2">
                    <dt className="text-[#6B695D]">Severity</dt>
                    <dd className="mt-0.5 font-semibold text-[#24241E]">
                      {state.symptomSummary.severity}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#EFE8D6] px-3 py-2">
                    <dt className="text-[#6B695D]">Suggested</dt>
                    <dd className="mt-0.5 font-semibold text-[#4A5A2A]">
                      {state.symptomSummary.suggestedSpecialty}
                    </dd>
                  </div>
                </dl>
              </div>
              <p className="mt-4 border-t border-[#E6DEC9] pt-3 text-[11px] text-[#6B695D]">
                Shared automatically with your chosen doctor’s one-page pre-visit brief.
              </p>
            </Card>
          ) : (
            <Card tone="locked" className="flex h-full flex-col justify-between p-5 sm:p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B695D]">
                    Symptom summary
                  </span>
                  <StethoscopeSketch className="h-10 w-10 opacity-80" />
                </div>
                <h3 className="font-editorial text-xl font-medium text-[#24241E]">
                  Waiting for your voice note
                </h3>
                <p className="text-sm leading-relaxed text-[#56554A]">
                  Share how you feel in the chat — onset, duration, severity, and suggested specialty will appear here automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onFocusComposer?.()}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4A5A2A] hover:underline cursor-pointer"
              >
                Dictate in the chat bar
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Card>
          )}
        </div>

        {/* (d) Appointment STATUS Card ONLY (7 cols — never duplicates the 4 chat option cards) */}
        <div
          ref={(el) => {
            sectionRefs.current.appointment = el;
          }}
          className="md:col-span-7"
        >
          {state.appointmentStatus?.state === 'confirmed' && state.appointmentStatus.doctor ? (
            <Card
              tone="sand"
              highlighted={isHighlighted('appointment')}
              className="flex h-full flex-col justify-between p-5 sm:p-6"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                    <Stethoscope className="h-3.5 w-3.5" />
                    Appointment status
                  </span>
                  <Chip tone="confirmed" label="Confirmed" size="md" />
                </div>

                <div>
                  <h3 className="font-editorial text-2xl font-medium text-[#24241E]">
                    {state.appointmentStatus.doctor.name}
                  </h3>
                  <p className="text-sm text-[#56554A]">
                    {state.appointmentStatus.doctor.specialty} ·{' '}
                    {state.appointmentStatus.doctor.clinic}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 pt-1">
                  <div className="rounded-xl bg-[#FBF8F0] border border-[#E3DCC9] px-3.5 py-2.5">
                    <p className="text-[11px] text-[#6B695D]">Date &amp; time</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#24241E]">
                      {state.appointmentStatus.doctor.slotWeekday} ·{' '}
                      {state.appointmentStatus.doctor.slotTime}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FBF8F0] border border-[#E3DCC9] px-3.5 py-2.5">
                    <p className="text-[11px] text-[#6B695D]">Clinic</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#24241E] truncate">
                      {state.appointmentStatus.doctor.area}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FBF8F0] border border-[#E3DCC9] px-3.5 py-2.5">
                    <p className="text-[11px] text-[#6B695D]">Consultation fee</p>
                    <p className="mt-0.5 text-sm font-semibold text-[#24241E]">
                      ₹{state.appointmentStatus.doctor.fee} · {state.appointmentStatus.doctor.rankLabel}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#DDD4BE] pt-4">
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(
                    `${state.appointmentStatus.doctor.clinic}, ${state.appointmentStatus.doctor.area}, Bengaluru`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#C9BFA9] bg-[#FBF8F0] px-3.5 text-xs font-semibold text-[#24241E] hover:border-[#4A5A2A]"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#4A5A2A]" />
                  Directions
                </a>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadCalendarInvite(state.appointmentStatus.doctor)}
                  className="bg-[#FBF8F0]"
                >
                  <CalendarPlus className="h-3.5 w-3.5 text-[#4A5A2A]" />
                  Add to calendar
                </Button>
                <Button variant="ghost" size="sm" onClick={onReschedule}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Reschedule
                </Button>
              </div>
            </Card>
          ) : state.appointmentStatus?.state === 'choosing' ? (
            <Card
              tone="sand"
              highlighted={isHighlighted('appointment')}
              className="flex h-full flex-col justify-between p-5 sm:p-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                    Appointment status
                  </span>
                  <Chip tone="choosing" label="Choosing slot in chat" />
                </div>
                <h3 className="font-editorial text-2xl font-medium text-[#24241E]">
                  Four doctor options are ready in your conversation
                </h3>
                <p className="text-sm leading-relaxed text-[#56554A]">
                  Pick one by tapping <strong>Choose</strong> in the chat, or simply say{' '}
                  <em>“the second one”</em>, <em>“dusra”</em>, or <em>“randavathu”</em>. Once you confirm Yes, your clinic details and directions lock in here.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#DDD4BE] flex items-center justify-between text-xs text-[#56554A]">
                <span>Mon–Sat clinic hours · ₹350 to ₹650</span>
                <button
                  type="button"
                  onClick={() => onFocusComposer?.()}
                  className="font-semibold text-[#4A5A2A] hover:underline cursor-pointer"
                >
                  Answer in chat →
                </button>
              </div>
            </Card>
          ) : (
            <Card tone="locked" className="flex h-full flex-col justify-between p-5 sm:p-6">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B695D]">
                    Appointment status
                  </span>
                  <Chip tone="neutral" label="Unlocks after symptoms" showDot={false} />
                </div>
                <h3 className="font-editorial text-xl font-medium text-[#24241E]">
                  No visit booked yet
                </h3>
                <p className="text-sm leading-relaxed text-[#56554A]">
                  Once you describe your problem in chat, we will present four clear options (Earliest, Best fit, Lowest cost, and your previous doctor Dr. Ananya Iyer).
                </p>
              </div>
              <p className="mt-4 text-xs text-[#6B695D]">
                Last visit on record: {state.patient?.previousVisit?.doctorName} ·{' '}
                {state.patient?.previousVisit?.lastVisited}
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* (e) TESTS & LABS CARD (Full-width editorial block) */}
      <div
        ref={(el) => {
          sectionRefs.current.tests = el;
        }}
      >
        <Card
          tone="cream"
          highlighted={isHighlighted('tests')}
          className="p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <LabVialSketch className="hidden sm:block h-11 w-11 shrink-0" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                    <FlaskConical className="h-3.5 w-3.5" />
                    Tests &amp; nearby labs
                  </span>
                  {primaryTest && (
                    <Chip
                      tone={
                        primaryTest.status === 'Done'
                          ? 'done'
                          : primaryTest.status === 'Booked'
                          ? 'booked'
                          : 'choosing'
                      }
                      label={primaryTest.status}
                    />
                  )}
                </div>
                <h3 className="font-editorial mt-1 text-2xl font-medium text-[#24241E]">
                  {primaryTest ? primaryTest.testName : 'No lab tests ordered yet'}
                </h3>
              </div>
            </div>
            {primaryTest && (
              <span className="text-xs text-[#6B695D]">
                Ordered by {primaryTest.orderedBy}
              </span>
            )}
          </div>

          {primaryTest && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#EFE8D6] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#4A5A2A]">
                    Why this test
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#24241E]">
                    {primaryTest.whyPlain}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#EFE8D6] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A4426]">
                    Preparation reminder
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#24241E]">
                    {primaryTest.prep}
                  </p>
                  {primaryTest.bookedLab && (
                    <p className="mt-2 text-xs font-semibold text-[#3F4E22]">
                      Booked at {primaryTest.bookedLab} · {primaryTest.bookedSlot} (₹
                      {primaryTest.bookedPrice})
                    </p>
                  )}
                </div>
              </div>

              {/* Nearby Labs List */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {MOCK_LABS.map((lab) => {
                  const price = lab.prices[primaryTest.testName] || lab.prices.default;
                  const isBookedHere = primaryTest.bookedLab === lab.name;
                  return (
                    <div
                      key={lab.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                        isBookedHere
                          ? 'border-[#4A5A2A] bg-[#E8EFE0]'
                          : 'border-[#E0D6C0] bg-[#F6F1E4]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-sm text-[#24241E]">{lab.name}</p>
                          <span className="text-sm font-bold text-[#4A5A2A] tabular-nums">
                            ₹{price}
                          </span>
                        </div>
                        <p className="text-xs text-[#56554A]">
                          {lab.location} · {lab.distanceKm} km
                        </p>
                        <p className="text-xs font-medium text-[#24241E] pt-1">
                          {lab.nextSlot}
                        </p>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-[#E3DCC9]">
                        {isBookedHere ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F4E22]">
                            <Check className="h-3.5 w-3.5" />
                            Slot booked
                          </span>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onBookLab?.(primaryTest.id, lab.id)}
                            className="w-full bg-[#FBF8F0]"
                          >
                            Book lab slot
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* ASYMMETRIC EDITORIAL ROW 2: (f) Reports Card (7 cols) + (g) Follow-ups Checklist (5 cols) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* (f) Reports Card */}
        <div
          ref={(el) => {
            sectionRefs.current.reports = el;
          }}
          className="md:col-span-7"
        >
          <Card
            tone="sand"
            highlighted={isHighlighted('reports')}
            className="flex h-full flex-col justify-between p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <ReportFolderSketch className="hidden sm:block h-11 w-11 shrink-0" />
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                      Lab reports
                    </span>
                    <h3 className="font-editorial text-2xl font-medium text-[#24241E]">
                      Your explained reports
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={onUploadReport} className="bg-[#FBF8F0]">
                    <Upload className="h-3.5 w-3.5 text-[#4A5A2A]" />
                    Upload report
                  </Button>
                </div>
              </div>

              <div className="space-y-2.5">
                {patientReports.slice(0, 3).map((rep) => (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => onOpenReport?.(rep.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#DDD4BE] bg-[#FBF8F0] px-4 py-3.5 text-left transition hover:border-[#4A5A2A] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#24241E] truncate">
                        {rep.reportName}
                      </p>
                      <p className="mt-0.5 text-xs text-[#56554A]">
                        {rep.dateLabel} · {rep.lab}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Chip tone={rep.overallStatus} label={rep.statusLabel} />
                      <FileText className="h-4 w-4 text-[#4A5A2A]" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#DDD4BE] pt-3">
              <span className="text-xs text-[#56554A]">
                Tap any report for range bars &amp; 6-month trends
              </span>
              <button
                type="button"
                onClick={onOpenReportsList}
                className="text-xs font-semibold text-[#4A5A2A] hover:underline cursor-pointer"
              >
                All reports &amp; trends →
              </button>
            </div>
          </Card>
        </div>

        {/* (g) Follow-ups Checklist */}
        <div
          ref={(el) => {
            sectionRefs.current.followups = el;
          }}
          className="md:col-span-5"
        >
          <Card
            tone="cream"
            highlighted={isHighlighted('followups')}
            className="flex h-full flex-col justify-between p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                  <Clock className="h-3.5 w-3.5" />
                  Follow-ups
                </span>
                <span className="text-xs font-semibold text-[#56554A]">
                  {completedFollowUps}/{state.followUps?.length || 0} done
                </span>
              </div>

              <ul className="space-y-2">
                {(state.followUps || []).map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onToggleFollowUp?.(item.id)}
                      className={`flex w-full items-start gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                        item.completed
                          ? 'border-[#C5D3AE] bg-[#E8EFE0]/70'
                          : 'border-[#E4DCC9] bg-[#F6F1E4] hover:border-[#4A5A2A]/60'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          item.completed
                            ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4]'
                            : 'border-[#B8AE99] bg-[#FBF8F0]'
                        }`}
                      >
                        {item.completed && <Check className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-semibold leading-snug ${
                            item.completed ? 'text-[#56554A] line-through' : 'text-[#24241E]'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B695D]">{item.dueLabel}</p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={onRequestMedCheck}
              className="border-t border-[#E6DEC9] pt-3 text-left text-xs font-semibold text-[#4A5A2A] hover:underline cursor-pointer"
            >
              Run spoken medicine check in chat →
            </button>
          </Card>
        </div>
      </div>

      {/* (h) POST-VISIT RECAP CARD */}
      <div
        ref={(el) => {
          sectionRefs.current.recap = el;
        }}
      >
        {state.recap ? (
          <Card
            tone="sage"
            highlighted={isHighlighted('recap')}
            className="p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#3F4E22]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Post-visit voice recap · {state.recap.dateLabel}
                </span>
                <h3 className="font-editorial mt-1 text-2xl font-medium text-[#24241E]">
                  Notes from {state.recap.doctorName}
                </h3>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  speakingTag === 'recap_card' ? onStopSpeaking?.() : onSpeakRecap?.()
                }
              >
                {speakingTag === 'recap_card' ? (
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
              </Button>
            </div>

            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(state.recap.bullets || []).map((b, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl bg-[#FBF8F0] border border-[#CFD9BC] px-3.5 py-2.5 text-sm text-[#24241E]"
                >
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4A5A2A]" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <Card tone="locked" className="p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B695D]">
                  Post-visit recap · Unlocks after your visit or report review
                </span>
                <h3 className="font-editorial text-xl font-medium text-[#24241E]">
                  Your spoken doctor summary will live here
                </h3>
                <p className="text-sm text-[#56554A]">
                  Whenever Dr. Ananya saves visit notes or report advice, you can replay it in your own language anytime.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={onPreviewRecap} className="shrink-0 bg-[#FBF8F0]">
                Preview sample recap
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
