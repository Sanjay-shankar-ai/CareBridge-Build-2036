import React from 'react';
import {
  X,
  Calendar,
  FlaskConical,
  FileText,
  Bell,
  Users,
  Volume2,
  Stethoscope,
  ArrowUpRight,
} from 'lucide-react';

export default function HealthTimelineDrawer({
  open,
  onClose,
  journeyData,
  caregiverMode,
  onBringLabsToChat,
  onBringReportToChat,
  onBringFollowupToChat,
  onPlayRecap,
  onEscalateTask,
  onToggleCaregiverConsent,
  onToggleCaregiverMode,
  onOpenReportDashboard,
  onOpenReportsList,
}) {
  if (!open) return null;

  const profile = journeyData?.profile;
  const appointments = journeyData?.appointments || [];
  const testOrders = journeyData?.test_orders || [];
  const reports = journeyData?.reports || [];
  const followups = journeyData?.followups || [];
  const intakes = journeyData?.intakes_history || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#24241E]/45">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#D8CEB8] bg-[#F6F1E4] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#D8CEB8] px-5 py-4">
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#24241E]">
              My Health Timeline
            </h2>
            <p className="text-xs text-[#56554A]">
              Past symptoms, visits, tests, reports &amp; recaps
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close health timeline"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D8CEB8] text-[#56554A] hover:text-[#24241E]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Drawer Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Appointments & Post-Visit Recaps */}
          <section>
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-[#4A5A2A]">
              <Calendar className="h-4 w-4" />
              Visits &amp; Post-Visit Recaps ({appointments.length})
            </h3>
            <div className="mt-2.5 space-y-2.5">
              {appointments.length === 0 ? (
                <p className="text-xs text-[#56554A]">No visits booked yet.</p>
              ) : (
                appointments.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-2xl border border-[#D8CEB8] bg-[#EFE8D6] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-editorial text-base font-medium text-[#24241E]">
                        {a.doctor_name}
                      </p>
                      <span className="rounded-full bg-[#E2E7D5] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#4A5A2A]">
                        {a.status}
                      </span>
                    </div>
                    <p className="text-[#56554A]">
                      {a.specialty} · {a.slot_label || a.clinic_name} · ₹{a.fee}
                    </p>
                    {a.voice_recap?.spoken_recap && (
                      <div className="mt-2.5 rounded-xl bg-[#F6F1E4] p-2.5 text-[#24241E]">
                        <p className="leading-relaxed">{a.voice_recap.spoken_recap}</p>
                        <button
                          type="button"
                          onClick={() => onPlayRecap(a)}
                          className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#4A5A2A] px-3 text-[11px] font-semibold text-[#F6F1E4]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Play voice recap
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Ordered Tests & Labs */}
          <section>
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-[#4A5A2A]">
              <FlaskConical className="h-4 w-4" />
              Tests &amp; Lab Bookings ({testOrders.length})
            </h3>
            <div className="mt-2.5 space-y-2.5">
              {testOrders.length === 0 ? (
                <p className="text-xs text-[#56554A]">No tests ordered yet.</p>
              ) : (
                testOrders.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-2xl border border-[#D8CEB8] bg-[#EFE8D6] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[#24241E]">{o.test_name}</p>
                      <span className="rounded-full bg-[#F6F1E4] px-2.5 py-0.5 text-[11px] font-semibold text-[#4A5A2A]">
                        {o.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[#56554A]">Prep: {o.prep_instructions}</p>
                    {o.lab_booking ? (
                      <p className="mt-1.5 font-medium text-[#4A5A2A]">
                        Booked: {o.lab_booking.lab_name} · {o.lab_booking.slot_label} (₹{o.lab_booking.price})
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onBringLabsToChat(o);
                        }}
                        className="mt-2.5 min-h-[38px] rounded-full bg-[#4A5A2A] px-3.5 text-[11px] font-semibold text-[#F6F1E4]"
                      >
                        Book nearby lab in chat
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Uploaded Lab Reports */}
          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-[#4A5A2A]">
                <FileText className="h-4 w-4" />
                Lab Reports ({reports.length})
              </h3>
              {reports.length > 0 && onOpenReportsList && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenReportsList();
                  }}
                  className="text-xs font-semibold text-[#4A5A2A] hover:underline cursor-pointer"
                >
                  View all &amp; trends
                </button>
              )}
            </div>
            <div className="mt-2.5 space-y-2.5">
              {reports.length === 0 ? (
                <p className="text-xs text-[#56554A]">
                  No reports uploaded yet. Use the paperclip icon in the chat bar anytime.
                </p>
              ) : (
                reports.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-[#D8CEB8] bg-[#EFE8D6] p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[#24241E] truncate">
                        {r.report_name || r.filename}
                      </p>
                      {r.has_critical_values ? (
                        <span className="rounded-full bg-[#9E3B28] px-2 py-0.5 text-[10px] font-bold text-[#F6F1E4] shrink-0">
                          Critical
                        </span>
                      ) : r.status_label ? (
                        <span className="rounded-full bg-[#F6F1E4] px-2 py-0.5 text-[10px] font-semibold text-[#4A5A2A] shrink-0">
                          {r.status_label}
                        </span>
                      ) : null}
                    </div>
                    <p className="line-clamp-2 text-[#56554A]">{r.voice_explanation}</p>
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenReportDashboard ? onOpenReportDashboard(r.id) : onBringReportToChat(r);
                        }}
                        className="min-h-[34px] rounded-full bg-[#4A5A2A] text-[#F6F1E4] px-3 text-[11px] font-semibold hover:bg-[#37451D] cursor-pointer"
                      >
                        Open full dashboard
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onBringReportToChat(r);
                        }}
                        className="min-h-[34px] rounded-full border border-[#4A5A2A] bg-[#F6F1E4] px-3 text-[11px] font-semibold text-[#4A5A2A] cursor-pointer"
                      >
                        Ask in chat
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Follow-Up Check-ins & 4-Step Ladder */}
          <section>
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-[#4A5A2A]">
              <Bell className="h-4 w-4" />
              Follow-Up Reminders ({followups.length})
            </h3>
            <div className="mt-2.5 space-y-2.5">
              {followups.length === 0 ? (
                <p className="text-xs text-[#56554A]">All follow-ups completed.</p>
              ) : (
                followups.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-[#D8CEB8] bg-[#EFE8D6] p-3.5 text-xs"
                  >
                    <p className="font-medium text-[#24241E]">{t.prompt_text}</p>
                    <p className="mt-1 text-[11px] text-[#56554A]">
                      Step {t.current_step}/4 ({t.current_step_label}) · <strong>{t.status}</strong>
                    </p>
                    {t.status !== 'completed' && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onBringFollowupToChat(t);
                          }}
                          className="min-h-[36px] rounded-full bg-[#4A5A2A] px-3 text-[11px] font-semibold text-[#F6F1E4]"
                        >
                          Answer in chat
                        </button>
                        {t.current_step < 4 && (
                          <button
                            type="button"
                            onClick={() => onEscalateTask(t.id)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#B85D3B] bg-[#F5E5DC] px-3 text-[11px] font-semibold text-[#9E3B28]"
                          >
                            <ArrowUpRight className="h-3 w-3" />
                            Step {t.current_step + 1}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Past Symptoms */}
          {intakes.length > 0 && (
            <section>
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-[#4A5A2A]">
                <Stethoscope className="h-4 w-4" />
                Past Symptoms ({intakes.length})
              </h3>
              <div className="mt-2.5 space-y-2">
                {intakes.slice(0, 5).map((it) => (
                  <div
                    key={it.id}
                    className="rounded-xl border border-[#D8CEB8] bg-[#EFE8D6] p-3 text-xs"
                  >
                    <p className="font-semibold text-[#24241E]">
                      {it.summary?.chief_complaint || 'Symptom note'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#56554A]">
                      {it.recommended_specialty} · {it.summary?.onset}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Caregiver Consent */}
          <section className="rounded-2xl border border-[#D8CEB8] bg-[#E2E7D5]/70 p-4 text-xs">
            <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#4A5A2A]">
              <Users className="h-4 w-4" />
              Family Caregiver Access
            </div>
            <p className="mt-1.5 text-[#24241E]">
              {profile?.caregiver_name
                ? `${profile.caregiver_name} (${profile.caregiver_phone})`
                : 'No caregiver linked'}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onToggleCaregiverConsent(!profile?.caregiver_consent_granted);
                }}
                className="min-h-[38px] rounded-full border border-[#4A5A2A] bg-[#F6F1E4] px-3.5 text-[11px] font-semibold text-[#4A5A2A]"
              >
                {profile?.caregiver_consent_granted
                  ? 'Pause caregiver access'
                  : 'Grant caregiver consent'}
              </button>
              {profile?.caregiver_consent_granted && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onToggleCaregiverMode();
                  }}
                  className="min-h-[38px] rounded-full bg-[#B85D3B] px-3.5 text-[11px] font-semibold text-[#F6F1E4]"
                >
                  {caregiverMode ? 'Exit Caregiver Mode' : 'Act as Caregiver'}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
