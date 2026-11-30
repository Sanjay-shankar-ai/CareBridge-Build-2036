import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Volume2,
  Square,
  Download,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  PhoneCall,
  CalendarPlus,
  Plus,
  Check,
  Mic,
  Send,
  Loader2,
  Stethoscope,
  Sparkles,
  MessageSquare,
} from 'lucide-react';
import { apiFetch, API_BASE, getStoredToken } from '../../lib/api';
import { SpeechPlayer, VoiceCaptureSession } from '../../lib/voiceEngine';
import { RangeBar, StatusChip, TrendSparkline } from './RangeBarAndSparkline';
import DoctorClinicalReportView from './DoctorClinicalReportView';

const LANG_OPTIONS = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'ta', label: 'த' },
  { code: 'te', label: 'తె' },
];

const DIRECTION_BADGES = {
  improving: { label: 'Improving', cls: 'bg-[#E6ECDB] text-[#3F4E22]' },
  worsening: { label: 'Watch closely', cls: 'bg-[#F6E4DC] text-[#9A4426]' },
  stable: { label: 'Steady', cls: 'bg-[#EFE8D6] text-[#56554A]' },
};

export default function ReportDashboardPanel({
  open,
  reportId,
  viewer = 'patient', // 'patient' | 'doctor'
  initialLang = 'en',
  onClose,
  onTalkToHuman,
  onBookFollowUp,
  onReportQuestionAnswered,
  onDoctorAdviceSaved,
  onCriticalAcknowledged,
}) {
  const [lang, setLang] = useState(initialLang || 'en');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());
  const [speakingTag, setSpeakingTag] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Patient: Ask about this report
  const [askText, setAskText] = useState('');
  const [asking, setAsking] = useState(false);
  const [lastQa, setLastQa] = useState(null);
  const [micListening, setMicListening] = useState(false);
  const [togglingQ, setTogglingQ] = useState(null);

  // Doctor: Add advice
  const [adviceText, setAdviceText] = useState('');
  const [savingAdvice, setSavingAdvice] = useState(false);
  const [adviceSavedRecap, setAdviceSavedRecap] = useState(null);
  const [acknowledging, setAcknowledging] = useState(false);

  const playerRef = useRef(null);
  const captureRef = useRef(null);
  const askInputRef = useRef(null);
  const abnormalQueueCancelRef = useRef(false);

  useEffect(() => {
    if (initialLang && ['en', 'hi', 'ta', 'te'].includes(initialLang)) {
      setLang(initialLang);
    }
  }, [initialLang, reportId]);

  const stopSpeaking = useCallback(() => {
    abnormalQueueCancelRef.current = true;
    playerRef.current?.stop();
    setSpeakingTag(null);
  }, []);

  const speakText = useCallback(
    async (text, tag, speakLang) => {
      if (!text) return;
      if (speakingTag === tag) {
        stopSpeaking();
        return;
      }
      stopSpeaking();
      abnormalQueueCancelRef.current = false;
      if (!playerRef.current) {
        playerRef.current = new SpeechPlayer({ speed: 1.0 });
      }
      setSpeakingTag(tag);
      try {
        await playerRef.current.speak(text, speakLang || lang || 'en');
      } finally {
        setSpeakingTag((cur) => (cur === tag ? null : cur));
      }
    },
    [lang, speakingTag, stopSpeaking]
  );

  const fetchDashboard = useCallback(
    async (useLang) => {
      if (!reportId) return;
      setLoading(true);
      setError('');
      try {
        const endpoint =
          viewer === 'doctor'
            ? `/doctor/reports/${reportId}/dashboard?lang=${encodeURIComponent(useLang)}`
            : `/reports/${reportId}/dashboard?lang=${encodeURIComponent(useLang)}`;
        const data = await apiFetch(endpoint);
        setDashboard(data);
        setAdviceText(data.doctor_advice || '');
        // Expand the first abnormal item automatically for patients; keep doctor table compact & scannable
        if (viewer === 'patient') {
          const firstAbnormal = (data.panels || [])
            .flatMap((p) => p.values || [])
            .find((v) => v.status !== 'normal');
          if (firstAbnormal) {
            setExpandedKeys(new Set([firstAbnormal.key]));
          } else {
            setExpandedKeys(new Set());
          }
        } else {
          setExpandedKeys(new Set());
        }
      } catch (err) {
        setError(err.message || 'Could not load report dashboard.');
      } finally {
        setLoading(false);
      }
    },
    [reportId, viewer]
  );

  useEffect(() => {
    if (open && reportId) {
      setLastQa(null);
      setAdviceSavedRecap(null);
      fetchDashboard(lang);
    } else {
      stopSpeaking();
      captureRef.current?.cancel();
      setMicListening(false);
    }
  }, [open, reportId, lang, fetchDashboard, stopSpeaking]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && open) {
        stopSpeaking();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, stopSpeaking]);

  useEffect(() => {
    return () => {
      playerRef.current?.stop();
      captureRef.current?.cancel();
    };
  }, []);

  const handleReadAllAbnormal = async () => {
    if (!dashboard?.abnormal_spoken?.length) {
      if (dashboard?.summary) {
        await speakText(dashboard.summary, 'summary', dashboard.language);
      }
      return;
    }
    if (speakingTag === 'abnormal_all') {
      stopSpeaking();
      return;
    }
    stopSpeaking();
    abnormalQueueCancelRef.current = false;
    if (!playerRef.current) {
      playerRef.current = new SpeechPlayer({ speed: 1.0 });
    }
    setSpeakingTag('abnormal_all');
    try {
      for (const item of dashboard.abnormal_spoken) {
        if (abnormalQueueCancelRef.current) break;
        setExpandedKeys((prev) => new Set([...prev, item.key]));
        await playerRef.current.speak(item.text, dashboard.language || lang);
      }
    } finally {
      setSpeakingTag((cur) => (cur === 'abnormal_all' ? null : cur));
    }
  };

  const toggleRow = (key) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleToggleBriefQuestion = async (q) => {
    if (viewer !== 'patient' || !dashboard) return;
    setTogglingQ(q.id);
    try {
      const nextAdded = !q.added;
      const res = await apiFetch(`/reports/${dashboard.report_id}/brief-questions`, {
        method: 'POST',
        body: JSON.stringify({ question_id: q.id, added: nextAdded }),
      });
      setDashboard((prev) =>
        prev
          ? {
              ...prev,
              brief_question_ids: res.brief_question_ids,
              patient_added_questions: res.patient_added_questions,
              questions: (prev.questions || []).map((item) =>
                item.id === q.id ? { ...item, added: nextAdded } : item
              ),
            }
          : prev
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setTogglingQ(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!dashboard) return;
    setDownloadingPdf(true);
    try {
      const token = getStoredToken();
      const path =
        viewer === 'doctor'
          ? `/doctor/reports/${dashboard.report_id}/pdf`
          : `/reports/${dashboard.report_id}/pdf`;
      const res = await fetch(`${API_BASE}${path}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Could not generate PDF.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `carebridge-${(dashboard.report_name || 'report')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
    } catch (err) {
      setError(err.message);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleAskSubmit = async (explicitText) => {
    const q = (explicitText ?? askText).trim();
    if (!q || !dashboard || asking) return;
    stopSpeaking();
    setAsking(true);
    setError('');
    try {
      const res = await apiFetch(`/reports/${dashboard.report_id}/ask`, {
        method: 'POST',
        body: JSON.stringify({ question: q, preferred_language: lang }),
      });
      setAskText('');
      setLastQa({ question: q, answer: res.answer, language: res.detected_language });
      onReportQuestionAnswered?.({ question: q, answer: res.answer, language: res.detected_language });
      await speakText(res.answer, 'qa_answer', res.detected_language || lang);
      askInputRef.current?.focus();
    } catch (err) {
      setError(err.message || 'Could not answer that question right now.');
    } finally {
      setAsking(false);
    }
  };

  const handleToggleAskMic = async () => {
    if (micListening) {
      captureRef.current?.stop();
      setMicListening(false);
      return;
    }
    stopSpeaking();
    setMicListening(true);
    try {
      const session = new VoiceCaptureSession({
        preferredLanguage: lang,
        onPartial: (text) => {
          if (text) setAskText(text);
        },
        onError: (msg) => {
          setError(msg || 'Microphone unavailable.');
          setMicListening(false);
        },
        onFinal: (finalText) => {
          setMicListening(false);
          if (finalText && finalText.trim()) {
            setAskText(finalText.trim());
            handleAskSubmit(finalText.trim());
          }
        },
      });
      captureRef.current = session;
      await session.start();
    } catch {
      setMicListening(false);
    }
  };

  const handleSaveDoctorAdvice = async (e) => {
    e?.preventDefault();
    if (!adviceText.trim() || !dashboard || savingAdvice) return;
    setSavingAdvice(true);
    setError('');
    try {
      const res = await apiFetch(`/doctor/reports/${dashboard.report_id}/advice`, {
        method: 'POST',
        body: JSON.stringify({ advice: adviceText.trim() }),
      });
      setAdviceSavedRecap(res.voice_recap);
      setDashboard((prev) => (prev ? { ...prev, doctor_advice: res.doctor_advice } : prev));
      onDoctorAdviceSaved?.(res);
    } catch (err) {
      setError(err.message || 'Could not save advice.');
    } finally {
      setSavingAdvice(false);
    }
  };

  const handleAcknowledgeCritical = async () => {
    if (!dashboard || acknowledging) return;
    setAcknowledging(true);
    try {
      await apiFetch(`/doctor/reports/${dashboard.report_id}/acknowledge`, { method: 'POST' });
      setDashboard((prev) =>
        prev && prev.critical_alert
          ? { ...prev, critical_alert: { ...prev.critical_alert, acknowledged_by_doctor: true } }
          : prev
      );
      onCriticalAcknowledged?.(dashboard.report_id);
    } catch (err) {
      setError(err.message);
    } finally {
      setAcknowledging(false);
    }
  };

  const abnormalCount =
    (dashboard?.counts?.slightly_off || 0) +
    (dashboard?.counts?.attention || 0) +
    (dashboard?.counts?.critical || 0);

  const isDoctor = viewer === 'doctor';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => {
            stopSpeaking();
            onClose?.();
          }}
          className={`fixed inset-0 z-50 bg-[#24241E]/45 backdrop-blur-[3px] flex ${
            isDoctor ? 'items-center justify-center p-2 sm:p-5' : 'justify-end'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={isDoctor ? 'Clinical Report Desk' : 'Lab Report Dashboard'}
        >
          <motion.div
            initial={isDoctor ? { scale: 0.97, opacity: 0, y: 12 } : { x: '100%' }}
            animate={isDoctor ? { scale: 1, opacity: 1, y: 0 } : { x: 0 }}
            exit={isDoctor ? { scale: 0.97, opacity: 0, y: 12 } : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full h-full bg-[#F6F1E4] text-[#24241E] shadow-2xl flex flex-col overflow-hidden ${
              isDoctor
                ? 'max-w-5xl max-h-[93vh] rounded-[28px] border border-[#D8CEB8]'
                : 'max-w-[860px] border-l border-[#DFD7C4]'
            }`}
          >
            {isDoctor ? (
              <DoctorClinicalReportView
                dashboard={dashboard}
                loading={loading}
                error={error}
                lang={lang}
                setLang={setLang}
                speakingTag={speakingTag}
                speakText={speakText}
                stopSpeaking={stopSpeaking}
                onClose={onClose}
                adviceText={adviceText}
                setAdviceText={setAdviceText}
                savingAdvice={savingAdvice}
                adviceSavedRecap={adviceSavedRecap}
                handleSaveDoctorAdvice={handleSaveDoctorAdvice}
                acknowledging={acknowledging}
                handleAcknowledgeCritical={handleAcknowledgeCritical}
                handleDownloadPdf={handleDownloadPdf}
                downloadingPdf={downloadingPdf}
                expandedKeys={expandedKeys}
                toggleRow={toggleRow}
              />
            ) : (
              <>
                {/* Slim Top Control Strip */}
            <div className="shrink-0 bg-[#F6F1E4]/95 backdrop-blur border-b border-[#E3DCC9] px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  onClose?.();
                }}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#24241E] hover:text-[#4A5A2A] transition cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{viewer === 'doctor' ? 'Back to dashboard' : 'Back to chat'}</span>
              </button>

              <div className="flex items-center gap-2">
                {/* Language toggle */}
                <div
                  className="inline-flex items-center rounded-full border border-[#D8CFBC] bg-[#EFE8D6] p-0.5"
                  aria-label="Report language"
                >
                  {LANG_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setLang(opt.code);
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                        lang === opt.code
                          ? 'bg-[#4A5A2A] text-[#F6F1E4]'
                          : 'text-[#56554A] hover:text-[#24241E]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    dashboard?.summary && speakText(dashboard.summary, 'summary', dashboard.language)
                  }
                  disabled={!dashboard?.summary}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    speakingTag === 'summary'
                      ? 'bg-[#4A5A2A] text-[#F6F1E4]'
                      : 'border border-[#C9BFA9] bg-[#FBF8F0] text-[#24241E] hover:border-[#4A5A2A]'
                  }`}
                >
                  {speakingTag === 'summary' ? (
                    <>
                      <Square className="h-3 w-3 fill-current" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#4A5A2A]" />
                      Listen
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-6 space-y-6">
              {loading && !dashboard && (
                <div className="py-20 flex flex-col items-center justify-center gap-3 text-[#56554A]">
                  <Loader2 className="h-6 w-6 animate-spin text-[#4A5A2A]" />
                  <p className="text-sm">Preparing your report dashboard...</p>
                </div>
              )}

              {error && (
                <div className="rounded-2xl border border-[#DBA495] bg-[#F6E4DC] px-4 py-3 text-sm text-[#842B1A]">
                  {error}
                </div>
              )}

              {dashboard && (
                <>
                  {/* CRITICAL ALERT BANNER (calm, clear, urgent) */}
                  {dashboard.critical_alert && (
                    <div className="rounded-2xl border-2 border-[#B85D3B] bg-[#F5DDD5] p-5 space-y-3">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 text-[#8D2E1D] shrink-0 mt-0.5" />
                        <div className="space-y-1 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-serif text-lg font-semibold text-[#6F2214]">
                              Urgent attention needed
                            </p>
                            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F6F1E4] text-[#842B1A] border border-[#DBA495]">
                              {dashboard.critical_alert.acknowledged_by_doctor
                                ? 'Doctor acknowledged'
                                : 'Doctor dashboard notified'}
                            </span>
                          </div>
                          <p className="text-sm text-[#5A1E13] leading-relaxed">
                            {dashboard.critical_alert.message}
                          </p>
                          {dashboard.critical_alert.reason && (
                            <p className="text-xs font-medium text-[#7A291A]">
                              Flagged value: {dashboard.critical_alert.reason}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        {viewer === 'patient' ? (
                          <>
                            <a
                              href={`tel:${dashboard.critical_alert.clinic_helpline || dashboard.clinic_helpline || '112'}`}
                              className="inline-flex items-center gap-2 rounded-full bg-[#8D2E1D] text-[#F6F1E4] px-4 py-2 text-xs font-semibold hover:bg-[#742416] transition"
                            >
                              <PhoneCall className="h-3.5 w-3.5" />
                              Contact your doctor now
                            </a>
                            <button
                              type="button"
                              onClick={() => onTalkToHuman?.()}
                              className="inline-flex items-center gap-2 rounded-full border border-[#8D2E1D] bg-[#F6F1E4] text-[#8D2E1D] px-4 py-2 text-xs font-semibold hover:bg-[#FBF8F0] transition cursor-pointer"
                            >
                              Talk to a human
                            </button>
                          </>
                        ) : (
                          !dashboard.critical_alert.acknowledged_by_doctor && (
                            <button
                              type="button"
                              onClick={handleAcknowledgeCritical}
                              disabled={acknowledging}
                              className="inline-flex items-center gap-2 rounded-full bg-[#8D2E1D] text-[#F6F1E4] px-4 py-2 text-xs font-semibold hover:bg-[#742416] transition cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              {acknowledging ? 'Acknowledging...' : 'Acknowledge critical alert'}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {/* a. REPORT HEADER */}
                  <header className="space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        {viewer === 'doctor' && dashboard.patient_name && (
                          <p className="text-xs uppercase tracking-[0.14em] font-semibold text-[#4A5A2A]">
                            Patient: {dashboard.patient_name}
                            {dashboard.patient_phone ? ` · ${dashboard.patient_phone}` : ''}
                          </p>
                        )}
                        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24241E] leading-tight">
                          {dashboard.report_name}
                        </h1>
                        <p className="text-xs sm:text-sm text-[#56554A]">
                          {dashboard.date_label} · {dashboard.lab} · Ordered by {dashboard.ordered_by}
                        </p>
                      </div>
                      <StatusChip
                        status={dashboard.overall_status}
                        label={dashboard.status_label}
                        size="md"
                      />
                    </div>
                  </header>

                  {/* b. SUMMARY BAND */}
                  <section className="rounded-3xl bg-[#EFE8D6] border border-[#DDD4BE] p-5 space-y-4">
                    <p className="text-[15px] leading-relaxed text-[#24241E]">
                      {dashboard.summary}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#DFD6C0]">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                        <span className="rounded-full bg-[#E6ECDB] text-[#3F4E22] px-3 py-1">
                          {dashboard.counts?.normal || 0} normal
                        </span>
                        {(dashboard.counts?.slightly_off || 0) > 0 && (
                          <span className="rounded-full bg-[#F3E7CC] text-[#7D5A18] px-3 py-1">
                            {dashboard.counts.slightly_off} slightly off
                          </span>
                        )}
                        {(dashboard.counts?.attention || 0) > 0 && (
                          <span className="rounded-full bg-[#F6E4DC] text-[#9A4426] px-3 py-1">
                            {dashboard.counts.attention} needs attention
                          </span>
                        )}
                        {(dashboard.counts?.critical || 0) > 0 && (
                          <span className="rounded-full bg-[#F5D8CF] text-[#842B1A] px-3 py-1">
                            {dashboard.counts.critical} critical
                          </span>
                        )}
                      </div>

                      {abnormalCount > 0 && (
                        <button
                          type="button"
                          onClick={handleReadAllAbnormal}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                            speakingTag === 'abnormal_all'
                              ? 'bg-[#4A5A2A] text-[#F6F1E4]'
                              : 'bg-[#FBF8F0] border border-[#C9BFA9] text-[#24241E] hover:border-[#4A5A2A]'
                          }`}
                        >
                          {speakingTag === 'abnormal_all' ? (
                            <>
                              <Square className="h-3 w-3 fill-current" />
                              Stop reading
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3.5 w-3.5 text-[#4A5A2A]" />
                              Read all abnormal values
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </section>

                  {/* Doctor advice callout if present */}
                  {dashboard.doctor_advice && (
                    <section className="rounded-2xl border border-[#C5D3AE] bg-[#EDF1E5] p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3F4E22]">
                          <Stethoscope className="h-3.5 w-3.5" />
                          Advice from your doctor
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            speakText(dashboard.doctor_advice, 'doctor_advice', dashboard.language)
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#4A5A2A] hover:underline cursor-pointer"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          Listen
                        </button>
                      </div>
                      <p className="text-sm text-[#24241E] leading-relaxed">
                        {dashboard.doctor_advice}
                      </p>
                    </section>
                  )}

                  {/* c. VALUES SECTION (grouped by panel, abnormal first) */}
                  <section className="space-y-5">
                    <div className="flex items-baseline justify-between">
                      <h2 className="font-serif text-xl font-semibold text-[#24241E]">
                        Your test values
                      </h2>
                      <span className="text-xs text-[#6B695D]">
                        Tap any row to see what it means
                      </span>
                    </div>

                    {(dashboard.panels || []).map((panel) => (
                      <div key={panel.name} className="space-y-2.5">
                        <div className="flex items-center justify-between px-1">
                          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#56554A]">
                            {panel.name}
                          </h3>
                          {panel.abnormal_count > 0 && (
                            <span className="text-[11px] font-medium text-[#9A4426]">
                              {panel.abnormal_count} outside normal range
                            </span>
                          )}
                        </div>

                        <div className="space-y-2">
                          {(panel.values || []).map((val) => {
                            const isOpen = expandedKeys.has(val.key);
                            const isAbnormal = val.status !== 'normal';
                            const showLocalSub =
                              val.local_name && val.local_name.toLowerCase() !== val.name.toLowerCase();
                            return (
                              <div
                                key={val.key}
                                className={`rounded-2xl border transition-colors ${
                                  isAbnormal
                                    ? 'bg-[#FBF8F0] border-[#D9C7AE]'
                                    : 'bg-[#FBF8F0]/75 border-[#E5DEC9]'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => toggleRow(val.key)}
                                  className="w-full text-left px-4 py-3.5 cursor-pointer"
                                  aria-expanded={isOpen}
                                >
                                  <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3">
                                    {/* Name + local name */}
                                    <div className="sm:col-span-4 min-w-0">
                                      <p className="font-medium text-[15px] text-[#24241E] truncate">
                                        {val.name}
                                      </p>
                                      {showLocalSub && (
                                        <p className="text-xs text-[#6B695D] truncate">
                                          {val.local_name}
                                        </p>
                                      )}
                                    </div>

                                    {/* Value + normal range */}
                                    <div className="sm:col-span-3">
                                      <p className="text-base font-semibold text-[#24241E] tabular-nums">
                                        {val.value}{' '}
                                        <span className="text-xs font-normal text-[#6B695D]">
                                          {val.unit}
                                        </span>
                                      </p>
                                      <p className="text-[11px] text-[#6B695D]">
                                        Normal: {val.ref_range_text || 'See lab'}
                                      </p>
                                    </div>

                                    {/* Horizontal range bar */}
                                    <div className="sm:col-span-3 w-full">
                                      <RangeBar bar={val.bar} status={val.status} />
                                    </div>

                                    {/* Status chip + chevron */}
                                    <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                                      <StatusChip status={val.status} label={val.status_label} />
                                      {isOpen ? (
                                        <ChevronUp className="h-4 w-4 text-[#6B695D] shrink-0" />
                                      ) : (
                                        <ChevronDown className="h-4 w-4 text-[#6B695D] shrink-0" />
                                      )}
                                    </div>
                                  </div>
                                </button>

                                {/* Expanded "What this means" drawer */}
                                <AnimatePresence initial={false}>
                                  {isOpen && (
                                    <motion.div
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: 'auto', opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      transition={{ duration: 0.18 }}
                                      className="overflow-hidden"
                                    >
                                      <div className="px-4 pb-4 pt-2 border-t border-[#EAE2CF] bg-[#F5EFE0]/65 rounded-b-2xl space-y-2">
                                        <div className="flex items-start justify-between gap-3">
                                          <div className="space-y-1">
                                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4A5A2A]">
                                              What this means
                                            </p>
                                            <p className="text-sm text-[#24241E] leading-relaxed">
                                              {val.explanation}
                                            </p>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              speakText(
                                                val.spoken_line,
                                                `val_${val.key}`,
                                                dashboard.language
                                              );
                                            }}
                                            aria-label={`Listen to ${val.name} explanation`}
                                            className={`shrink-0 h-9 w-9 rounded-full flex items-center justify-center border transition cursor-pointer ${
                                              speakingTag === `val_${val.key}`
                                                ? 'bg-[#4A5A2A] text-[#F6F1E4] border-[#4A5A2A]'
                                                : 'bg-[#FBF8F0] text-[#4A5A2A] border-[#D2C9B4] hover:border-[#4A5A2A]'
                                            }`}
                                          >
                                            {speakingTag === `val_${val.key}` ? (
                                              <Square className="h-3.5 w-3.5 fill-current" />
                                            ) : (
                                              <Volume2 className="h-4 w-4" />
                                            )}
                                          </button>
                                        </div>
                                        {val.trend?.change_text && (
                                          <p className="text-xs text-[#56554A] pt-0.5">
                                            Compared to earlier: {val.trend.change_text}
                                          </p>
                                        )}
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </section>

                  {/* d. TRENDS SECTION */}
                  {(dashboard.trends || []).length > 0 && (
                    <section className="space-y-3">
                      <div className="flex items-baseline justify-between">
                        <h2 className="font-serif text-xl font-semibold text-[#24241E]">
                          How your numbers changed over time
                        </h2>
                        <span className="text-xs text-[#6B695D]">
                          Shaded band = normal range
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {dashboard.trends.slice(0, 6).map((tr) => {
                          const badge =
                            DIRECTION_BADGES[tr.direction] || DIRECTION_BADGES.stable;
                          return (
                            <div
                              key={tr.key}
                              className="rounded-2xl bg-[#FBF8F0] border border-[#E2DAC7] p-4 space-y-2.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="font-medium text-sm text-[#24241E]">
                                    {tr.name}
                                  </p>
                                  <p className="text-xs text-[#56554A] mt-0.5 leading-snug">
                                    {tr.change_text}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${badge.cls}`}
                                >
                                  {badge.label}
                                </span>
                              </div>
                              <TrendSparkline
                                points={tr.points}
                                refLow={tr.ref_low}
                                refHigh={tr.ref_high}
                                status={tr.status}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* e. QUESTIONS TO ASK YOUR DOCTOR */}
                  {(dashboard.questions || []).length > 0 && (
                    <section className="space-y-3">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-[#24241E]">
                          {viewer === 'doctor'
                            ? 'Patient questions for this visit'
                            : 'Questions to ask your doctor'}
                        </h2>
                        <p className="text-xs text-[#6B695D] mt-0.5">
                          {viewer === 'doctor'
                            ? 'Highlighted questions were explicitly added by the patient to their pre-visit brief.'
                            : 'Toggle any question to add it directly to your doctor’s pre-visit brief.'}
                        </p>
                      </div>

                      <div className="space-y-2">
                        {dashboard.questions.map((q) => (
                          <div
                            key={q.id}
                            className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              q.added
                                ? 'bg-[#EDF1E5] border-[#BFCF9F]'
                                : 'bg-[#FBF8F0] border-[#E4DCC9]'
                            }`}
                          >
                            <div className="flex items-start gap-2.5 flex-1">
                              <button
                                type="button"
                                onClick={() => speakText(q.text, `q_${q.id}`, dashboard.language)}
                                aria-label="Listen to question"
                                className={`mt-0.5 shrink-0 h-8 w-8 rounded-full flex items-center justify-center border transition cursor-pointer ${
                                  speakingTag === `q_${q.id}`
                                    ? 'bg-[#4A5A2A] text-[#F6F1E4] border-[#4A5A2A]'
                                    : 'bg-[#F6F1E4] text-[#4A5A2A] border-[#D2C9B4] hover:border-[#4A5A2A]'
                                }`}
                              >
                                {speakingTag === `q_${q.id}` ? (
                                  <Square className="h-3 w-3 fill-current" />
                                ) : (
                                  <Volume2 className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <p className="text-sm text-[#24241E] leading-relaxed">{q.text}</p>
                            </div>

                            {viewer === 'patient' ? (
                              <button
                                type="button"
                                onClick={() => handleToggleBriefQuestion(q)}
                                disabled={togglingQ === q.id}
                                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                                  q.added
                                    ? 'bg-[#4A5A2A] text-[#F6F1E4]'
                                    : 'border border-[#C9BFA9] bg-[#F6F1E4] text-[#24241E] hover:border-[#4A5A2A]'
                                }`}
                              >
                                {q.added ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    In visit brief
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3.5 w-3.5" />
                                    Add to my visit brief
                                  </>
                                )}
                              </button>
                            ) : (
                              q.added && (
                                <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#4A5A2A] text-[#F6F1E4] px-3 py-1 text-[11px] font-medium">
                                  <Check className="h-3 w-3" />
                                  Added by patient
                                </span>
                              )
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* f. WHAT HAPPENS NEXT */}
                  {(dashboard.next_steps || []).length > 0 && (
                    <section className="rounded-3xl bg-[#EFE8D6] border border-[#DDD4BE] p-5 space-y-3">
                      <h2 className="font-serif text-xl font-semibold text-[#24241E]">
                        What happens next
                      </h2>
                      <ol className="space-y-3">
                        {dashboard.next_steps.map((step, i) => (
                          <li key={step.id} className="flex items-start gap-3">
                            <span className="h-6 w-6 rounded-full bg-[#4A5A2A] text-[#F6F1E4] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                              {i + 1}
                            </span>
                            <div className="flex-1 space-y-2">
                              <p className="text-sm text-[#24241E] leading-relaxed">{step.text}</p>
                              {viewer === 'patient' && step.action === 'book_followup' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    stopSpeaking();
                                    onBookFollowUp?.({
                                      specialty: step.specialty || dashboard.followup_specialty || 'General Medicine',
                                      reason: `Review ${dashboard.report_name}`,
                                    });
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A5A2A] text-[#F6F1E4] px-4 py-2 text-xs font-medium hover:bg-[#3B4821] transition cursor-pointer"
                                >
                                  <CalendarPlus className="h-3.5 w-3.5" />
                                  See 4 appointment options in chat
                                </button>
                              )}
                              {viewer === 'patient' && step.action === 'call_doctor' && (
                                <a
                                  href={`tel:${dashboard.clinic_helpline || '112'}`}
                                  className="inline-flex items-center gap-1.5 rounded-full bg-[#8D2E1D] text-[#F6F1E4] px-4 py-2 text-xs font-medium hover:bg-[#742416] transition"
                                >
                                  <PhoneCall className="h-3.5 w-3.5" />
                                  Call clinic now
                                </a>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </section>
                  )}

                  {/* h. FOOTER: Disclaimer + Download PDF */}
                  <footer className="pt-2 pb-4 border-t border-[#E3DCC9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-[#6B695D] leading-relaxed max-w-md">
                      {dashboard.disclaimer ||
                        "I'm not a doctor. This explains your report; it does not diagnose."}
                    </p>
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      disabled={downloadingPdf}
                      className="shrink-0 inline-flex items-center justify-center gap-2 rounded-full border border-[#C9BFA9] bg-[#FBF8F0] px-4 py-2 text-xs font-medium text-[#24241E] hover:border-[#4A5A2A] hover:text-[#4A5A2A] transition cursor-pointer"
                    >
                      {downloadingPdf ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      Download PDF
                    </button>
                  </footer>
                </>
              )}
            </div>

            {/* g. FIXED BOTTOM BAR: Patient "Ask about this report" OR Doctor "Add advice" */}
            {dashboard && viewer === 'patient' && (
              <div className="shrink-0 border-t border-[#DFD7C4] bg-[#FBF8F0] px-4 sm:px-6 py-3 space-y-2.5">
                {lastQa && (
                  <div className="rounded-2xl bg-[#EFE8D6] border border-[#DDD4BE] px-3.5 py-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4A5A2A]">
                        <MessageSquare className="h-3 w-3" />
                        From this report only · also saved in chat
                      </span>
                      <button
                        type="button"
                        onClick={() => speakText(lastQa.answer, 'qa_answer', lastQa.language)}
                        className="text-xs text-[#4A5A2A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="h-3 w-3" />
                        Replay
                      </button>
                    </div>
                    <p className="text-xs text-[#56554A]">You asked: “{lastQa.question}”</p>
                    <p className="text-sm text-[#24241E] leading-relaxed">{lastQa.answer}</p>
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <textarea
                    ref={askInputRef}
                    rows={1}
                    value={askText}
                    onChange={(e) => setAskText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleAskSubmit();
                      }
                    }}
                    placeholder="Ask anything about this report (or use your Wispr shortcut)..."
                    className="flex-1 resize-none rounded-2xl border border-[#D4CCB8] bg-[#F6F1E4] px-3.5 py-2.5 text-sm text-[#24241E] placeholder:text-[#7E7B6F] focus:outline-none focus:border-[#4A5A2A] max-h-24"
                  />
                  <button
                    type="button"
                    onClick={handleToggleAskMic}
                    aria-label={micListening ? 'Stop recording question' : 'Ask by voice'}
                    className={`h-10 w-10 rounded-full flex items-center justify-center transition cursor-pointer shrink-0 ${
                      micListening
                        ? 'bg-[#B85D3B] text-[#F6F1E4] animate-pulse'
                        : 'border border-[#C9BFA9] bg-[#F6F1E4] text-[#4A5A2A] hover:border-[#4A5A2A]'
                    }`}
                  >
                    <Mic className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAskSubmit()}
                    disabled={!askText.trim() || asking}
                    className="h-10 px-4 rounded-full bg-[#4A5A2A] text-[#F6F1E4] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#3B4821] disabled:opacity-45 transition cursor-pointer shrink-0"
                  >
                    {asking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    Ask
                  </button>
                </div>
              </div>
            )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
