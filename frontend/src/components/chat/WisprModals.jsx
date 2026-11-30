import React from 'react';
import { X, Keyboard, Sparkles } from 'lucide-react';

export function WisprSetupModal({ open, onClose }) {
  if (!open) return null;
  return (
    <div
      data-keep-focus="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#24241E]/55 p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[26px] border border-[#D8CEB8] bg-[#F6F1E4] p-7 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#4A5A2A]">
            <Keyboard className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-[0.16em]">
              Wispr Flow Dictation Setup
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup guide"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8CEB8] text-[#56554A] hover:text-[#24241E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="font-editorial mt-3 text-2xl font-medium text-[#24241E]">
          Use Wispr Flow in 3 quick steps
        </h3>
        <p className="mt-1.5 text-sm text-[#56554A]">
          No API key needed. Wispr Flow types directly into CareBridge’s focused chat bar.
        </p>

        <ol className="mt-5 space-y-3.5 text-sm">
          <li className="rounded-2xl border border-[#D8CEB8] bg-[#EFE8D6] p-4">
            <span className="font-editorial font-semibold text-[#4A5A2A]">1. Install Wispr Flow</span>
            <p className="mt-1 text-xs leading-relaxed text-[#56554A]">
              Download and sign into the Wispr Flow desktop app on Windows or macOS (wisprflow.ai) and enable English, Hindi, Tamil, or Telugu in its language settings.
            </p>
          </li>
          <li className="rounded-2xl border border-[#D8CEB8] bg-[#EFE8D6] p-4">
            <span className="font-editorial font-semibold text-[#4A5A2A]">2. Set your shortcut</span>
            <p className="mt-1 text-xs leading-relaxed text-[#56554A]">
              Confirm your push-to-talk or hands-free hotkey (default is usually <strong className="text-[#24241E]">Ctrl + Win</strong> on Windows or <strong className="text-[#24241E]">Fn</strong> on Mac).
            </p>
          </li>
          <li className="rounded-2xl border border-[#D8CEB8] bg-[#EFE8D6] p-4">
            <span className="font-editorial font-semibold text-[#4A5A2A]">3. Focus the chat bar &amp; dictate</span>
            <p className="mt-1 text-xs leading-relaxed text-[#56554A]">
              CareBridge keeps the chat bar focused automatically. Press your shortcut, speak naturally, then press <strong className="text-[#24241E]">Enter</strong> or say <strong className="text-[#24241E]">“send”</strong>. Short replies like <strong className="text-[#24241E]">“randavathu”</strong> or <strong className="text-[#24241E]">“aama”</strong> submit automatically.
            </p>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[46px] w-full rounded-full bg-[#4A5A2A] px-5 text-sm font-semibold text-[#F6F1E4] hover:bg-[#37451D]"
        >
          Got it — back to chat
        </button>
      </div>
    </div>
  );
}

export function DemoTipsPopover({ open, onClose }) {
  if (!open) return null;
  return (
    <div
      data-keep-focus="true"
      className="absolute top-full right-0 z-40 mt-2 w-80 max-w-[92vw] rounded-[22px] border border-[#D8CEB8] bg-[#F6F1E4] p-5 shadow-xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[#4A5A2A]">
          <Sparkles className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-[0.14em]">Demo Tips</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close demo tips"
          className="flex h-7 w-7 items-center justify-center rounded-full text-[#56554A] hover:bg-[#EFE8D6]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-[#56554A]">
        The chat bar stays focused automatically. Press your Wispr shortcut (<strong className="text-[#24241E]">Ctrl+Win</strong> or <strong className="text-[#24241E]">Fn</strong>) and try dictating:
      </p>

      <div className="mt-3 space-y-2 text-xs">
        <div className="rounded-xl bg-[#EFE8D6] p-2.5">
          <p className="font-semibold text-[#4A5A2A]">Tamil</p>
          <p className="mt-0.5 text-[#24241E]">“இரண்டு நாளா லேசா காய்ச்சலும் தொண்டை வலியும் இருக்கு”</p>
        </div>
        <div className="rounded-xl bg-[#EFE8D6] p-2.5">
          <p className="font-semibold text-[#4A5A2A]">Hindi</p>
          <p className="mt-0.5 text-[#24241E]">“तीन दिन से सुबह चक्कर आ रहा है और थकान लगती है”</p>
        </div>
        <div className="rounded-xl bg-[#EFE8D6] p-2.5">
          <p className="font-semibold text-[#4A5A2A]">English</p>
          <p className="mt-0.5 text-[#24241E]">“I have had morning dizziness and fatigue for three days”</p>
        </div>
      </div>

      <div className="mt-3.5 border-t border-[#DDD4BF] pt-3 text-[11px] leading-relaxed text-[#56554A]">
        <p className="font-semibold text-[#24241E]">Expected flow:</p>
        <p className="mt-1">
          1. Dictate symptoms → press <strong>Enter</strong> (or say <em>“send”</em>).
          <br />
          2. Hear spoken reply + 4 distinct doctor cards in your language.
          <br />
          3. Dictate <em>“randavathu”</em> / <em>“the second one”</em> → auto-selects option 2.
          <br />
          4. Hear confirmation question → dictate <em>“aama”</em> / <em>“yes”</em> → books aloud!
        </p>
      </div>
    </div>
  );
}
