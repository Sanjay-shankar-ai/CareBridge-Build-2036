import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, FileText, Upload, ChevronRight, Loader2, TrendingUp } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { StatusChip, TrendSparkline } from './RangeBarAndSparkline';

export default function ReportsListPanel({
  open,
  onClose,
  onSelectReport,
  onUploadReport,
  initialReports = null,
  initialTrends = null,
}) {
  const [reports, setReports] = useState(initialReports || []);
  const [trends, setTrends] = useState(initialTrends || []);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    apiFetch('/reports')
      .then((data) => {
        if (!active) return;
        setReports(data.reports || []);
        setTrends(data.key_trends || []);
      })
      .catch(() => {
        if (!active) return;
        if (initialReports) setReports(initialReports);
        if (initialTrends) setTrends(initialTrends);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, initialReports, initialTrends]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && open) onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-40 bg-[#24241E]/30 backdrop-blur-[2px] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="My lab reports"
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="w-full max-w-[780px] h-full bg-[#F6F1E4] text-[#24241E] shadow-2xl border-l border-[#DFD7C4] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="shrink-0 bg-[#F6F1E4]/95 border-b border-[#E3DCC9] px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#24241E] hover:text-[#4A5A2A] transition cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to chat
              </button>

              {onUploadReport && (
                <button
                  type="button"
                  onClick={() => {
                    onClose?.();
                    onUploadReport();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A5A2A] text-[#F6F1E4] px-3.5 py-1.5 text-xs font-medium hover:bg-[#3B4821] transition cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload a report
                </button>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-6 space-y-6">
              <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#24241E]">
                  My lab reports
                </h1>
                <p className="text-sm text-[#56554A] mt-1">
                  Open any report for plain-language explanations, voice readouts, and doctor questions.
                </p>
              </div>

              {loading && reports.length === 0 && (
                <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#56554A]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#4A5A2A]" />
                  Loading your reports...
                </div>
              )}

              {/* Key values mini trend charts */}
              {trends.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#56554A] inline-flex items-center gap-1.5">
                      <TrendingUp className="h-3.5 w-3.5 text-[#4A5A2A]" />
                      Key values over time
                    </h2>
                    <span className="text-[11px] text-[#6B695D]">Shaded = normal range</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {trends.map((t) => (
                      <div
                        key={t.key}
                        className="rounded-2xl bg-[#FBF8F0] border border-[#E2DAC7] p-3.5 space-y-2"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-medium text-[#24241E]">{t.name}</p>
                          <p className="text-xs font-semibold text-[#4A5A2A] tabular-nums">
                            {t.latest_value} {t.unit}
                          </p>
                        </div>
                        <TrendSparkline
                          points={t.points}
                          refLow={t.ref_low}
                          refHigh={t.ref_high}
                          status={t.latest_status}
                          height={66}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* All reports list (newest first) */}
              <section className="space-y-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#56554A]">
                  All reports ({reports.length})
                </h2>

                {reports.length === 0 && !loading ? (
                  <div className="rounded-3xl border border-dashed border-[#D2C9B4] bg-[#FBF8F0] p-8 text-center space-y-3">
                    <FileText className="h-8 w-8 text-[#4A5A2A] mx-auto" />
                    <p className="font-serif text-lg text-[#24241E]">No lab reports yet</p>
                    <p className="text-sm text-[#56554A]">
                      Upload a photo or PDF of your lab report to see values explained clearly.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {reports.map((r) => {
                      const c = r.counts || {};
                      const summaryParts = [];
                      if (c.normal) summaryParts.push(`${c.normal} normal`);
                      if (c.slightly_off) summaryParts.push(`${c.slightly_off} slightly off`);
                      if (c.attention) summaryParts.push(`${c.attention} needs attention`);
                      if (c.critical) summaryParts.push(`${c.critical} critical`);

                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => onSelectReport?.(r.id)}
                          className="w-full text-left rounded-2xl bg-[#FBF8F0] border border-[#E2DAC7] hover:border-[#4A5A2A] px-4 py-4 transition flex items-center justify-between gap-4 cursor-pointer group"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-serif text-lg font-semibold text-[#24241E] group-hover:text-[#4A5A2A] transition truncate">
                                {r.report_name}
                              </p>
                              <StatusChip status={r.overall_status} label={r.status_label} />
                            </div>
                            <p className="text-xs text-[#56554A]">
                              {r.date_label} · {r.lab}
                              {r.ordered_by ? ` · ${r.ordered_by}` : ''}
                            </p>
                            {summaryParts.length > 0 && (
                              <p className="text-xs text-[#6B695D]">{summaryParts.join(' · ')}</p>
                            )}
                          </div>
                          <ChevronRight className="h-5 w-5 text-[#7E7B6F] group-hover:text-[#4A5A2A] shrink-0 transition" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
