import React, { useState } from 'react';
import { PhoneCall, Check } from 'lucide-react';
import { Button, Modal } from '../ui';

export function WisprSetupModal({ open, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Use Wispr Flow with CareBridge"
      subtitle="Dictate smoothly in English, Hindi, Tamil, or Telugu with zero extra setup inside CareBridge."
    >
      <ol className="space-y-4">
        <li className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4A5A2A] text-xs font-bold text-[#F6F1E4]">
            1
          </span>
          <div>
            <p className="text-sm font-semibold text-[#24241E]">Install Wispr Flow desktop app</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#56554A]">
              Download Wispr Flow on macOS or Windows so system-wide dictation works into any focused text box.
            </p>
          </div>
        </li>
        <li className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4A5A2A] text-xs font-bold text-[#F6F1E4]">
            2
          </span>
          <div>
            <p className="text-sm font-semibold text-[#24241E]">Set your push-to-talk shortcut</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#56554A]">
              Choose a comfortable key (like Fn or Ctrl+Win) and enable your preferred languages in Wispr settings.
            </p>
          </div>
        </li>
        <li className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4A5A2A] text-xs font-bold text-[#F6F1E4]">
            3
          </span>
          <div>
            <p className="text-sm font-semibold text-[#24241E]">Press your shortcut and speak</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#56554A]">
              CareBridge keeps the chat box focused automatically. Press Enter or say “send” / “bhejo” / “anuppu” — short answers like “aama” or “randavathu” submit on their own.
            </p>
          </div>
        </li>
      </ol>
      <div className="mt-6 flex justify-end">
        <Button variant="primary" size="sm" onClick={onClose}>
          Got it
        </Button>
      </div>
    </Modal>
  );
}

export function HumanHandoffModal({ open, onClose, onConfirmCallback }) {
  const [reason, setReason] = useState('Need help choosing a doctor or understanding my lab report');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onConfirmCallback?.(reason);
    setSent(true);
    setTimeout(() => {
      setSent(false);
      onClose?.();
    }, 1100);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Talk to a clinic coordinator"
      subtitle="A real person at Olive Grove Family Clinic will call you back within 5 minutes."
    >
      {sent ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E8EFE0] text-[#4A5A2A]">
            <Check className="h-6 w-6" />
          </span>
          <p className="font-editorial text-xl font-medium text-[#24241E]">
            Call-back requested
          </p>
          <p className="text-xs text-[#56554A]">
            We also added a confirmation note in your conversation thread.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-2xl border border-[#DDD4BE] bg-[#EFE8D6] p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4A5A2A]">
                Direct clinic desk
              </p>
              <p className="mt-0.5 text-base font-bold text-[#24241E]">+91 80 4120 8800</p>
            </div>
            <a
              href="tel:+918041208800"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#4A5A2A] px-4 text-xs font-semibold text-[#F6F1E4]"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Call now
            </a>
          </div>

          <div>
            <label htmlFor="handoff-reason" className="mb-1.5 block text-xs font-semibold text-[#24241E]">
              Or request a call-back — what would you like help with?
            </label>
            <textarea
              id="handoff-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-2xl border border-[#C9BFA9] bg-[#FBF8F0] p-3.5 text-sm text-[#24241E] focus:border-[#4A5A2A] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Request call-back
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
