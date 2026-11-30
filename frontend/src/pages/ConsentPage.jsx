import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Mic, Lock, Users, PhoneCall } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CareBridgeMark } from '../components/illustrations/JourneyIllustrations';

export default function ConsentPage() {
  const { user, acceptConsent, logout } = useAuth();
  const navigate = useNavigate();

  const [agreedVoice, setAgreedVoice] = useState(false);
  const [agreedNotDoctor, setAgreedNotDoctor] = useState(false);
  const [caregiverConsent, setCaregiverConsent] = useState(Boolean(user?.caregiver_phone));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!user) return null;

  const canContinue = agreedVoice && agreedNotDoctor;

  const handleConfirm = async () => {
    if (!canContinue) return;
    setSubmitting(true);
    setError('');
    try {
      const updated = await acceptConsent(caregiverConsent);
      navigate(updated.role === 'doctor' ? '/doctor' : '/patient');
    } catch (err) {
      setError(err.message || 'Could not record consent. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="paper-grain min-h-screen bg-[#F6F1E4] px-5 py-10 text-[#24241E] sm:px-8 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CareBridgeMark className="h-9 w-9" />
            <span className="font-editorial text-xl font-semibold">CareBridge</span>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="min-h-[44px] rounded-full border border-[#C9BFA9] px-4 text-sm font-medium text-[#56554A] hover:border-[#4A5A2A] hover:text-[#24241E]"
          >
            Sign out
          </button>
        </div>

        <div className="mt-8 rounded-[28px] border border-[#D8CEB8] bg-[#EFE8D6] p-6 shadow-sm sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A5A2A]">
            Before we begin
          </p>
          <h1 className="font-editorial mt-2 text-3xl font-medium leading-tight sm:text-4xl">
            Hello {user.name}. Here is our promise to you.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#56554A]">
            Please review these four plain-language commitments before opening your {user.role === 'doctor' ? 'clinic dashboard' : 'voice care space'}.
          </p>

          <div className="mt-7 space-y-4">
            <div className="flex gap-4 rounded-2xl border border-[#D8CEB8] bg-[#F6F1E4] p-4">
              <Mic className="mt-0.5 h-5 w-5 shrink-0 text-[#4A5A2A]" />
              <div className="text-sm leading-relaxed">
                <p className="font-semibold text-[#24241E]">Voice transcription &amp; transcripts</p>
                <p className="mt-0.5 text-[#56554A]">
                  When you press the mic, audio is transcribed so CareBridge can prepare summaries and reply aloud. Your transcript is always visible on screen.
                </p>
              </div>
            </div>

            <div className="flex gap-4 rounded-2xl border border-[#D8CEB8] bg-[#F6F1E4] p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#9E3B28]" />
              <div className="text-sm leading-relaxed">
                <p className="font-semibold text-[#24241E]">CareBridge is not a doctor</p>
                <p className="mt-0.5 text-[#56554A]">
                  It explains reports, organizes bookings, and tracks follow-ups, but never diagnoses or prescribes. Urgent symptoms trigger emergency guidance immediately.
                </p>
              </div>
            </div>

            <div className="flex gap-4 rounded-2xl border border-[#D8CEB8] bg-[#F6F1E4] p-4">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#4A5A2A]" />
              <div className="text-sm leading-relaxed">
                <p className="font-semibold text-[#24241E]">Private, encrypted health records</p>
                <p className="mt-0.5 text-[#56554A]">
                  Uploaded lab reports and clinical notes are encrypted at rest and never logged in plain text. Sensitive actions always wait for spoken confirmation.
                </p>
              </div>
            </div>

            <div className="flex gap-4 rounded-2xl border border-[#D8CEB8] bg-[#F6F1E4] p-4">
              <PhoneCall className="mt-0.5 h-5 w-5 shrink-0 text-[#4A5A2A]" />
              <div className="text-sm leading-relaxed">
                <p className="font-semibold text-[#24241E]">Human help anytime</p>
                <p className="mt-0.5 text-[#56554A]">
                  You can tap “Talk to a person” at any time to request a callback from the clinic coordinator.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive consent checkboxes */}
          <div className="mt-8 space-y-4 border-t border-[#D8CEB8] pt-6">
            <label className="flex min-h-[48px] cursor-pointer items-start gap-3.5 text-sm">
              <input
                type="checkbox"
                checked={agreedVoice}
                onChange={(e) => setAgreedVoice(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[#4A5A2A]"
              />
              <span>
                I consent to voice transcription and encrypted storage of my care summaries and lab reports inside CareBridge.
              </span>
            </label>

            <label className="flex min-h-[48px] cursor-pointer items-start gap-3.5 text-sm">
              <input
                type="checkbox"
                checked={agreedNotDoctor}
                onChange={(e) => setAgreedNotDoctor(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[#4A5A2A]"
              />
              <span>
                I understand CareBridge is a care companion — not a doctor — and that I should confirm medical decisions with my clinician or call 112 / 108 in emergencies.
              </span>
            </label>

            {user.role === 'patient' && (
              <label className="flex min-h-[48px] cursor-pointer items-start gap-3.5 rounded-2xl border border-[#D8CEB8] bg-[#E2E7D5]/60 p-4 text-sm">
                <input
                  type="checkbox"
                  checked={caregiverConsent}
                  onChange={(e) => setCaregiverConsent(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 accent-[#4A5A2A]"
                />
                <span>
                  <span className="flex items-center gap-1.5 font-semibold text-[#24241E]">
                    <Users className="h-4 w-4 text-[#4A5A2A]" />
                    Allow family caregiver access (optional)
                  </span>
                  <span className="mt-0.5 block text-[#56554A]">
                    {user.caregiver_phone
                      ? `Allow ${user.caregiver_name || 'your listed caregiver'} (${user.caregiver_phone}) to receive missed-step alerts and help act on your behalf with a visible banner.`
                      : 'Allow a designated family caregiver to help manage reminders and bookings when linked.'}
                  </span>
                </span>
              </label>
            )}
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-[#B85D3B]/40 bg-[#F5E5DC] px-4 py-3 text-sm text-[#9E3B28]">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={!canContinue || submitting}
            onClick={handleConfirm}
            className="mt-8 min-h-[54px] w-full rounded-full bg-[#4A5A2A] px-6 text-base font-semibold text-[#F6F1E4] transition-colors hover:bg-[#37451D] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {submitting
              ? 'Saving your consent…'
              : user.role === 'doctor'
              ? 'I agree — Open Doctor Dashboard'
              : 'I agree — Open Patient Voice App'}
          </button>
        </div>
      </div>
    </div>
  );
}
