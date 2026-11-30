import React, { useEffect, useState } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Square,
  ShieldCheck,
  Clock,
  FileText,
  RotateCcw,
  Users,
} from 'lucide-react';
import { Button, Card, Chip, Drawer } from '../ui';
import { ttsService, VOICE_TONE_PRESETS } from '../../services/tts';

const SPEED_OPTIONS = [
  { label: 'Slow (0.85×)', value: 0.85 },
  { label: 'Natural (1.0×)', value: 1.0 },
  { label: 'Brisk (1.15×)', value: 1.15 },
];

const TONE_LIST = Object.values(VOICE_TONE_PRESETS);

const VOICE_SAMPLE_TEXT =
  'Hello Lakshmi. Take your time — I am listening gently, and we can go through your care step by step.';

export default function TimelineProfileDrawer({
  open,
  state,
  onClose,
  onOpenReport,
  onToggleAutoSend,
  onResetDemo,
}) {
  const [ttsState, setTtsState] = useState(() => ttsService.getState());

  useEffect(() => {
    return ttsService.subscribe(setTtsState);
  }, []);

  return (
    <Drawer open={open} onClose={onClose} ariaLabel="Health timeline and profile" maxWidth="max-w-[520px]">
      <div className="shrink-0 flex h-14 items-center justify-between border-b border-[#E0D6C0] bg-[#F6F1E4] px-5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#4A5A2A]" />
          <span className="font-editorial text-xl font-medium text-[#24241E]">
            Health timeline &amp; preferences
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close timeline drawer"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4CCB8] bg-[#EFE8D6] text-[#56554A] hover:text-[#24241E] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
        {/* Patient Profile & Caregiver Consent */}
        <Card tone="sand" className="p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-editorial text-xl font-medium text-[#24241E]">
                {state.patient?.name}, {state.patient?.age}
              </p>
              <p className="text-xs text-[#56554A]">
                {state.patient?.area} · {state.patient?.phone}
              </p>
            </div>
            <Chip tone="normal" label="Consent recorded" />
          </div>
          <div className="rounded-xl bg-[#FBF8F0] border border-[#E0D6C0] p-3 text-xs space-y-1">
            <p className="inline-flex items-center gap-1.5 font-semibold text-[#24241E]">
              <Users className="h-3.5 w-3.5 text-[#4A5A2A]" />
              Caregiver: {state.patient?.caregiver?.name} ({state.patient?.caregiver?.relation})
            </p>
            <p className="text-[#56554A]">
              Phone: {state.patient?.caregiver?.phone} · Access granted {state.patient?.caregiver?.consentDate}
            </p>
          </div>
        </Card>

        {/* Voice & Dictation Preferences (Speech speed, Mute, Auto-send after 2s silence) */}
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#56554A]">
            Voice &amp; dictation preferences
          </h2>

          <Card tone="cream" className="p-4 space-y-4">
            {/* Voice tone selector (Soft & calm default) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-semibold text-[#24241E]">Voice tone</span>
                  {ttsState.activeVoiceName && (
                    <p className="text-[11px] text-[#6B695D] truncate max-w-[230px]">
                      Voice: {ttsState.activeVoiceName}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    ttsState.active && ttsState.tag === 'tone_sample'
                      ? ttsService.stop()
                      : ttsService.speak(VOICE_SAMPLE_TEXT, 'en', { tag: 'tone_sample' })
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[#C9BFA9] bg-[#F6F1E4] px-3 py-1 text-xs font-semibold text-[#4A5A2A] hover:border-[#4A5A2A] cursor-pointer"
                >
                  {ttsState.active && ttsState.tag === 'tone_sample' ? (
                    <>
                      <Square className="h-2.5 w-2.5 fill-current" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      Hear sample
                    </>
                  )}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {TONE_LIST.map((preset) => {
                  const active = (ttsState.tone || 'soft_warm') === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        ttsService.setTone(preset.id);
                        ttsService.speak(VOICE_SAMPLE_TEXT, 'en', { tag: 'tone_sample' });
                      }}
                      className={`min-h-[40px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4]'
                          : 'border-[#DDD4BE] bg-[#F6F1E4] text-[#24241E] hover:border-[#4A5A2A]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#6B695D]">
                {(VOICE_TONE_PRESETS[ttsState.tone] || VOICE_TONE_PRESETS.soft_warm).description}
              </p>
            </div>

            {/* Speech speed */}
            <div className="space-y-2 border-t border-[#EAE2CF] pt-3.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#24241E]">Spoken reply speed</span>
                <span className="text-xs text-[#6B695D]">{ttsState.speed}×</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => ttsService.setSpeed(opt.value)}
                    className={`min-h-[38px] rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      Math.abs((ttsState.speed || 1) - opt.value) < 0.05
                        ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4]'
                        : 'border-[#DDD4BE] bg-[#F6F1E4] text-[#24241E] hover:border-[#4A5A2A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mute toggle */}
            <div className="flex items-center justify-between gap-3 border-t border-[#EAE2CF] pt-3.5">
              <div className="flex items-center gap-2.5">
                {ttsState.muted ? (
                  <VolumeX className="h-4 w-4 text-[#9E3B28]" />
                ) : (
                  <Volume2 className="h-4 w-4 text-[#4A5A2A]" />
                )}
                <div>
                  <p className="text-sm font-semibold text-[#24241E]">Mute spoken replies</p>
                  <p className="text-xs text-[#6B695D]">
                    Replies stay quiet; tap Listen anytime to hear one aloud.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={ttsState.muted}
                onClick={() => ttsService.setMuted(!ttsState.muted)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition cursor-pointer ${
                  ttsState.muted ? 'bg-[#4A5A2A]' : 'bg-[#D4CCB8]'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-[#FBF8F0] transition-transform ${
                    ttsState.muted ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Auto-send after 2s of silence (default OFF) */}
            <div className="flex items-center justify-between gap-3 border-t border-[#EAE2CF] pt-3.5">
              <div>
                <p className="text-sm font-semibold text-[#24241E]">
                  Auto-send after 2s of silence
                </p>
                <p className="text-xs text-[#6B695D]">
                  Sends dictated text 2 seconds after you finish speaking. Default off.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(state.autoSendOnSilence)}
                onClick={() => onToggleAutoSend?.(!state.autoSendOnSilence)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition cursor-pointer ${
                  state.autoSendOnSilence ? 'bg-[#4A5A2A]' : 'bg-[#D4CCB8]'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-[#FBF8F0] transition-transform ${
                    state.autoSendOnSilence ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </Card>
        </section>

        {/* Chronological Health Timeline */}
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#56554A]">
            Your health timeline
          </h2>
          <ol className="space-y-2.5">
            {(state.timelineEvents || []).map((ev) => (
              <li
                key={ev.id}
                className="rounded-2xl border border-[#E2D9C4] bg-[#FBF8F0] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Chip tone="neutral" label={ev.category} showDot={false} />
                  <span className="text-[11px] font-medium text-[#6B695D]">{ev.date}</span>
                </div>
                <p className="text-sm font-semibold text-[#24241E]">{ev.title}</p>
                <p className="text-xs text-[#56554A] leading-relaxed">{ev.detail}</p>
                {ev.reportId && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      onOpenReport?.(ev.reportId);
                    }}
                    className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#4A5A2A] hover:underline cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Open report dashboard
                  </button>
                )}
              </li>
            ))}
          </ol>
        </section>

        {/* Privacy & Consent Note */}
        <Card tone="sage" className="p-4 space-y-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#3F4E22]">
            <ShieldCheck className="h-4 w-4" />
            Privacy &amp; clinical safety
          </p>
          <p className="text-xs leading-relaxed text-[#48473D]">
            CareBridge explains lab reports, organizes bookings, and tracks follow-ups, but is not a doctor and never diagnoses. Sensitive actions always ask for confirmation in chat before proceeding.
          </p>
        </Card>

        {/* Reset Demo State */}
        <div className="pt-2 border-t border-[#E0D6C0]">
          <Button variant="outline" size="sm" onClick={onResetDemo} className="w-full bg-[#FBF8F0]">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset demo care journey
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
