import React from 'react';
import { AlertTriangle, PhoneCall, ShieldAlert, Check, X, Users, HeartHandshake } from 'lucide-react';

export function CaregiverBanner({ patientName, caregiverName, onExitCaregiver }) {
  return (
    <div
      role="status"
      className="sticky top-0 z-40 border-b border-[#B85D3B]/40 bg-[#B85D3B] px-5 py-3 text-[#F6F1E4]"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-sm font-semibold">
          <Users className="h-5 w-5 shrink-0" />
          <span>
            Acting for {patientName}
            {caregiverName ? ` · Caregiver: ${caregiverName}` : ''} (patient consent active)
          </span>
        </div>
        <button
          type="button"
          onClick={onExitCaregiver}
          className="min-h-[38px] rounded-full border border-[#F6F1E4]/50 px-4 text-xs font-semibold text-[#F6F1E4] hover:bg-[#F6F1E4] hover:text-[#24241E]"
        >
          Switch back to Patient view
        </button>
      </div>
    </div>
  );
}

export function EmergencyBanner({ emergency, caregiverNotified, onNotifyCaregiver, onDismiss }) {
  if (!emergency) return null;
  return (
    <div
      role="alert"
      className="rounded-[24px] border-2 border-[#9E3B28] bg-[#9E3B28] p-6 text-[#F6F1E4] shadow-lg"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <AlertTriangle className="mt-1 h-7 w-7 shrink-0 text-[#F6F1E4]" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5E5DC]">
              Urgent Medical Warning Detected
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-semibold sm:text-3xl">
              Please seek immediate emergency care right now.
            </h2>
            {emergency.red_flags?.length > 0 && (
              <p className="mt-2 text-sm text-[#F5E5DC]">
                Flagged signs: <strong>{emergency.red_flags.join(', ')}</strong>
              </p>
            )}
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[40px] rounded-full border border-[#F6F1E4]/40 px-3.5 text-xs font-semibold hover:bg-[#F6F1E4]/15"
          >
            Acknowledge
          </button>
        )}
      </div>

      <ul className="mt-4 space-y-1.5 text-sm text-[#F6F1E4]/95">
        {(emergency.steps || [
          'Sit or lie down calmly right away.',
          'Call emergency services (112 / 108) or go to the nearest hospital emergency department.',
          'Let your family caregiver know immediately.',
        ]).map((step) => (
          <li key={step}>• {step}</li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={`tel:${emergency.emergency_number || '112'}`}
          className="inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-[#F6F1E4] px-6 text-base font-bold text-[#9E3B28] hover:bg-[#EFE8D6]"
        >
          <PhoneCall className="h-5 w-5" />
          Call Emergency ({emergency.emergency_number || '112'})
        </a>

        <button
          type="button"
          onClick={onNotifyCaregiver}
          disabled={caregiverNotified}
          className="inline-flex min-h-[52px] items-center gap-2.5 rounded-full border-2 border-[#F6F1E4] px-6 text-base font-semibold text-[#F6F1E4] hover:bg-[#F6F1E4]/15 disabled:opacity-75"
        >
          <Users className="h-5 w-5" />
          {caregiverNotified
            ? 'Family caregiver alerted'
            : `Alert Caregiver${emergency.caregiver_name ? ` (${emergency.caregiver_name})` : ''}`}
        </button>
      </div>
    </div>
  );
}

export function SpokenConfirmBar({ confirmation, resolving, onResolve, onSpeakConfirm }) {
  if (!confirmation) return null;
  return (
    <div
      role="dialog"
      aria-label="Spoken confirmation required"
      className="rounded-[24px] border-2 border-[#4A5A2A] bg-[#E2E7D5] p-6 shadow-md"
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[#4A5A2A]" />
        <div className="flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4A5A2A]">
            Spoken Confirmation Required (Trust Layer)
          </p>
          <p className="font-editorial mt-2 text-xl font-medium leading-snug text-[#24241E]">
            {confirmation.readback_text || confirmation.summary_text}
          </p>
          <p className="mt-2 text-xs text-[#56554A]">
            Say “Yes, confirm” / “Haan” / “Aama” / “Avunu” into the mic, or confirm aloud below.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={resolving}
              onClick={() => onResolve('yes')}
              className="inline-flex min-h-[50px] items-center gap-2 rounded-full bg-[#4A5A2A] px-6 text-sm font-semibold text-[#F6F1E4] hover:bg-[#37451D] disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              Yes — Confirm aloud
            </button>

            {onSpeakConfirm && (
              <button
                type="button"
                disabled={resolving}
                onClick={onSpeakConfirm}
                className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-[#4A5A2A] bg-[#F6F1E4] px-5 text-sm font-semibold text-[#4A5A2A] hover:bg-[#EFE8D6]"
              >
                Speak “Yes” or “No”
              </button>
            )}

            <button
              type="button"
              disabled={resolving}
              onClick={() => onResolve('no')}
              className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-[#B85D3B] bg-[#F5E5DC] px-5 text-sm font-semibold text-[#9E3B28] hover:bg-[#9E3B28] hover:text-[#F6F1E4]"
            >
              <X className="h-4 w-4" />
              No — Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HumanHandoffModal({ open, helpline, result, loading, onRequest, onClose }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24241E]/55 p-5">
      <div className="w-full max-w-md rounded-[26px] border border-[#D8CEB8] bg-[#F6F1E4] p-7 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[#4A5A2A]">
            <HeartHandshake className="h-6 w-6" />
            <span className="text-xs font-bold uppercase tracking-[0.16em]">Human Clinic Handoff</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D8CEB8] text-[#56554A] hover:text-[#24241E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="font-editorial mt-4 text-2xl font-medium text-[#24241E]">
          Speak directly with a real clinic coordinator.
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#56554A]">
          Whenever you want a human voice — for bookings, reports, or reassurance — our front desk will call you right back.
        </p>

        {result ? (
          <div className="mt-5 rounded-2xl border border-[#4A5A2A]/30 bg-[#E2E7D5] p-4 text-sm text-[#24241E]">
            <p className="font-semibold text-[#4A5A2A]">Callback requested</p>
            <p className="mt-1">{result.spoken_reply}</p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={onRequest}
              className="min-h-[52px] w-full rounded-full bg-[#4A5A2A] px-6 text-base font-semibold text-[#F6F1E4] hover:bg-[#37451D] disabled:opacity-60"
            >
              {loading ? 'Notifying coordinator…' : 'Request immediate clinic callback'}
            </button>
            <a
              href={`tel:${helpline}`}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-[#4A5A2A] bg-[#EFE8D6] px-6 text-sm font-semibold text-[#4A5A2A] hover:bg-[#E2E7D5]"
            >
              <PhoneCall className="h-4 w-4" />
              Call Front Desk: {helpline}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
