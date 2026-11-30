import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Mic,
  Send,
  Paperclip,
  Volume2,
  Square,
  ChevronDown,
  ChevronUp,
  Check,
  AlertTriangle,
  PhoneCall,
  Users,
  FileText,
  Sparkles,
  CalendarCheck,
  HelpCircle,
} from 'lucide-react';
import { Button, Chip, VoiceWaveSketch } from '../ui';
import { useWisprComposer } from '../../hooks/useWisprComposer';
import { createVoiceSession } from '../../services/voice';

function InlineOptionsCard({
  options = [],
  selectedOptionId = null,
  activeReadingId = null,
  onChoose,
}) {
  const [showOthers, setShowOthers] = useState(false);

  if (selectedOptionId) {
    const chosen = options.find((o) => o.id === selectedOptionId);
    const others = options.filter((o) => o.id !== selectedOptionId);
    return (
      <div className="mt-2.5 space-y-2">
        {chosen && (
          <div className="rounded-2xl border border-[#4A5A2A] bg-[#E8EFE0] px-3.5 py-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#3F4E22]">
                {chosen.index}. {chosen.rankLabel} · Selected
              </span>
              <span className="font-bold text-[#24241E]">₹{chosen.fee}</span>
            </div>
            <p className="mt-0.5 font-semibold text-[#24241E]">{chosen.name}</p>
            <p className="text-[#56554A]">
              {chosen.clinic} · {chosen.slotWeekday}, {chosen.slotTime}
            </p>
          </div>
        )}
        {others.length > 0 && (
          <div className="rounded-xl border border-[#DFD6C0] bg-[#FBF8F0]">
            <button
              type="button"
              onClick={() => setShowOthers((s) => !s)}
              className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-[#56554A] hover:text-[#24241E] cursor-pointer"
            >
              <span>Other options ({others.length})</span>
              {showOthers ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showOthers && (
              <div className="divide-y divide-[#EAE2CF] border-t border-[#EAE2CF]">
                {others.map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#24241E] truncate">
                        {o.index}. {o.rankLabel} — {o.name}
                      </p>
                      <p className="text-[11px] text-[#56554A] truncate">
                        {o.slotWeekday} {o.slotTime} · ₹{o.fee}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChoose?.(o.id)}
                      className="shrink-0 rounded-full border border-[#C9BFA9] px-2.5 py-1 text-[11px] font-semibold text-[#4A5A2A] hover:border-[#4A5A2A] cursor-pointer"
                    >
                      Switch
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-2.5 space-y-2">
      {options.map((opt) => {
        const isReading = activeReadingId === opt.id;
        return (
          <div
            key={opt.id}
            className={`rounded-2xl border px-3.5 py-2.5 transition-all duration-200 ${
              isReading
                ? 'border-[#4A5A2A] bg-[#E8EFE0] ring-2 ring-[#4A5A2A]/35'
                : 'border-[#DDD4BE] bg-[#FBF8F0] hover:border-[#4A5A2A]/60'
            }`}
          >
            {/* Max 3 compact lines per card */}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4A5A2A]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#4A5A2A] text-[10px] text-[#F6F1E4]">
                  {opt.index}
                </span>
                {opt.rankLabel}
              </span>
              <span className="text-xs font-bold text-[#24241E] tabular-nums">₹{opt.fee}</span>
            </div>

            <div className="mt-1 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#24241E] truncate">{opt.name}</p>
                <p className="text-xs text-[#56554A] truncate">
                  {opt.clinic} · {opt.slotWeekday}, {opt.slotTime}
                </p>
              </div>
              <Button
                variant={isReading ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => onChoose?.(opt.id)}
                className="shrink-0 min-h-[34px] px-3.5"
              >
                Choose
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function ConversationPanel({
  state,
  isTyping = false,
  speakingTag = null,
  activeReadingOptionId = null,
  isOverlayOpen = false,
  mobileExpanded = false,
  onToggleMobileExpanded,
  onSendMessage,
  onChooseOption,
  onConfirmAction,
  onBookLab,
  onOpenReport,
  onExplainReport,
  onUploadFile,
  onSpeakMessage,
  onStopSpeaking,
  onTalkToHuman,
  onOpenWisprModal,
  composerFocusTrigger = 0,
}) {
  const prefersReduced = useReducedMotion();
  const threadEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const voiceSessionRef = useRef(null);
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState('');

  const {
    textareaRef,
    value,
    inputSource,
    countdownActive,
    countdownKey,
    focusComposer,
    handleInputChange,
    handleKeyDown,
    submitNow,
  } = useWisprComposer({
    onSubmit: onSendMessage,
    onBargeIn: onStopSpeaking,
    hasPendingConfirmation: Boolean(state.pendingConfirmation),
    hasPendingOptions: Boolean(state.pendingOptions),
    autoSendOnSilence: Boolean(state.autoSendOnSilence),
    disabled: isTyping,
    isOverlayOpen,
  });

  // Scroll smoothly to latest message
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [state.messages?.length, isTyping, mobileExpanded, prefersReduced]);

  // Re-focus composer whenever parent requests it (after assistant speech, after card appears, etc.)
  useEffect(() => {
    if (composerFocusTrigger > 0) {
      focusComposer({ force: false });
    }
  }, [composerFocusTrigger, focusComposer]);

  useEffect(() => {
    return () => {
      voiceSessionRef.current?.cancel();
    };
  }, []);

  const toggleBuiltInMic = () => {
    setMicError('');
    if (micActive) {
      voiceSessionRef.current?.stop();
      setMicActive(false);
      return;
    }
    onStopSpeaking?.();
    setMicActive(true);
    const session = createVoiceSession({
      lang: state.lastLanguage || 'en',
      onPartial: (partial) => {
        handleInputChange(partial, 'mic');
      },
      onFinal: (finalText) => {
        handleInputChange(finalText, 'mic');
      },
      onError: (msg) => {
        setMicError(msg);
        setMicActive(false);
      },
      onEnd: () => {
        setMicActive(false);
        focusComposer({ force: false });
      },
    });
    voiceSessionRef.current = session;
    session.start();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile?.(file.name);
      e.target.value = '';
    }
  };

  const lastMessage = state.messages?.[state.messages.length - 1];
  const contextualHint = state.pendingConfirmation
    ? 'Press your Wispr Flow shortcut and say Yes or No (aama, haan, avunu).'
    : state.pendingOptions
    ? 'Press your Wispr Flow shortcut and say option 1–4 (dusra, randavathu).'
    : 'Press your Wispr Flow shortcut and speak.';

  const renderMessageCard = (msg) => {
    const card = msg.card;
    if (!card) return null;

    if (card.type === 'symptom_summary' && card.summary) {
      return (
        <div className="mt-2.5 rounded-2xl border border-[#DDD4BE] bg-[#FBF8F0] p-3 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold uppercase tracking-wider text-[#4A5A2A]">
              Symptom note added
            </span>
            <Chip tone="normal" label={card.summary.suggestedSpecialty} showDot={false} />
          </div>
          <p className="text-[#24241E]">
            Onset: <strong>{card.summary.onset}</strong> · Severity:{' '}
            <strong>{card.summary.severity}</strong>
          </p>
        </div>
      );
    }

    if (card.type === 'emergency') {
      return (
        <div className="mt-2.5 rounded-2xl border-2 border-[#9E3B28] bg-[#F6E4DC] p-3.5 space-y-2.5">
          <div className="flex items-start gap-2 text-[#842B1A]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <p className="text-xs font-bold">
              Urgent symptom flagged: {(card.redFlags || []).join(', ')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="tel:112"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#9E3B28] px-3.5 text-xs font-semibold text-[#F6F1E4]"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Call emergency
            </a>
            <a
              href={`tel:${state.patient?.caregiver?.phone || '9845099999'}`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#9E3B28] bg-[#FBF8F0] px-3.5 text-xs font-semibold text-[#9E3B28]"
            >
              <Users className="h-3.5 w-3.5" />
              Notify caregiver
            </a>
            <Button variant="outline" size="sm" onClick={onTalkToHuman} className="bg-[#FBF8F0]">
              Talk to a human
            </Button>
          </div>
        </div>
      );
    }

    if (card.type === 'appointment_options') {
      return (
        <InlineOptionsCard
          options={card.options}
          selectedOptionId={card.selectedOptionId}
          activeReadingId={activeReadingOptionId}
          onChoose={onChooseOption}
        />
      );
    }

    if (card.type === 'confirmation') {
      if (card.resolved) {
        return (
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#E8EFE0] px-3 py-1 text-[11px] font-semibold text-[#3F4E22]">
            <Check className="h-3 w-3" />
            {card.resolved === 'yes' ? 'Confirmed' : 'Declined'}
          </div>
        );
      }
      return (
        <div className="mt-3 flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => onConfirmAction?.('yes')}
            className="flex-1"
          >
            <Check className="h-3.5 w-3.5" />
            Yes, confirm
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onConfirmAction?.('no')}
            className="flex-1 bg-[#FBF8F0]"
          >
            No
          </Button>
        </div>
      );
    }

    if (card.type === 'booked' && card.option) {
      return (
        <div className="mt-2.5 rounded-2xl border border-[#BFCF9F] bg-[#E8EFE0] px-3.5 py-3 text-xs space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-bold text-[#3F4E22]">
              <CalendarCheck className="h-3.5 w-3.5" />
              Booked
            </span>
            <span className="font-bold text-[#24241E]">₹{card.option.fee}</span>
          </div>
          <p className="font-semibold text-[#24241E]">{card.option.name}</p>
          <p className="text-[#48473D]">
            {card.option.clinic} · {card.option.slotWeekday}, {card.option.slotTime}
          </p>
        </div>
      );
    }

    if (card.type === 'tests_labs' && card.testOrder) {
      return (
        <div className="mt-2.5 rounded-2xl border border-[#DDD4BE] bg-[#FBF8F0] p-3 text-xs space-y-2">
          <p className="font-semibold text-[#24241E]">{card.testOrder.testName}</p>
          <p className="text-[#56554A]">{card.testOrder.whyPlain}</p>
          <div className="space-y-1.5 pt-1">
            {(card.labs || []).slice(0, 3).map((lab) => {
              const price = lab.prices[card.testOrder.testName] || lab.prices.default;
              return (
                <div
                  key={lab.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#EFE8D6] px-2.5 py-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#24241E] truncate">
                      {lab.name} · ₹{price}
                    </p>
                    <p className="text-[11px] text-[#56554A] truncate">{lab.nextSlot}</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onBookLab?.(card.testOrder.id, lab.id)}
                    className="min-h-[30px] px-3 bg-[#FBF8F0] shrink-0"
                  >
                    Book
                  </Button>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (card.type === 'report_ready') {
      return (
        <div className="mt-2.5 rounded-2xl border border-[#DDD4BE] bg-[#FBF8F0] p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#4A5A2A]">
                Report ready
              </p>
              <p className="text-sm font-semibold text-[#24241E] truncate">{card.reportName}</p>
              <p className="text-[11px] text-[#56554A]">
                {card.dateLabel} · {card.lab}
              </p>
            </div>
            <Chip tone={card.overallStatus} label={card.statusLabel} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => onOpenReport?.(card.reportId)}
              className="flex-1"
            >
              <FileText className="h-3.5 w-3.5" />
              Open full report
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onExplainReport?.(card.reportId, msg.lang)}
              className="flex-1 bg-[#F6F1E4]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#4A5A2A]" />
              Explain it to me
            </Button>
          </div>
        </div>
      );
    }

    if (card.type === 'recap' && card.recap) {
      return (
        <div className="mt-2.5 rounded-2xl border border-[#C5D3AE] bg-[#E8EFE0] p-3 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-bold text-[#3F4E22]">
              <Sparkles className="h-3.5 w-3.5" />
              Post-visit recap · {card.recap.doctorName}
            </span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 text-[#24241E]">
            {(card.recap.bullets || []).slice(0, 3).map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </div>
      );
    }

    return null;
  };

  return (
    <aside
      aria-label="CareBridge voice conversation"
      className={`fixed inset-x-0 bottom-0 z-40 flex flex-col border-t border-[#D8CEB8] bg-[#FBF8F0] shadow-[0_-12px_40px_-12px_rgba(36,36,30,0.2)] transition-all duration-200 lg:sticky lg:top-16 lg:z-20 lg:h-[calc(100vh-4rem)] lg:w-[38%] lg:shrink-0 lg:border-l lg:border-t-0 lg:shadow-none ${
        mobileExpanded ? 'h-[86vh] rounded-t-[28px] lg:rounded-none' : 'h-auto rounded-t-[24px] lg:rounded-none'
      }`}
    >
      {/* Mobile Collapsed Bottom Sheet Handle Bar (< lg) */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => onToggleMobileExpanded?.(!mobileExpanded)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
          aria-expanded={mobileExpanded}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#4A5A2A] text-[#F6F1E4]">
              <Mic className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4A5A2A]">
                Care conversation
              </p>
              <p className="text-xs text-[#24241E] truncate">
                {lastMessage?.text || 'Tap to speak or reply'}
              </p>
            </div>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFE8D6] text-[#24241E]">
            {mobileExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </span>
        </button>
      </div>

      {/* Desktop Conversation Top Header */}
      <div className="hidden lg:flex items-center justify-between border-b border-[#E6DEC9] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <VoiceWaveSketch className="h-8 w-12" />
          <div>
            <p className="font-editorial text-lg font-medium leading-none text-[#24241E]">
              Care conversation
            </p>
            <p className="mt-1 text-[11px] text-[#6B695D]">
              {inputSource === 'mic' ? 'Built-in mic active' : 'Wispr dictation ready'}
            </p>
          </div>
        </div>
        {speakingTag && (
          <button
            type="button"
            onClick={onStopSpeaking}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A5A2A] px-3 py-1 text-xs font-semibold text-[#F6F1E4] cursor-pointer"
          >
            <Square className="h-2.5 w-2.5 fill-current" />
            Stop voice
          </button>
        )}
      </div>

      {/* Scrollable Thread (visible on desktop OR when mobile sheet is expanded) */}
      <div
        className={`flex-1 overflow-y-auto px-4 py-4 sm:px-5 space-y-3.5 ${
          mobileExpanded ? 'block' : 'hidden lg:block'
        }`}
      >
        <AnimatePresence initial={false}>
          {(state.messages || []).map((msg) => {
            const isPatient = msg.role === 'patient';
            const isSpeakingThis = speakingTag === msg.id;

            return (
              <motion.div
                key={msg.id}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReduced ? 0.01 : 0.2 }}
                className={`flex ${isPatient ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-[22px] px-4 py-3 ${
                    isPatient
                      ? 'rounded-br-md bg-[#4A5A2A] text-[#F6F1E4]'
                      : 'rounded-bl-md border border-[#E2D9C4] bg-[#EFE8D6] text-[#24241E]'
                  }`}
                >
                  <p className="text-[14.5px] leading-relaxed whitespace-pre-wrap break-words">
                    {msg.text}
                  </p>

                  {!isPatient && renderMessageCard(msg)}

                  <div
                    className={`mt-2 flex items-center justify-between gap-3 text-[10px] ${
                      isPatient ? 'text-[#DCE4CC]' : 'text-[#6B695D]'
                    }`}
                  >
                    <span>{msg.timestamp}</span>
                    {!isPatient && (
                      <button
                        type="button"
                        onClick={() =>
                          isSpeakingThis
                            ? onStopSpeaking?.()
                            : onSpeakMessage?.(msg)
                        }
                        aria-label={isSpeakingThis ? 'Stop listening' : 'Listen to message aloud'}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold transition cursor-pointer ${
                          isSpeakingThis
                            ? 'bg-[#4A5A2A] text-[#F6F1E4]'
                            : 'text-[#4A5A2A] hover:bg-[#E2E7D5]'
                        }`}
                      >
                        {isSpeakingThis ? (
                          <>
                            <Square className="h-2.5 w-2.5 fill-current" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3 w-3" />
                            Listen
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {isTyping && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-1.5 rounded-[20px] rounded-bl-md border border-[#E2D9C4] bg-[#EFE8D6] px-4 py-3">
              <span className="h-2 w-2 rounded-full bg-[#4A5A2A]/60 animate-bounce" />
              <span
                className="h-2 w-2 rounded-full bg-[#4A5A2A]/60 animate-bounce"
                style={{ animationDelay: '120ms' }}
              />
              <span
                className="h-2 w-2 rounded-full bg-[#4A5A2A]/60 animate-bounce"
                style={{ animationDelay: '240ms' }}
              />
            </div>
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* SINGLE COMPOSER BAR (always mounted on desktop; shown when expanded on mobile) */}
      <div
        className={`shrink-0 border-t border-[#E0D6C0] bg-[#F6F1E4] px-3.5 py-3 sm:px-4 ${
          mobileExpanded ? 'block' : 'hidden lg:block'
        }`}
      >
        {micError && (
          <p className="mb-2 rounded-xl bg-[#F6E4DC] px-3 py-1.5 text-xs text-[#842B1A]">
            {micError}
          </p>
        )}

        <div className="flex items-end gap-2 rounded-[24px] border border-[#C9BFA9] bg-[#FBF8F0] p-1.5 focus-within:border-[#4A5A2A] focus-within:ring-2 focus-within:ring-[#4A5A2A]/15">
          {/* Attach report */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach a lab report"
            title="Upload lab report"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#56554A] hover:bg-[#EFE8D6] hover:text-[#24241E] transition cursor-pointer"
          >
            <Paperclip className="h-4.5 w-4.5" />
          </button>

          {/* Auto-growing Wispr-ready Textarea (zero script filtering) */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => handleInputChange(e.target.value, 'wispr')}
            onKeyDown={handleKeyDown}
            placeholder="Speak with Wispr or type here..."
            aria-label="Message CareBridge"
            className="flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-snug text-[#24241E] placeholder:text-[#7B786B] focus:outline-none"
            style={{ minHeight: '46px', maxHeight: '136px' }}
          />

          {/* ONE big built-in mic button (secondary fallback) */}
          <button
            type="button"
            onClick={toggleBuiltInMic}
            aria-label={micActive ? 'Stop built-in microphone' : 'Use built-in mic'}
            title="Use built-in mic"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
              micActive
                ? 'border-[#9E3B28] bg-[#9E3B28] text-[#F6F1E4] animate-pulse'
                : 'border-[#D4CCB8] bg-[#EFE8D6] text-[#4A5A2A] hover:border-[#4A5A2A]'
            }`}
          >
            <Mic className="h-5 w-5" />
          </button>

          {/* Send */}
          <button
            type="button"
            onClick={() => submitNow()}
            disabled={!value.trim() || isTyping}
            aria-label="Send message"
            className="flex h-11 px-4 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#4A5A2A] text-xs font-semibold text-[#F6F1E4] hover:bg-[#37451D] disabled:opacity-40 transition cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </div>

        {/* 2s auto-send silence countdown line (only when enabled in Profile drawer) */}
        {countdownActive && (
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#E3DCC9]">
            <div
              key={countdownKey}
              className="h-full bg-[#4A5A2A]"
              style={{ animation: 'carebridgeCountdown 2s linear forwards' }}
            />
          </div>
        )}

        {/* Wispr dictation hint + 3-step setup link */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#6B695D]">
          <span>{contextualHint}</span>
          <button
            type="button"
            onClick={onOpenWisprModal}
            className="inline-flex items-center gap-1 font-semibold text-[#4A5A2A] hover:underline cursor-pointer"
          >
            <HelpCircle className="h-3 w-3" />
            How to set up Wispr
          </button>
        </div>
      </div>
    </aside>
  );
}
