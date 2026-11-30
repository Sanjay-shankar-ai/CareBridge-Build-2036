import React from 'react';
import { motion } from 'framer-motion';
import {
  Volume2,
  AlertTriangle,
  PhoneCall,
  Users,
  Check,
  X,
  CheckCircle2,
  FlaskConical,
  Clock,
  ShieldCheck,
  Bell,
  ArrowUpRight,
  FileText,
  FileCheck2,
  ExternalLink,
} from 'lucide-react';
import OptionsCarousel from './OptionsCarousel';
import { StatusChip } from '../reports/RangeBarAndSparkline';

const STATUS_BADGE = {
  normal: 'bg-[#E2E7D5] text-[#37451D] border-[#8B9B6E]/50',
  low: 'bg-[#F5E5DC] text-[#9E3B28] border-[#B85D3B]/45',
  high: 'bg-[#F5E5DC] text-[#9E3B28] border-[#B85D3B]/45',
  critical: 'bg-[#9E3B28] text-[#F6F1E4] border-[#9E3B28]',
};

const YES_NO_LABELS = {
  en: { yes: 'Yes', no: 'No' },
  hi: { yes: 'हाँ (Yes)', no: 'नहीं (No)' },
  ta: { yes: 'ஆமா (Yes)', no: 'இல்லை (No)' },
  te: { yes: 'అవును (Yes)', no: 'కాదు (No)' },
};

