import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  PhoneCall,
  Check,
  Send,
  Plus,
  ArrowUp,
  ArrowDown,
  Stethoscope,
  Sparkles,
} from 'lucide-react';
import { Button, Card, Chip, RangeBar, Sparkline } from '../ui';

const QUICK_ADVICE_CHIPS = [
  'Urgent in-clinic review today and STAT 12-lead ECG.',
  'Temporarily hold Telmisartan; follow a low-potassium diet and repeat electrolytes in 48 hours.',
  'Start iron-rich meals and ferrous ascorbate once daily after lunch for 30 days.',
  'Walk 20 minutes after meals and repeat CBC + fasting glucose in 6 weeks.',
];

export default function DoctorReportsView({
  reports = [],
  selectedReportId,
  onSelectReport,
  onAcknowledgeCritical,
  onAddReportAdvice,
}) {
  const sortedReports = [...reports].sort((a, b) => Number(b.isCritical) - Number(a.isCritical));
  const selected =
    sortedReports.find((r) => r.reportId === selectedReportId) || sortedReports[0] || null;

  const [advice, setAdvice] = useState(selected?.doctorAdvice || '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setAdvice(selected?.doctorAdvice || '');
    setSavedNotice(false);
  }, [selected?.reportId, selected?.doctorAdvice]);

  const appendChip = (text) => {
    setAdvice((prev) => {
      const t = prev.trim();
      if (!t) return text;
      if (t.includes(text)) return t;
      return `${t} ${text}`;
    });
  };

  const handleSaveAdvice = async (e) => {
    e.preventDefault();
    if (!selected || !advice.trim()) return;
    setSaving(true);
    try {
      await onAddReportAdvice?.({ reportId: selected.reportId, advice: advice.trim() });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4A5A2A]">
          Clinical laboratory reports
        </p>
        <h1 className="font-editorial mt-1 text-3xl font-medium text-[#24241E]">
          Abnormal values first, trends &amp; visit advice
        </h1>
      </div>

      {/* Report Selector Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {sortedReports.map((rep) => {
          const active = selected?.reportId === rep.reportId;
          return (
            <button
              key={rep.reportId}
              type="button"
              onClick={() => onSelectReport?.(rep.reportId)}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                active
                  ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4]'
                  : rep.isCritical
                  ? 'border-[#C97860] bg-[#F6E4DC]/80 text-[#24241E] hover:border-[#9E3B28]'
                  : 'border-[#D8CEB8] bg-[#FBF8F0] text-[#24241E] hover:border-[#4A5A2A]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`text-[11px] font-bold uppercase ${active ? 'text-[#DCE4CC]' : 'text-[#4A5A2A]'}`}>
                  {rep.patientName}
                </span>
                {rep.isCritical && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-[#F6F1E4] text-[#9E3B28]' : 'bg-[#9E3B28] text-[#F6F1E4]'
                    }`}
                  >
                    Critical
                  </span>
                )}
              </div>
              <p className="font-editorial mt-1 text-base font-medium leading-snug line-clamp-1">
                {rep.reportName}
              </p>
              <p className={`mt-1 text-[11px] ${active ? 'text-[#E8EFE0]' : 'text-[#56554A]'}`}>
                {rep.dateLabel} · {rep.lab}
              </p>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="space-y-6">
          {/* CRITICAL VALUE FLAG AT TOP WITH CALL PATIENT ACTION */}
          {selected.isCritical && (
            <Card
              tone="terracotta"
              className="border-2 border-[#B85D3B] border-l-4 border-l-[#9E3B28] p-5 space-y-3.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#9E3B28] text-[#F6F1E4]">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-editorial text-xl font-semibold text-[#7A291A]">
                      Critical value flagged — {selected.patientName}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#842B1A]">
                      {selected.criticalReason}
                    </p>
                    {selected.medications && (
                      <p className="mt-1 text-xs text-[#5A1E13]">
                        Active medications: <strong>{selected.medications}</strong> · History:{' '}
                        {selected.medicalHistory}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${selected.patientPhone}`}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#9E3B28] px-4 text-xs font-semibold text-[#F6F1E4] hover:bg-[#822E1E]"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    Call patient ({selected.patientPhone})
                  </a>
                  {selected.criticalAcknowledged ? (
                    <Chip tone="normal" label="Acknowledged" size="md" />
                  ) : (
                    <Button
                      variant="dangerOutline"
                      size="sm"
                      onClick={() => onAcknowledgeCritical?.(selected.reportId)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Acknowledge
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Clinical Header & Counts */}
          <Card tone="sand" className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4A5A2A]">
                  {selected.patientName}, {selected.patientAge}y · {selected.patientPhone}
                </p>
                <h2 className="font-editorial mt-1 text-2xl sm:text-3xl font-medium text-[#24241E]">
                  {selected.reportName}
                </h2>
                <p className="mt-1 text-xs text-[#56554A]">
                  {selected.dateLabel} · {selected.lab} · Ordered by {selected.orderedBy}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(selected.counts?.critical || 0) > 0 && (
                  <Chip tone="critical" label={`${selected.counts.critical} critical`} />
                )}
                {(selected.counts?.attention || 0) > 0 && (
                  <Chip tone="attention" label={`${selected.counts.attention} needs attention`} />
                )}
                {(selected.counts?.slightly_off || 0) > 0 && (
                  <Chip tone="slightly_off" label={`${selected.counts.slightly_off} slightly off`} />
                )}
                <Chip tone="normal" label={`${selected.counts?.normal || 0} normal`} />
              </div>
            </div>
          </Card>

          {/* Diagnostic Values Table (Abnormal First, Range Bars) */}
          <div className="space-y-4">
            {(selected.panels || []).map((panel) => (
              <Card key={panel.name} tone="cream" className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#E3DCC9] bg-[#EFE8D6] px-5 py-2.5">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#4A5A2A]">
                    {panel.name}
                  </span>
                  {panel.abnormalCount > 0 ? (
                    <Chip tone="attention" label={`${panel.abnormalCount} outside normal`} />
                  ) : (
                    <Chip tone="normal" label="All normal" />
                  )}
                </div>

                <div className="divide-y divide-[#EAE2CF]">
                  {(panel.values || []).map((val) => {
                    const isCrit = val.status === 'critical';
                    const isAbn = val.status !== 'normal';
                    return (
                      <div
                        key={val.key}
                        className={`grid grid-cols-1 md:grid-cols-12 items-center gap-3 px-5 py-3.5 ${
                          isCrit
                            ? 'border-l-4 border-l-[#9E3B28] bg-[#FBF0EC]/70'
                            : isAbn
                            ? 'border-l-4 border-l-[#C48B2C] bg-[#FAF6EA]/70'
                            : 'border-l-4 border-l-transparent'
                        }`}
                      >
                        <div className="md:col-span-4 min-w-0">
                          <p className="font-semibold text-sm text-[#24241E]">{val.name}</p>
                          <p className="text-xs text-[#6B695D] line-clamp-1">
                            {val.explanationText}
                          </p>
                        </div>

                        <div className="md:col-span-2">
                          <div className="flex items-center gap-1">
                            <span className="text-base font-bold text-[#24241E] tabular-nums">
                              {val.value}
                            </span>
                            <span className="text-xs text-[#56554A]">{val.unit}</span>
                            {val.direction === 'high' && (
                              <ArrowUp className="h-3.5 w-3.5 text-[#9E3B28]" />
                            )}
                            {val.direction === 'low' && (
                              <ArrowDown className="h-3.5 w-3.5 text-[#B85D3B]" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#6B695D]">Ref: {val.refRangeText}</p>
                        </div>

                        <div className="md:col-span-4 w-full">
                          <RangeBar bar={val.bar} status={val.status} />
                        </div>

                        <div className="md:col-span-2 flex md:justify-end">
                          <Chip tone={val.status} label={val.statusLabel} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>

          {/* Trends Sparklines */}
          {(selected.trends || []).length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="font-editorial text-2xl font-medium text-[#24241E]">
                  Longitudinal trends
                </h3>
                <span className="text-xs text-[#6B695D]">Shaded band = reference interval</span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {selected.trends.slice(0, 6).map((tr) => (
                  <Card key={tr.key} tone="cream" className="p-4 space-y-2">
                    <p className="font-semibold text-sm text-[#24241E]">{tr.name}</p>
                    <p className="text-xs text-[#56554A]">{tr.changeText}</p>
                    <Sparkline
                      points={tr.points}
                      refLow={tr.refLow}
                      refHigh={tr.refHigh}
                      status={tr.status}
                    />
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* ADD ADVICE BOX (Feeds Patient's Spoken Post-Visit Recap) */}
          <Card tone="sage" className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-2xl font-medium text-[#24241E] inline-flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-[#4A5A2A]" />
                  Add advice for {selected.patientName}
                </h3>
                <p className="mt-0.5 text-xs text-[#48473D]">
                  Feeds directly into the patient’s spoken post-visit recap card and chat thread.
                </p>
              </div>
              {savedNotice && <Chip tone="normal" label="Sent to patient recap" size="md" />}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_ADVICE_CHIPS.map((txt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => appendChip(txt)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#B8C89E] bg-[#FBF8F0] px-3 py-1.5 text-xs font-semibold text-[#24241E] hover:border-[#4A5A2A] cursor-pointer"
                >
                  <Plus className="h-3 w-3 text-[#4A5A2A]" />
                  {txt.slice(0, 46)}
                  {txt.length > 46 ? '…' : ''}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveAdvice} className="space-y-3">
              <textarea
                rows={3}
                value={advice}
                onChange={(e) => {
                  setAdvice(e.target.value);
                  setSavedNotice(false);
                }}
                placeholder="Write clear follow-up advice, medication adjustments, or repeat testing timing…"
                className="w-full rounded-2xl border border-[#C5D3AE] bg-[#FBF8F0] p-4 text-sm text-[#24241E] placeholder:text-[#7A776B] focus:border-[#4A5A2A] focus:outline-none"
              />
              <Button type="submit" variant="primary" size="md" disabled={!advice.trim() || saving}>
                <Sparkles className="h-4 w-4" />
                {saving ? 'Updating patient recap…' : 'Save advice & feed patient recap'}
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
