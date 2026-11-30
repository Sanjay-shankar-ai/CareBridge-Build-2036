// Wispr-Flow-optimized composer hook.
// Handles autofocus, safe re-focusing, paste/burst Indic + English input,
// barge-in speech stop, trailing send commands ("send"/"bhejo"/"anuppu"),
// short auto-submit (<=3 words when confirmation or option choice is pending),
// and optional 2-second silence auto-send with countdown cancellation.

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  cleanDictatedReply,
  extractTrailingSendCommand,
  parseOptionChoice,
  parseYesNo,
} from '../mock/i18nReplies';

export function useWisprComposer({
  onSubmit,
  onBargeIn,
  hasPendingConfirmation = false,
  hasPendingOptions = false,
  autoSendOnSilence = false,
  disabled = false,
  isOverlayOpen = false,
}) {
  const [value, setValue] = useState('');
  const [inputSource, setInputSource] = useState('wispr'); // 'wispr' | 'mic'
  const [countdownKey, setCountdownKey] = useState(0);
  const [countdownActive, setCountdownActive] = useState(false);

  const textareaRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const shortSubmitTimerRef = useRef(null);

  const clearTimers = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (shortSubmitTimerRef.current) {
      clearTimeout(shortSubmitTimerRef.current);
      shortSubmitTimerRef.current = null;
    }
    setCountdownActive(false);
  }, []);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextH = Math.min(136, Math.max(46, el.scrollHeight));
    el.style.height = `${nextH}px`;
  }, []);

  useEffect(() => {
    resizeTextarea();
  }, [value, resizeTextarea]);

  /**
   * Focus composer without stealing focus if user is inside a modal, drawer, or another form input.
   */
  const focusComposer = useCallback(
    ({ force = false } = {}) => {
      if (isOverlayOpen && !force) return;
      const el = textareaRef.current;
      if (!el) return;
      const active = document.activeElement;
      const isAnotherInput =
        active &&
        active !== el &&
        active !== document.body &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable);
      if (isAnotherInput && !force) return;
      try {
        el.focus({ preventScroll: true });
      } catch {
        el.focus();
      }
    },
    [isOverlayOpen]
  );

  // Autofocus on initial mount & when window regains focus
  useEffect(() => {
    const id = setTimeout(() => focusComposer({ force: true }), 80);
    const onWinFocus = () => {
      setTimeout(() => focusComposer({ force: false }), 60);
    };
    window.addEventListener('focus', onWinFocus);
    return () => {
      clearTimeout(id);
      window.removeEventListener('focus', onWinFocus);
      clearTimers();
    };
  }, [focusComposer, clearTimers]);

  const submitNow = useCallback(
    (explicitText) => {
      clearTimers();
      const raw = explicitText != null ? explicitText : value;
      const trimmed = (raw || '').trim();
      if (!trimmed || disabled) return;
      setValue('');
      if (textareaRef.current) {
        textareaRef.current.style.height = '46px';
      }
      onSubmit?.(trimmed);
      setTimeout(() => focusComposer({ force: false }), 60);
    },
    [clearTimers, value, disabled, onSubmit, focusComposer]
  );

  const handleInputChange = useCallback(
    (nextText, source = 'wispr') => {
      // Barge-in: immediately halt TTS playback the instant dictation or typing arrives
      if (nextText && nextText !== value) {
        onBargeIn?.();
      }
      setInputSource(source);
      clearTimers();

      // 1. Check trailing send word ("send", "bhejo", "anuppu", etc.)
      const { shouldSend, cleanedText } = extractTrailingSendCommand(nextText);
      if (shouldSend && cleanedText) {
        submitNow(cleanedText);
        return;
      }

      setValue(nextText);

      const cleaned = cleanDictatedReply(nextText);
      if (!cleaned) return;

      const wordCount = cleaned.split(/\s+/).filter(Boolean).length;

      // 2. Auto-submit short dictated replies (<= 3 words) when a confirmation or option choice is pending
      if (wordCount <= 3 && (hasPendingConfirmation || hasPendingOptions)) {
        const isYesNo = hasPendingConfirmation && Boolean(parseYesNo(cleaned));
        const isOption = hasPendingOptions && Boolean(parseOptionChoice(cleaned));
        if (isYesNo || isOption) {
          shortSubmitTimerRef.current = setTimeout(() => {
            submitNow(cleaned);
          }, 520);
          return;
        }
      }

      // 3. Optional "Auto-send after 2s of silence" setting (default OFF)
      if (autoSendOnSilence && cleaned.length > 1) {
        setCountdownKey((k) => k + 1);
        setCountdownActive(true);
        silenceTimerRef.current = setTimeout(() => {
          submitNow(nextText);
        }, 2000);
      }
    },
    [
      value,
      onBargeIn,
      clearTimers,
      submitNow,
      hasPendingConfirmation,
      hasPendingOptions,
      autoSendOnSilence,
    ]
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        clearTimers();
        setValue('');
        return;
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitNow();
      }
    },
    [clearTimers, submitNow]
  );

  return {
    textareaRef,
    value,
    setValue,
    inputSource,
    setInputSource,
    countdownActive,
    countdownKey,
    focusComposer,
    handleInputChange,
    handleKeyDown,
    submitNow,
    clearTimers,
  };
}