export default function ChatMessage({
  message,
  isSpeaking,
  highlightedOptionIndex,
  activeConfirmId,
  autoListeningForConfirm,
  caregiverNotifiedIds,
  onReplay,
  onChooseOption,
  onResolveConfirm,
  onNotifyEmergencyCaregiver,
  onShowLabsForOrder,
  onChooseLabSlot,
  onAskQuickQuestion,
  onConfirmMedicine,
  onCompleteFollowup,
  onEscalateFollowup,
  onOpenReportDashboard,
  onExplainReport,
}) {
  const isAssistant = message.speaker === 'assistant';
  const card = message.card;
  const lang = message.detected_language || 'en';
  const yn = YES_NO_LABELS[lang] || YES_NO_LABELS.en;

  if (!isAssistant) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="flex flex-col items-end"
      >
        {message.acted_by_caregiver && (
          <span className="mb-1 text-[11px] font-medium text-[#B85D3B]">
            Caregiver speaking on behalf
          </span>
        )}
        <div className="max-w-[85%] rounded-[22px] rounded-br-md bg-[#4A5A2A] px-4 py-3 text-[15.5px] leading-relaxed text-[#F6F1E4] shadow-xs">
          {message.content}
        </div>
      </motion.div>
    );
  }

  const isActiveConfirm =
    card?.type === 'confirmation' &&
    card.status === 'pending' &&
    (!activeConfirmId || activeConfirmId === card.confirmation_id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="flex flex-col items-start"
    >
      {/* Main Assistant Bubble */}
      <div
        className={`w-full max-w-[92%] rounded-[22px] rounded-bl-md border px-4 py-3.5 text-[15.5px] leading-relaxed text-[#24241E] transition-colors ${
          isSpeaking
            ? 'border-[#4A5A2A] bg-[#EFE8D6] shadow-sm'
            : 'border-[#E0D6C0] bg-[#EFE8D6]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="whitespace-pre-line">{message.content || '…'}</p>
          <button
            type="button"
            onClick={() => onReplay(message)}
            aria-label="Replay voice message"
            title="Replay aloud"
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
              isSpeaking
                ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4]'
                : 'border-[#D5CBB4] bg-[#F6F1E4] text-[#4A5A2A] hover:border-[#4A5A2A]'
            }`}
          >
            <Volume2 className={`h-4 w-4 ${isSpeaking ? 'animate-pulse' : ''}`} />
          </button>
        </div>

        {isSpeaking && (
          <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4A5A2A]">
            <span className="flex items-end gap-0.5 h-3" aria-hidden="true">
              <span className="w-0.5 h-2 animate-pulse rounded-full bg-[#4A5A2A]" />
              <span className="w-0.5 h-3 animate-pulse rounded-full bg-[#4A5A2A]" />
              <span className="w-0.5 h-1.5 animate-pulse rounded-full bg-[#4A5A2A]" />
            </span>
            Speaking aloud…
          </div>
        )}

        {/* Inline Yes / No Confirmation buttons directly inside this assistant message */}
        {isActiveConfirm && (
          <div className="mt-4 border-t border-[#DDD4BF] pt-3.5">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onResolveConfirm(card.confirmation_id, 'yes', yn.yes.split(' ')[0])}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[#4A5A2A] px-5 text-sm font-semibold text-[#F6F1E4] hover:bg-[#37451D]"
              >
                <Check className="h-4 w-4" />
                {yn.yes}
              </button>
              <button
                type="button"
                onClick={() => onResolveConfirm(card.confirmation_id, 'no', yn.no.split(' ')[0])}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full border border-[#B85D3B] bg-[#F5E5DC] px-5 text-sm font-semibold text-[#9E3B28] hover:bg-[#9E3B28] hover:text-[#F6F1E4]"
              >
                <X className="h-4 w-4" />
                {yn.no}
              </button>
            </div>
            <p className="mt-2.5 text-xs font-medium text-[#4A5A2A]">
              {autoListeningForConfirm
                ? 'Built-in mic listening — say yes or no aloud.'
                : 'Press your Wispr shortcut and say yes or no.'}
            </p>
          </div>
        )}
      </div>

      {/* RICH CARDS EMBEDDED DIRECTLY IN THE CONVERSATION THREAD */}
      {card?.type === 'symptom_and_options' && (
        <div className="mt-2.5 w-full space-y-3">
          {/* Emergency Red-Flag Card */}
          {card.is_emergency && (
            <div
              role="alert"
              className="rounded-[22px] border-2 border-[#9E3B28] bg-[#9E3B28] p-5 text-[#F6F1E4]"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F5E5DC]">
                    Urgent Warning Signs
                  </p>
                  <p className="font-editorial mt-1 text-xl font-medium">
                    Please seek emergency medical care immediately.
                  </p>
                  {card.emergency_advice?.red_flags?.length > 0 && (
                    <p className="mt-1.5 text-xs text-[#F5E5DC]">
                      Flagged: {card.emergency_advice.red_flags.join(', ')}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <a
                  href={`tel:${card.emergency_advice?.emergency_number || '112'}`}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#F6F1E4] px-5 text-sm font-bold text-[#9E3B28]"
                >
                  <PhoneCall className="h-4 w-4" />
                  Call {card.emergency_advice?.emergency_number || '112'}
                </a>
                <button
                  type="button"
                  disabled={caregiverNotifiedIds?.has(card.intake_id)}
                  onClick={() => onNotifyEmergencyCaregiver(card.intake_id)}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#F6F1E4] px-5 text-sm font-semibold text-[#F6F1E4] disabled:opacity-70"
                >
                  <Users className="h-4 w-4" />
                  {caregiverNotifiedIds?.has(card.intake_id)
                    ? 'Caregiver alerted'
                    : 'Alert caregiver'}
                </button>
              </div>
            </div>
          )}

          {/* Symptom Summary Card */}
          {card.summary && (
            <div className="rounded-[22px] border border-[#D5CBB4] bg-[#E9E1CE] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#4A5A2A]">
                  Symptom Summary
                </span>
                <span className="rounded-full bg-[#4A5A2A] px-3 py-1 text-xs font-semibold text-[#F6F1E4]">
                  {card.recommended_specialty}
                </span>
              </div>
              <p className="font-editorial mt-2 text-lg font-medium text-[#24241E]">
                {card.summary.chief_complaint}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl bg-[#F6F1E4] p-2.5">
                  <span className="text-[#56554A]">Onset</span>
                  <p className="mt-0.5 font-semibold text-[#24241E]">{card.summary.onset}</p>
                </div>
                <div className="rounded-xl bg-[#F6F1E4] p-2.5">
                  <span className="text-[#56554A]">Duration</span>
                  <p className="mt-0.5 font-semibold text-[#24241E]">{card.summary.duration}</p>
                </div>
                <div className="rounded-xl bg-[#F6F1E4] p-2.5">
                  <span className="text-[#56554A]">Severity</span>
                  <p className="mt-0.5 font-semibold capitalize text-[#24241E]">
                    {card.summary.severity}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Four Distinct Appointment Options Horizontal Swipeable Carousel */}
          {!card.is_emergency && card.four_options?.length > 0 && (
            <OptionsCarousel
              options={card.four_options}
              fewerNote={card.fewer_than_four_note}
              highlightedIndex={highlightedOptionIndex}
              onChoose={onChooseOption}
            />
          )}
        </div>
      )}

      {/* Standalone 4-options carousel card (e.g. when patient asks to see doctors) */}
      {card?.type === 'doctor_options' && card.four_options?.length > 0 && (
        <div className="mt-2 w-full">
          <OptionsCarousel
            options={card.four_options}
            highlightedIndex={highlightedOptionIndex}
            onChoose={onChooseOption}
          />
        </div>
      )}

      {/* Booking Confirmed Card */}
      {card?.type === 'booking_confirmed' && (
        <div className="mt-2.5 w-full max-w-[92%] rounded-[22px] border border-[#4A5A2A]/40 bg-[#E2E7D5] p-4 text-sm text-[#24241E]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
            <CheckCircle2 className="h-4 w-4" />
            Appointment Confirmed · Pre-Visit Brief Sent
          </div>
          <p className="font-editorial mt-2 text-lg font-medium">{card.doctor_name}</p>
          <p className="text-xs text-[#56554A]">
            {card.specialty} · {card.clinic_name}
          </p>
          <p className="mt-1.5 text-xs font-semibold text-[#4A5A2A]">
            {card.slot_label} · ₹{card.fee}
          </p>
        </div>
      )}

      {/* Doctor Test Order Card */}
      {card?.type === 'test_order' && (
        <div className="mt-2.5 w-full max-w-[92%] rounded-[22px] border border-[#D5CBB4] bg-[#E9E1CE] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
              <FlaskConical className="h-4 w-4" />
              Doctor Ordered Test
            </span>
            <span className="rounded-full bg-[#F5E5DC] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#9E3B28]">
              {card.urgency}
            </span>
          </div>
          <h4 className="font-editorial mt-2 text-xl font-medium text-[#24241E]">
            {card.test_name}
          </h4>
          <p className="mt-1 text-xs text-[#56554A]">Ordered by {card.ordered_by}</p>
          <p className="mt-2.5 flex items-start gap-1.5 text-xs text-[#24241E]">
            <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B85D3B]" />
            <span>
              <strong>Prep:</strong> {card.prep_instructions}
            </span>
          </p>
          <button
            type="button"
            onClick={() => onShowLabsForOrder(card)}
            className="mt-3.5 min-h-[44px] rounded-full bg-[#4A5A2A] px-5 text-xs font-semibold text-[#F6F1E4] hover:bg-[#37451D]"
          >
            See nearby labs &amp; prices
          </button>
        </div>
      )}

      {/* Nearby Labs Carousel inside thread */}
      {card?.type === 'lab_options' && card.labs?.length > 0 && (
        <div className="mt-2.5 w-full">
          <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2 snap-x snap-mandatory">
            {card.labs.map((lab) => {
              const price = lab.prices?.[card.test_name] || lab.prices?.default || 400;
              return (
                <div
                  key={lab.id}
                  className="flex w-[252px] shrink-0 snap-start flex-col justify-between rounded-[22px] border border-[#D5CBB4] bg-[#E9E1CE] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-editorial text-lg font-medium text-[#24241E]">
                        {lab.name}
                      </h4>
                      <span className="font-editorial text-lg font-semibold text-[#4A5A2A]">
                        ₹{price}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#56554A]">
                      {lab.location} · {lab.distance_km} km
                    </p>
                    {lab.home_collection && (
                      <span className="mt-2 inline-block rounded-full bg-[#E2E7D5] px-2.5 py-0.5 text-[11px] font-medium text-[#4A5A2A]">
                        Home collection available
                      </span>
                    )}
                  </div>
                  <div className="mt-3 space-y-2">
                    {(lab.available_slots || []).slice(0, 2).map((slotLabel) => (
                      <button
                        key={slotLabel}
                        type="button"
                        onClick={() =>
                          onChooseLabSlot({
                            test_order_id: card.order_id,
                            lab_id: lab.id,
                            lab_name: lab.name,
                            test_name: card.test_name,
                            slot_label: slotLabel,
                            price,
                          })
                        }
                        className="min-h-[42px] w-full rounded-full bg-[#4A5A2A] px-3 text-xs font-semibold text-[#F6F1E4] hover:bg-[#37451D]"
                      >
                        Choose · {slotLabel}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Lab Booked Card */}
      {card?.type === 'lab_booked' && (
        <div className="mt-2.5 w-full max-w-[92%] rounded-[22px] border border-[#4A5A2A]/40 bg-[#E2E7D5] p-4 text-sm text-[#24241E]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
            <CheckCircle2 className="h-4 w-4" />
            Lab Slot Confirmed · Prep Reminder Saved
          </div>
          <p className="font-editorial mt-1.5 text-lg font-medium">
            {card.lab_name} — {card.test_name}
          </p>
          <p className="text-xs font-semibold text-[#4A5A2A]">
            {card.slot_label} · ₹{card.price}
          </p>
          <p className="mt-1.5 text-xs text-[#56554A]">Prep: {card.prep_reminder}</p>
        </div>
      )}

      {/* Report Ready Card inside the single chat thread */}
      {(card?.type === 'report_ready' || card?.type === 'report_summary') && (
        <div className="mt-2.5 w-full max-w-[95%] rounded-3xl border border-[#D5CBB4] bg-[#FBF8F0] p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="space-y-0.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                <FileCheck2 className="h-4 w-4" />
                Report ready
              </span>
              <h4 className="font-serif text-xl font-semibold text-[#24241E]">
                {card.report_name || card.filename || 'Lab report'}
              </h4>
              <p className="text-xs text-[#56554A]">
                {card.date_label || 'Today'} · {card.lab || 'Neighborhood lab'}
                {card.ordered_by ? ` · Ordered by ${card.ordered_by}` : ''}
              </p>
            </div>
            {card.overall_status && (
              <StatusChip status={card.overall_status} label={card.status_label || card.overall_status} size="md" />
            )}
          </div>

          {card.counts_text && (
            <p className="text-xs font-medium text-[#56554A] bg-[#EFE8D6] rounded-xl px-3 py-1.5 inline-block">
              {card.counts_text}
            </p>
          )}

          {card.has_critical_values && (
            <div className="rounded-2xl border-2 border-[#B85D3B] bg-[#F5DDD5] p-3.5 text-xs text-[#6F2214] space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-[#8D2E1D]" />
                Urgent attention needed
              </p>
              <p className="text-[#5A1E13]">
                {card.critical_escalation?.reason || 'A value in this report requires prompt doctor review.'}
              </p>
            </div>
          )}

          {/* Action buttons: Open full report & Explain it to me */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onOpenReportDashboard?.(card.report_id)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#4A5A2A] px-5 text-xs font-semibold text-[#F6F1E4] hover:bg-[#37451D] transition cursor-pointer"
            >
              <FileText className="h-4 w-4" />
              Open full report
            </button>
            <button
              type="button"
              onClick={() => onExplainReport?.(card)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#C9BFA9] bg-[#EFE8D6] px-4 text-xs font-semibold text-[#24241E] hover:border-[#4A5A2A] hover:bg-[#F6F1E4] transition cursor-pointer"
            >
              <Volume2 className="h-4 w-4 text-[#4A5A2A]" />
              Explain it to me
            </button>
          </div>
        </div>
      )}

      {/* Follow-Up Reminder Card */}
      {card?.type === 'followup_card' && card.task && (
        <div className="mt-2.5 w-full max-w-[92%] rounded-[22px] border border-[#D5CBB4] bg-[#E9E1CE] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
              <Bell className="h-4 w-4" />
              Follow-Up Check-In · Step {card.task.current_step}/4
            </span>
            <span className="rounded-full bg-[#F6F1E4] px-2.5 py-0.5 text-[11px] font-semibold text-[#56554A]">
              {card.task.status}
            </span>
          </div>
          <p className="mt-2 text-sm font-medium text-[#24241E]">{card.task.prompt_text}</p>
          {card.task.status !== 'completed' && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  card.task.task_type === 'medicine_taken'
                    ? onConfirmMedicine(card.task)
                    : onCompleteFollowup(card.task.id)
                }
                className="min-h-[42px] rounded-full bg-[#4A5A2A] px-4 text-xs font-semibold text-[#F6F1E4]"
              >
                Mark done
              </button>
              {card.task.current_step < 4 && (
                <button
                  type="button"
                  onClick={() => onEscalateFollowup(card.task.id)}
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-full border border-[#B85D3B] bg-[#F5E5DC] px-3.5 text-xs font-semibold text-[#9E3B28]"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Escalate → Step {card.task.current_step + 1}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Post-Visit Voice Recap Card */}
      {card?.type === 'post_visit_recap' && card.voice_recap && (
        <div className="mt-2.5 w-full max-w-[92%] rounded-[22px] border border-[#4A5A2A]/35 bg-[#E2E7D5] p-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
            Post-Visit Recap · {card.doctor_name}
          </p>
          {card.voice_recap.action_items?.length > 0 && (
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#24241E]">
              {card.voice_recap.action_items.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4A5A2A]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </motion.div>
  );
}
