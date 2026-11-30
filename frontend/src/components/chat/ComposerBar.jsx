import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Paperclip,
  Square,
  FileText,
  AlertTriangle,
  Upload,
  Keyboard,
} from 'lucide-react';

export default function ComposerBar({
  textareaRef,
  inputText,
  onInputChange,
  onSend,
  onClear,
  onMicPress,
  onStopAudio,
  voiceState, // idle | listening | thinking | speaking
  volume,
  liveStatusText,
  inputSource, // 'wispr_dictation' | 'built_in_mic'
  isConfirmPending,
  autoSendCountdownKey, // non-null number when 2s auto-send countdown is running
  micEnabled,
  onToggleMic,
  voiceReplyEnabled,
  onToggleVoiceReply,
  uploadingReport,
  onUploadFile,
  onUseSampleReport,
  onOpenWisprSetup,
}) {
  const fileRef = useRef(null);
  const [attachOpen, setAttachOpen] = useState(false);

  // Smooth auto-growing textarea with zero layout shift
  useLayoutEffect(() => {
    const el = textareaRef?.current;
    if (!el) return;
    el.style.height = '52px';
    const next = Math.min(144, Math.max(52, el.scrollHeight));
    el.style.height = `${next}px`;
  }, [inputText, textareaRef]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClear();
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (inputText.trim() && voiceState !== 'thinking') {
        onSend();
      }
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachOpen(false);
      onUploadFile(file);
      e.target.value = '';
    }
  };

  const isListening = voiceState === 'listening';
  const isSpeaking = voiceState === 'speaking';

  return (
    <div className="shrink-0 border-t border-[#D8CEB8] bg-[#F6F1E4]/95 px-3 pt-2.5 pb-3 sm:px-5">
      <div className="relative mx-auto max-w-[720px]">
        {/* Speaking status + Stop button OR Built-in Mic listening bar */}
        {(isSpeaking || isListening || liveStatusText) && (
          <div className="mb-2 flex items-center justify-between gap-3 rounded-2xl border border-[#D8CEB8] bg-[#EFE8D6] px-4 py-2 text-xs text-[#24241E]">
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isListening
                    ? 'animate-pulse bg-[#B85D3B]'
                    : isSpeaking
                    ? 'animate-pulse bg-[#4A5A2A]'
                    : 'bg-[#4A5A2A]'
                }`}
              />
              <span className="font-medium">
                {liveStatusText ||
                  (isSpeaking
                    ? 'CareBridge is speaking… start dictating or tap Stop to interrupt'
                    : 'Built-in mic listening… tap Stop when finished')}
              </span>
            </div>

            {isSpeaking && (
              <button
                type="button"
                onClick={onStopAudio}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-[#B85D3B] px-3 text-[11px] font-semibold text-[#F6F1E4] hover:bg-[#9E3B28]"
              >
                <Square className="h-3 w-3" />
                Stop
              </button>
            )}

            {isListening && (
              <div className="flex h-4 items-center gap-1" aria-hidden="true">
                {[0.5, 0.9, 1.0, 0.75, 0.55].map((w, i) => (
                  <span
                    key={i}
                    className="w-1 rounded-full bg-[#B85D3B] transition-all duration-100"
                    style={{
                      height: `${Math.max(25, Math.min(100, (0.25 + volume * 0.9) * w * 100))}%`,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Attach Report Popover */}
        {attachOpen && (
          <div
            data-keep-focus="true"
            className="absolute bottom-full left-0 z-40 mb-2 w-64 rounded-2xl border border-[#D8CEB8] bg-[#F6F1E4] p-2 shadow-lg"
          >
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[#24241E] hover:bg-[#EFE8D6]"
            >
              <Upload className="h-4 w-4 text-[#4A5A2A]" />
              Upload lab photo or PDF
            </button>
            <button
              type="button"
              onClick={() => {
                setAttachOpen(false);
                onUseSampleReport('normal');
              }}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[#24241E] hover:bg-[#EFE8D6]"
            >
              <FileText className="h-4 w-4 text-[#4A5A2A]" />
              Try sample report (Hb 10.2)
            </button>
            <button
              type="button"
              onClick={() => {
                setAttachOpen(false);
                onUseSampleReport('critical');
              }}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[#9E3B28] hover:bg-[#F5E5DC]"
            >
              <AlertTriangle className="h-4 w-4 text-[#9E3B28]" />
              Test critical report (K+ 6.4)
            </button>
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Active input source pill */}
        <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] text-[#56554A]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            {inputSource === 'built_in_mic' ? (
              <>
                <Mic className="h-3 w-3 text-[#B85D3B]" />
                <span className="text-[#9E3B28]">Built-in mic</span>
              </>
            ) : (
              <>
                <Keyboard className="h-3 w-3 text-[#4A5A2A]" />
                <span className="text-[#4A5A2A]">Wispr dictation</span>
              </>
            )}
          </span>
          <span className="hidden sm:inline">Enter to send · Shift+Enter newline · Esc clears</span>
        </div>

        {/* Main Auto-Growing Composer Box */}
        <div
          className={`overflow-hidden rounded-[24px] border bg-[#EFE8D6] shadow-sm transition-colors ${
            isConfirmPending
              ? 'border-[#4A5A2A] ring-2 ring-[#4A5A2A]/20'
              : 'border-[#C9BFA9] focus-within:border-[#4A5A2A]'
          }`}
        >
          <div className="flex items-end gap-1.5 p-2">
            {/* Compact left utility icons: Attach + Speaker toggle */}
            <div className="flex shrink-0 items-center gap-0.5 pb-1">
              <button
                type="button"
                disabled={uploadingReport}
                onClick={() => setAttachOpen((v) => !v)}
                aria-label="Upload lab report"
                title="Upload lab report photo or PDF"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#56554A] hover:bg-[#E7DEC8] hover:text-[#24241E] disabled:opacity-50 cursor-pointer"
              >
                <Paperclip className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={onToggleVoiceReply}
                aria-label={voiceReplyEnabled ? 'Mute spoken replies' : 'Unmute spoken replies'}
                title={voiceReplyEnabled ? 'Spoken replies on' : 'Spoken replies muted'}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${
                  voiceReplyEnabled
                    ? 'text-[#4A5A2A] hover:bg-[#E7DEC8]'
                    : 'bg-[#F5E5DC] text-[#9E3B28]'
                }`}
              >
                {voiceReplyEnabled ? (
                  <Volume2 className="h-4.5 w-4.5" />
                ) : (
                  <VolumeX className="h-4.5 w-4.5" />
                )}
              </button>
            </div>

            {/* Large Auto-Growing Textarea — primary target for Wispr Flow desktop dictation */}
            <textarea
              ref={textareaRef}
              rows={1}
              autoFocus
              value={inputText}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isConfirmPending
                  ? 'Press your Wispr shortcut and say yes or no…'
                  : 'Press your Wispr shortcut and speak in English, Hindi, Tamil, or Telugu…'
              }
              aria-label="Message input for Wispr dictation or typing"
              style={{ height: '52px' }}
              className="max-h-[144px] min-h-[52px] flex-1 resize-none overflow-y-auto bg-transparent px-2 py-3 text-[16px] leading-snug text-[#24241E] placeholder:text-[#787567] focus:outline-none"
            />

            {/* Secondary Built-in Mic fallback button (Gemini STT) */}
            <button
              type="button"
              disabled={!micEnabled}
              onClick={onMicPress}
              aria-label={isListening ? 'Stop built-in mic' : 'Use built-in mic'}
              title="Use built-in mic (Gemini STT fallback)"
              className={`mb-0.5 flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-all disabled:opacity-40 ${
                isListening
                  ? 'border-[#B85D3B] bg-[#B85D3B] text-[#F6F1E4] ring-4 ring-[#B85D3B]/20'
                  : 'border-[#C9BFA9] bg-[#F6F1E4] text-[#56554A] hover:border-[#4A5A2A] hover:text-[#24241E]'
              }`}
            >
              {isListening ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-4 w-4" />}
              <span className="hidden md:inline">
                {isListening ? 'Stop mic' : 'Use built-in mic'}
              </span>
            </button>

            {/* Primary Send Button */}
            <button
              type="button"
              disabled={!inputText.trim() || voiceState === 'thinking'}
              onClick={onSend}
              aria-label="Send message"
              className="mb-0.5 flex h-11 min-w-[52px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#4A5A2A] px-4 text-sm font-semibold text-[#F6F1E4] transition-colors hover:bg-[#37451D] disabled:opacity-35"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>

          {/* Optional 2-second Auto-Send Countdown Bar */}
          {autoSendCountdownKey !== null && (
            <div className="h-1 w-full bg-[#E0D6C0]" aria-label="Auto-sending in 2 seconds, press Escape to cancel">
              <div
                key={autoSendCountdownKey}
                className="h-full bg-[#4A5A2A]"
                style={{
                  animation: 'carebridgeCountdown 2s linear forwards',
                }}
              />
            </div>
          )}
        </div>

        {/* Subtle Wispr Dictation Hint + Setup Link */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
          <p
            className={
              isConfirmPending ? 'font-semibold text-[#4A5A2A]' : 'text-[#56554A]'
            }
          >
            {isConfirmPending
              ? 'Press your Wispr shortcut and say yes or no.'
              : 'Press your Wispr Flow shortcut and speak. Your words will appear here.'}
          </p>
          <button
            type="button"
            onClick={onOpenWisprSetup}
            className="font-semibold text-[#4A5A2A] underline decoration-[#8B9B6E] underline-offset-4 hover:text-[#37451D]"
          >
            How to set up Wispr
          </button>
        </div>
      </div>
    </div>
  );
}
