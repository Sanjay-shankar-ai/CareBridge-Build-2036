import React, { useEffect, useState } from 'react';
import {
  PhoneCall,
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  FileText,
  Volume2,
  Square,
  Send,
  Sparkles,
  Check,
} from 'lucide-react';
import { Button, Card, Chip } from '../ui';
import { ttsService } from '../../services/tts';

const STATUS_META = {
  confirmed: { label: 'Confirmed', tone: 'confirmed' },
  in_clinic: { label: 'In clinic', tone: 'choosing' },
  completed: { label: 'Completed', tone: 'done' },
  pending: { label: 'Pending', tone: 'neutral' },
};

const LANG_NAMES = {
  en: 'English',
  hi: 'Hindi',
  ta: 'Tamil',
  te: 'Telugu',
};

export default function DoctorTodayView({
  appointments = [],
  testCatalog = [],
  doctorName = 'Dr. Ananya Iyer',
  selectedApptId,
  onSelectAppt,
  onOrderTest,
  onSavePostVisitNote,
  onOpenPatientReport,
}) {
  const selected =
    appointments.find((a) => a.id === selectedApptId) || appointments[0] || null;

  // Test order form state
  const [testName, setTestName] = useState(testCatalog[0]?.name || 'Complete Blood Count (CBC) & Iron');
  const [urgency, setUrgency] = useState('soon');
  const [prep, setPrep] = useState(testCatalog[0]?.prep || '');
  const [ordering, setOrdering] = useState(false);

  // Post-visit note state
  const [notes, setNotes] = useState(selected?.postVisitNotes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [speakingTag, setSpeakingTag] = useState(null);

  useEffect(() => {
    setNotes(selected?.postVisitNotes || '');
  }, [selected?.id, selected?.postVisitNotes]);

  useEffect(() => {
    return ttsService.subscribe((st) => setSpeakingTag(st.active ? st.tag : null));
  }, []);

  const activeCatalogEntry =
    testCatalog.find((t) => t.name === testName) || testCatalog[0] || {};

  const handleSelectTest = (nextName) => {
    setTestName(nextName);
    const match = testCatalog.find((t) => t.name === nextName);
    if (match) setPrep(match.prep);
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (!selected || !testName) return;
    setOrdering(true);
    try {
      await onOrderTest?.({
        patientId: selected.patientId,
        testName,
        urgency,
        prep,
        whyPlain: activeCatalogEntry.whyPatient,
      });
    } finally {
      setOrdering(false);
    }
  };

  const handleSubmitNotes = async (e) => {
    e.preventDefault();
    if (!selected || !notes.trim()) return;
    setSavingNotes(true);
    try {
      await onSavePostVisitNote?.({
        appointmentId: selected.id,
        notes: notes.trim(),
      });
    } finally {
      setSavingNotes(false);
    }
  };

  const liveRecapPreview = notes.trim()
    ? `Here is your post-visit recap from ${doctorName}: ${notes.trim()}`
    : selected?.voiceRecap?.text ||
      'Type your post-visit guidance above to preview the spoken recap the patient will hear on their timeline.';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4A5A2A]">
            Today’s clinic schedule
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-medium text-[#24241E]">
            Appointments &amp; one-page pre-visit briefs
          </h1>
        </div>
        <Chip tone="normal" label={`${appointments.length} visits today`} size="md" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left column: Today's appointment list (4 cols) */}
        <div className="space-y-3 xl:col-span-4">
          {appointments.map((appt) => {
            const isSelected = selected?.id === appt.id;
            const st = STATUS_META[appt.status] || STATUS_META.confirmed;
            const hasFlag = Boolean(appt.brief?.redFlags?.length);
            return (
              <button
                key={appt.id}
                type="button"
                onClick={() => onSelectAppt?.(appt.id)}
                className={`w-full rounded-[22px] border p-4 text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4] shadow-sm'
                    : hasFlag
                    ? 'border-[#C97860] bg-[#F6E4DC]/70 text-[#24241E] hover:border-[#9E3B28]'
                    : 'border-[#D8CEB8] bg-[#FBF8F0] text-[#24241E] hover:border-[#4A5A2A]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-editorial text-xl font-medium leading-snug">
                      {appt.patientName}
                    </p>
                    <p className={`mt-0.5 text-xs ${isSelected ? 'text-[#DCE4CC]' : 'text-[#56554A]'}`}>
                      {appt.slotLabel} · {LANG_NAMES[appt.language] || appt.language.toUpperCase()}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isSelected
                        ? 'bg-[#F6F1E4]/20 text-[#F6F1E4]'
                        : hasFlag
                        ? 'bg-[#9E3B28] text-[#F6F1E4]'
                        : 'bg-[#EFE8D6] text-[#4A5A2A]'
                    }`}
                  >
                    {hasFlag ? 'Critical' : st.label}
                  </span>
                </div>
                <p
                  className={`mt-2 line-clamp-2 text-xs leading-relaxed ${
                    isSelected ? 'text-[#E8EFE0]' : 'text-[#56554A]'
                  }`}
                >
                  {appt.brief?.chiefComplaint}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right column: One-Page Pre-Visit Brief + Test Order + Post-Visit Note (8 cols) */}
        {selected && (
          <div className="space-y-6 xl:col-span-8">
            {/* ONE-PAGE PRE-VISIT BRIEF */}
            <Card tone="cream" className="p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E3DCC9] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#4A5A2A]">
                    One-page pre-visit brief · {selected.slotLabel}
                  </p>
                  <h2 className="font-editorial mt-1 text-3xl font-medium text-[#24241E]">
                    {selected.patientName}, {selected.age}
                  </h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#56554A]">
                    <a
                      href={`tel:${selected.phone}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#4A5A2A] hover:underline"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      {selected.phone}
                    </a>
                    <span>· Prefers {LANG_NAMES[selected.language] || 'English'}</span>
                    {selected.caregiver && <span>· Caregiver: {selected.caregiver}</span>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Chip
                    tone={(STATUS_META[selected.status] || STATUS_META.confirmed).tone}
                    label={(STATUS_META[selected.status] || STATUS_META.confirmed).label}
                    size="md"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenPatientReport?.(selected.patientId)}
                  >
                    <FileText className="h-3.5 w-3.5 text-[#4A5A2A]" />
                    View lab report
                  </Button>
                </div>
              </div>

              {/* Brief Structured Blocks */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#EFE8D6] p-4 sm:col-span-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#4A5A2A]">
                    Symptoms &amp; timeline
                  </p>
                  <p className="mt-1.5 text-base font-semibold text-[#24241E]">
                    {selected.brief?.chiefComplaint}
                  </p>
                  <p className="mt-1 text-xs text-[#56554A]">
                    Onset: <strong>{selected.brief?.onset}</strong> · Duration:{' '}
                    <strong>{selected.brief?.duration}</strong> · Severity:{' '}
                    <strong>{selected.brief?.severity}</strong>
                  </p>
                </div>

                <div className="rounded-2xl bg-[#EFE8D6] p-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#4A5A2A]">
                    History &amp; current medications
                  </p>
                  <p className="text-sm text-[#24241E]">
                    <strong>History:</strong> {selected.brief?.medicalHistory}
                  </p>
                  <p className="text-sm text-[#24241E]">
                    <strong>Meds:</strong> {selected.brief?.currentMedications}
                  </p>
                </div>

                <div
                  className={`rounded-2xl p-4 space-y-2 ${
                    selected.brief?.redFlags?.length
                      ? 'border border-[#C97860] bg-[#F6E4DC]'
                      : 'bg-[#EFE8D6]'
                  }`}
                >
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9E3B28]">
                    {selected.brief?.redFlags?.length > 0 && <AlertTriangle className="h-3.5 w-3.5" />}
                    Red flags &amp; voice context
                  </p>
                  <p className="text-sm font-medium text-[#24241E]">
                    {selected.brief?.redFlags?.length
                      ? selected.brief.redFlags.join('; ')
                      : 'No emergency red flags reported'}
                  </p>
                  {selected.brief?.spokenHighlight && (
                    <p className="text-xs italic text-[#56554A]">
                      “{selected.brief.spokenHighlight}”
                    </p>
                  )}
                </div>

                {/* Patient's pinned questions */}
                <div className="rounded-2xl border border-[#C5D3AE] bg-[#E8EFE0] p-4 sm:col-span-2 space-y-2">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3F4E22]">
                    <CheckCircle2 className="h-4 w-4" />
                    Questions added by {selected.patientName}
                  </p>
                  {selected.brief?.patientQuestions?.length > 0 ? (
                    <ul className="list-disc list-inside space-y-1 text-sm text-[#24241E]">
                      {selected.brief.patientQuestions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#56554A]">No questions pinned yet.</p>
                  )}
                </div>
              </div>
            </Card>

            {/* STRUCTURED TEST ORDERING WITH PLAIN-LANGUAGE PATIENT PREVIEW */}
            <Card tone="sand" className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#4A5A2A]">
                <FlaskConical className="h-5 w-5" />
                <h3 className="font-editorial text-2xl font-medium text-[#24241E]">
                  Order lab test for {selected.patientName}
                </h3>
              </div>

              <form onSubmit={handleSubmitOrder} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#24241E]">
                      Test name
                    </label>
                    <select
                      value={testName}
                      onChange={(e) => handleSelectTest(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-[#C9BFA9] bg-[#FBF8F0] px-3.5 text-sm text-[#24241E]"
                    >
                      {testCatalog.map((t) => (
                        <option key={t.name} value={t.name}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#24241E]">
                      Urgency
                    </label>
                    <select
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-[#C9BFA9] bg-[#FBF8F0] px-3.5 text-sm text-[#24241E]"
                    >
                      <option value="routine">Routine (within 1 week)</option>
                      <option value="soon">Soon (within 48 hours)</option>
                      <option value="urgent">Urgent (today)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#24241E]">
                    Preparation instructions
                  </label>
                  <input
                    type="text"
                    value={prep}
                    onChange={(e) => setPrep(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[#C9BFA9] bg-[#FBF8F0] px-4 text-sm text-[#24241E]"
                  />
                </div>

                {/* Live preview of the plain-language "why this test" the patient will see */}
                <div className="rounded-2xl border border-[#C5D3AE] bg-[#E8EFE0] p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#3F4E22]">
                    Plain-language preview patient will see &amp; hear
                  </p>
                  <p className="text-sm text-[#24241E] leading-relaxed">
                    <strong>Why this test:</strong> {activeCatalogEntry.whyPatient}
                  </p>
                  <p className="text-xs text-[#48473D]">
                    <strong>Prep reminder:</strong> {prep || activeCatalogEntry.prep}
                  </p>
                </div>

                <Button type="submit" variant="primary" size="md" disabled={ordering}>
                  {ordering ? 'Sending test order…' : 'Order test & notify patient'}
                </Button>
              </form>
            </Card>

            {/* POST-VISIT NOTE ENTRY WITH VOICE RECAP PREVIEW */}
            <Card tone="cream" className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#4A5A2A]">
                  <Sparkles className="h-5 w-5" />
                  <h3 className="font-editorial text-2xl font-medium text-[#24241E]">
                    Post-visit notes &amp; voice recap
                  </h3>
                </div>
                {selected.voiceRecap && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3F4E22]">
                    <Check className="h-3.5 w-3.5" />
                    Recap live on patient timeline
                  </span>
                )}
              </div>

              <form onSubmit={handleSubmitNotes} className="space-y-4">
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Hemoglobin is 10.4. Start iron-rich meals and ferrous ascorbate once daily after lunch for 30 days. Repeat CBC and fasting sugar in 6 weeks."
                  className="w-full rounded-2xl border border-[#C9BFA9] bg-[#EFE8D6] p-4 text-sm text-[#24241E] placeholder:text-[#7A776B] focus:border-[#4A5A2A] focus:outline-none"
                />

                {/* Live Voice Recap Preview */}
                <div className="rounded-2xl border border-[#DDD4BE] bg-[#EFE8D6]/80 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A5A2A]">
                      Voice recap preview ({LANG_NAMES[selected.language] || 'English'})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        speakingTag === 'doc_recap_preview'
                          ? ttsService.stop()
                          : ttsService.speak(liveRecapPreview, selected.language || 'en', {
                              tag: 'doc_recap_preview',
                            })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A5A2A] hover:underline cursor-pointer"
                    >
                      {speakingTag === 'doc_recap_preview' ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" />
                          Hear preview
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm italic leading-relaxed text-[#24241E]">
                    “{liveRecapPreview}”
                  </p>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={!notes.trim() || savingNotes}
                >
                  <Send className="h-4 w-4" />
                  {savingNotes ? 'Sending voice recap…' : 'Save note & send voice recap'}
                </Button>
              </form>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
