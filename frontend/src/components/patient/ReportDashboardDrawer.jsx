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
} from 'lucide-react';
import { Button, Card, Chip, Drawer, RangeBar, Sparkline } from '../ui';
import {
  getReportDashboard,
  toggleReportBriefQuestion,
  askAboutReport,
} from '../../services/patientService';
import { ttsService } from '../../services/tts';
import { createVoiceSession } from '../../services/voice';

const DIRECTION_TONE = {
  improving: { label: 'Improving', tone: 'normal' },
  worsening: { label: 'Watch closely', tone: 'attention' },
  stable: { label: 'Steady', tone: 'neutral' },
};

function downloadReportSummaryFile(dashboard) {
  if (!dashboard) return;
  const rows = (dashboard.panels || [])
    .flatMap((p) => p.values || [])
    .map(
      (v) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #ddd">${v.name}</td><td style="padding:8px;border-bottom:1px solid #ddd"><strong>${v.value} ${v.unit}</strong></td><td style="padding:8px;border-bottom:1px solid #ddd">${v.refRangeText}</td><td style="padding:8px;border-bottom:1px solid #ddd">${v.statusLabel}</td></tr>`
    )
    .join('');

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${dashboard.reportName}</title></head><body style="font-family:Georgia,serif;color:#24241E;background:#F6F1E4;padding:32px;max-width:760px;margin:auto"><h1>${dashboard.reportName}</h1><p>${dashboard.dateLabel} · ${dashboard.lab} · Ordered by ${dashboard.orderedBy}</p><p style="background:#EFE8D6;padding:14px;border-radius:12px">${dashboard.summary}</p><table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:14px"><thead><tr><th align="left">Test</th><th align="left">Value</th><th align="left">Normal range</th><th align="left">Status</th></tr></thead><tbody>${rows}</tbody></table><p style="margin-top:24px;font-size:12px;color:#56554A">${dashboard.disclaimer}</p></body></html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `carebridge-${dashboard.reportName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export default function ReportDashboardDrawer({
  open,
  reportId,
  lang = 'en',
  onClose,
  onTalkToHuman,
  onBookFollowUp,
  onQuestionAskedInChat,
}) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());
  const [speakingTag, setSpeakingTag] = useState(null);
  const [askText, setAskText] = useState('');
  const [asking, setAsking] = useState(false);
  const [lastAnswer, setLastAnswer] = useState(null);
  const [micActive, setMicActive] = useState(false);

  const voiceRef = useRef(null);

  useEffect(() => {
    const unsub = ttsService.subscribe((st) => {
      setSpeakingTag(st.active ? st.tag : null);
    });
    return unsub;
  }, []);

  const loadReport = useCallback(async () => {
    if (!reportId) return;
    setLoading(true);
    try {
      const data = await getReportDashboard(reportId, lang);
      setDashboard(data);
      const firstAbnormal = (data?.panels || [])
        .flatMap((p) => p.values || [])
        .find((v) => v.status !== 'normal');
      setExpandedKeys(firstAbnormal ? new Set([firstAbnormal.key]) : new Set());
    } finally {
      setLoading(false);
    }
  }, [reportId, lang]);

  useEffect(() => {
    if (open && reportId) {
      setLastAnswer(null);
      loadReport();
    } else {
      ttsService.stop();
      voiceRef.current?.cancel();
      setMicActive(false);
    }
  }, [open, reportId, loadReport]);

  const speak = (text, tag) => {
    if (!text) return;
    if (speakingTag === tag) {
      ttsService.stop();
      return;
    }
    ttsService.speak(text, dashboard?.language || lang, { tag });
  };

  const toggleRow = (key) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleToggleQuestion = async (qId) => {
    if (!dashboard) return;
    await toggleReportBriefQuestion(dashboard.reportId, qId);
    const updated = await getReportDashboard(dashboard.reportId, lang);
    setDashboard(updated);
  };

  const handleAsk = async (explicit) => {
    const q = (explicit ?? askText).trim();
    if (!q || !dashboard || asking) return;
    ttsService.stop();
    setAsking(true);
    try {
      const res = await askAboutReport(dashboard.reportId, q);
      setAskText('');
      if (res) {
        setLastAnswer({ question: q, answer: res.answer, lang: res.lang });
        onQuestionAskedInChat?.(res);
      }
    } finally {
      setAsking(false);
    }
  };

  const toggleAskMic = () => {
    if (micActive) {
      voiceRef.current?.stop();
      setMicActive(false);
      return;
    }
    ttsService.stop();
    setMicActive(true);
    const session = createVoiceSession({
      lang: dashboard?.language || lang,
      onPartial: (t) => setAskText(t),
      onFinal: (t) => {
        setAskText(t);
        handleAsk(t);
      },
      onEnd: () => setMicActive(false),
    });
    voiceRef.current = session;
    session.start();
  };

  return (
    <Drawer
      open={open}
      onClose={() => {
        ttsService.stop();
        onClose?.();
      }}
      ariaLabel="Lab Report Dashboard"
      maxWidth="max-w-[840px]"
    >
      {/* Top Bar */}
      <div className="shrink-0 flex h-14 items-center justify-between gap-3 border-b border-[#E0D6C0] bg-[#F6F1E4] px-4 sm:px-6">
        <button
          type="button"
          onClick={() => {
            ttsService.stop();
            onClose?.();
          }}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#24241E] hover:text-[#4A5A2A] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to chat</span>
        </button>

        {dashboard && (
          <Button
            variant={speakingTag === 'report_summary' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => speak(dashboard.summary, 'report_summary')}
            className="bg-[#FBF8F0]"
          >
            {speakingTag === 'report_summary' ? (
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
          </Button>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-7 space-y-6">
        {loading && !dashboard && (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-[#56554A]">
            <Loader2 className="h-6 w-6 animate-spin text-[#4A5A2A]" />
            <p className="text-sm">Opening your report…</p>
          </div>
        )}

        {dashboard && (
          <>
            {/* Calm Critical Alert if needed */}
            {dashboard.isCritical && (
              <Card tone="terracotta" className="p-5 space-y-3 border-2 border-[#B85D3B]">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-[#9E3B28] mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-editorial text-xl font-medium text-[#7A291A]">
                      Please contact your doctor today
                    </p>
                    <p className="text-sm leading-relaxed text-[#5A1E13]">
                      {dashboard.criticalReason ||
                        'A value in this report needs urgent medical review. Your doctor has been notified.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <a
                    href="tel:+918041208800"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#9E3B28] px-4 text-xs font-semibold text-[#F6F1E4]"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    Contact your doctor now
                  </a>
                  <Button variant="dangerOutline" size="sm" onClick={onTalkToHuman}>
                    Talk to a human
                  </Button>
                </div>
              </Card>
            )}

            {/* Header */}
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h1 className="font-editorial text-2xl sm:text-3xl font-medium text-[#24241E] leading-tight">
                  {dashboard.reportName}
                </h1>
                <p className="text-xs sm:text-sm text-[#56554A]">
                  {dashboard.dateLabel} · {dashboard.lab} · Ordered by {dashboard.orderedBy}
                </p>
              </div>
              <Chip tone={dashboard.overallStatus} label={dashboard.statusLabel} size="md" />
            </header>

            {/* Summary Band + Counts */}
            <Card tone="sand" className="p-5 space-y-4">
              <p className="text-[15px] leading-relaxed text-[#24241E]">{dashboard.summary}</p>
              <div className="flex flex-wrap items-center gap-2 border-t border-[#DFD6C0] pt-3">
                <Chip tone="normal" label={`${dashboard.counts?.normal || 0} normal`} />
                {(dashboard.counts?.slightly_off || 0) > 0 && (
                  <Chip
                    tone="slightly_off"
                    label={`${dashboard.counts.slightly_off} slightly off`}
                  />
                )}
                {(dashboard.counts?.attention || 0) > 0 && (
                  <Chip
                    tone="attention"
                    label={`${dashboard.counts.attention} needs attention`}
                  />
                )}
                {(dashboard.counts?.critical || 0) > 0 && (
                  <Chip tone="critical" label={`${dashboard.counts.critical} critical`} />
                )}
              </div>
            </Card>

            {/* Doctor advice callout if saved */}
            {dashboard.doctorAdvice && (
              <Card tone="sage" className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#3F4E22]">
                    <Stethoscope className="h-3.5 w-3.5" />
                    Advice from {dashboard.orderedBy}
                  </span>
                  <button
                    type="button"
                    onClick={() => speak(dashboard.doctorAdvice, 'doctor_adv')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A5A2A] hover:underline cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Listen
                  </button>
                </div>
                <p className="text-sm leading-relaxed text-[#24241E]">{dashboard.doctorAdvice}</p>
              </Card>
            )}

            {/* Values grouped by panel (abnormal first) */}
            <section className="space-y-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-editorial text-2xl font-medium text-[#24241E]">
                  Your test values
                </h2>
                <span className="text-xs text-[#6B695D]">Tap any row for “What this means”</span>
              </div>

              {(dashboard.panels || []).map((panel) => (
                <div key={panel.name} className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#56554A]">
                      {panel.name}
                    </h3>
                    {panel.abnormalCount > 0 && (
                      <span className="text-xs font-semibold text-[#9A4426]">
                        {panel.abnormalCount} outside normal range
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {(panel.values || []).map((val) => {
                      const isOpen = expandedKeys.has(val.key);
                      const showLocal =
                        val.localName && val.localName.toLowerCase() !== val.name.toLowerCase();
                      return (
                        <div
                          key={val.key}
                          className={`rounded-2xl border transition ${
                            val.status !== 'normal'
                              ? 'border-[#D9C7AE] bg-[#FBF8F0]'
                              : 'border-[#E5DEC9] bg-[#FBF8F0]/80'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleRow(val.key)}
                            aria-expanded={isOpen}
                            className="w-full px-4 py-3.5 text-left cursor-pointer"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3">
                              <div className="sm:col-span-4 min-w-0">
                                <p className="font-semibold text-[15px] text-[#24241E] truncate">
                                  {val.name}
                                </p>
                                {showLocal && (
                                  <p className="text-xs text-[#6B695D] truncate">{val.localName}</p>
                                )}
                              </div>

                              <div className="sm:col-span-3">
                                <p className="text-base font-bold text-[#24241E] tabular-nums">
                                  {val.value}{' '}
                                  <span className="text-xs font-normal text-[#6B695D]">
                                    {val.unit}
                                  </span>
                                </p>
                                <p className="text-[11px] text-[#6B695D]">
                                  Normal: {val.refRangeText}
                                </p>
                              </div>

                              <div className="sm:col-span-3 w-full">
                                <RangeBar bar={val.bar} status={val.status} />
                              </div>

                              <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-1.5">
                                <Chip tone={val.status} label={val.statusLabel} />
                                {isOpen ? (
                                  <ChevronUp className="h-4 w-4 text-[#6B695D] shrink-0" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 text-[#6B695D] shrink-0" />
                                )}
                              </div>
                            </div>
                          </button>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.16 }}
                                className="overflow-hidden"
                              >
                                <div className="flex items-start justify-between gap-3 rounded-b-2xl border-t border-[#EAE2CF] bg-[#EFE8D6]/65 px-4 py-3.5">
                                  <div className="space-y-1">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#4A5A2A]">
                                      What this means
                                    </p>
                                    <p className="text-sm leading-relaxed text-[#24241E]">
                                      {val.explanationText}
                                    </p>
                                    {val.trend?.changeText && (
                                      <p className="text-xs font-medium text-[#56554A] pt-1">
                                        Over time: {val.trend.changeText}
                                      </p>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      speak(val.explanationText, `val_${val.key}`);
                                    }}
                                    aria-label={`Listen to ${val.name} explanation`}
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
                                      speakingTag === `val_${val.key}`
                                        ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4]'
                                        : 'border-[#D2C9B4] bg-[#FBF8F0] text-[#4A5A2A] hover:border-[#4A5A2A]'
                                    }`}
                                  >
                                    {speakingTag === `val_${val.key}` ? (
                                      <Square className="h-3.5 w-3.5 fill-current" />
                                    ) : (
                                      <Volume2 className="h-4 w-4" />
                                    )}
                                  </button>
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

            {/* Trends Sparklines */}
            {(dashboard.trends || []).length > 0 && (
              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-editorial text-2xl font-medium text-[#24241E]">
                    How your numbers changed over time
                  </h2>
                  <span className="text-xs text-[#6B695D]">Shaded band = normal range</span>
                </div>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {dashboard.trends.slice(0, 6).map((tr) => {
                    const dir = DIRECTION_TONE[tr.direction] || DIRECTION_TONE.stable;
                    return (
                      <Card key={tr.key} tone="cream" className="p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm text-[#24241E]">{tr.name}</p>
                            <p className="mt-0.5 text-xs text-[#56554A] leading-snug">
                              {tr.changeText}
                            </p>
                          </div>
                          <Chip tone={dir.tone} label={dir.label} showDot={false} />
                        </div>
                        <Sparkline
                          points={tr.points}
                          refLow={tr.refLow}
                          refHigh={tr.refHigh}
                          status={tr.status}
                        />
                      </Card>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Questions to ask your doctor */}
            {(dashboard.questions || []).length > 0 && (
              <section className="space-y-3">
                <div>
                  <h2 className="font-editorial text-2xl font-medium text-[#24241E]">
                    Questions to ask your doctor
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6B695D]">
                    Toggle any question to add it directly to Dr. Ananya’s one-page pre-visit brief.
                  </p>
                </div>
                <div className="space-y-2">
                  {dashboard.questions.map((q) => (
                    <div
                      key={q.id}
                      className={`flex flex-col justify-between gap-3 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center ${
                        q.added
                          ? 'border-[#BFCF9F] bg-[#E8EFE0]'
                          : 'border-[#E4DCC9] bg-[#FBF8F0]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 flex-1">
                        <button
                          type="button"
                          onClick={() => speak(q.text, `q_${q.id}`)}
                          aria-label="Listen to question"
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
                            speakingTag === `q_${q.id}`
                              ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4]'
                              : 'border-[#D2C9B4] bg-[#F6F1E4] text-[#4A5A2A]'
                          }`}
                        >
                          {speakingTag === `q_${q.id}` ? (
                            <Square className="h-3 w-3 fill-current" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <p className="text-sm leading-relaxed text-[#24241E]">{q.text}</p>
                      </div>
                      <Button
                        variant={q.added ? 'primary' : 'outline'}
                        size="sm"
                        onClick={() => handleToggleQuestion(q.id)}
                        className={`shrink-0 ${!q.added ? 'bg-[#F6F1E4]' : ''}`}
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
                      </Button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* What happens next */}
            {(dashboard.nextSteps || []).length > 0 && (
              <Card tone="sand" className="p-5 space-y-3">
                <h2 className="font-editorial text-2xl font-medium text-[#24241E]">
                  What happens next
                </h2>
                <ol className="space-y-3">
                  {dashboard.nextSteps.map((step, idx) => (
                    <li key={step.id} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4A5A2A] text-xs font-bold text-[#F6F1E4]">
                        {idx + 1}
                      </span>
                      <div className="space-y-2">
                        <p className="text-sm leading-relaxed text-[#24241E]">{step.text}</p>
                        {step.action === 'book_followup' && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              ttsService.stop();
                              onBookFollowUp?.({
                                specialty: step.specialty || 'General Medicine',
                                reason: `Review ${dashboard.reportName}`,
                              });
                            }}
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                            See 4 appointment options in chat
                          </Button>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            )}

            {/* Footer disclaimer + Download PDF */}
            <footer className="flex flex-col justify-between gap-3 border-t border-[#E0D6C0] pt-4 pb-2 sm:flex-row sm:items-center">
              <p className="max-w-md text-xs leading-relaxed text-[#6B695D]">
                {dashboard.disclaimer}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadReportSummaryFile(dashboard)}
                className="bg-[#FBF8F0] shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </Button>
            </footer>
          </>
        )}
      </div>

      {/* Bottom "Ask about this report" bar */}
      {dashboard && (
        <div className="shrink-0 border-t border-[#DDD4BE] bg-[#FBF8F0] px-4 py-3 sm:px-6 space-y-2.5">
          {lastAnswer && (
            <div className="rounded-2xl border border-[#DDD4BE] bg-[#EFE8D6] px-3.5 py-2.5 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-[#4A5A2A]">
                  Answered from this report · also saved in your main chat
                </p>
                <button
                  type="button"
                  onClick={() =>
                    speakingTag === 'report_qa'
                      ? ttsService.stop()
                      : ttsService.speak(lastAnswer.answer, lastAnswer.lang || lang, {
                          tag: 'report_qa',
                        })
                  }
                  className="inline-flex items-center gap-1 font-semibold text-[#4A5A2A] hover:underline cursor-pointer"
                >
                  {speakingTag === 'report_qa' ? (
                    <>
                      <Square className="h-2.5 w-2.5 fill-current" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      Listen
                    </>
                  )}
                </button>
              </div>
              <p className="text-sm text-[#24241E] leading-relaxed">{lastAnswer.answer}</p>
            </div>
          )}
          <div className="flex items-end gap-2">
            <input
              type="text"
              value={askText}
              onChange={(e) => {
                ttsService.stop();
                setAskText(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAsk();
                }
              }}
              placeholder="Ask about this report (type, use Wispr, or tap mic)…"
              className="min-h-[44px] flex-1 rounded-full border border-[#C9BFA9] bg-[#F6F1E4] px-4 text-sm text-[#24241E] placeholder:text-[#7A776B] focus:border-[#4A5A2A] focus:outline-none"
            />
            <button
              type="button"
              onClick={toggleAskMic}
              aria-label={micActive ? 'Stop mic' : 'Ask by voice'}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
                micActive
                  ? 'border-[#9E3B28] bg-[#9E3B28] text-[#F6F1E4] animate-pulse'
                  : 'border-[#C9BFA9] bg-[#EFE8D6] text-[#4A5A2A] hover:border-[#4A5A2A]'
              }`}
            >
              <Mic className="h-4.5 w-4.5" />
            </button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleAsk()}
              disabled={!askText.trim() || asking}
              className="min-h-[44px] px-4 shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              Ask
            </Button>
          </div>
        </div>
      )}
    </Drawer>
  );
}
