import React, { useEffect, useState } from 'react';
import { ArrowLeft, FileText, Upload } from 'lucide-react';
import { Button, Card, Chip, Drawer, Sparkline } from '../ui';
import { getPatientReportsList } from '../../services/patientService';

export default function ReportsListDrawer({
  open,
  onClose,
  onOpenReport,
  onUploadReport,
}) {
  const [data, setData] = useState({ reports: [], keyTrends: [] });

  useEffect(() => {
    if (!open) return;
    getPatientReportsList().then(setData);
  }, [open]);

  return (
    <Drawer open={open} onClose={onClose} ariaLabel="All lab reports" maxWidth="max-w-[700px]">
      <div className="shrink-0 flex h-14 items-center justify-between gap-3 border-b border-[#E0D6C0] bg-[#F6F1E4] px-5">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#24241E] hover:text-[#4A5A2A] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
        <Button variant="primary" size="sm" onClick={onUploadReport}>
          <Upload className="h-3.5 w-3.5" />
          Upload report
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4A5A2A]">
            My lab history
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-medium text-[#24241E]">
            Reports &amp; key trends
          </h1>
        </div>

        {/* Mini trend charts over time */}
        {data.keyTrends.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#56554A]">
              Key markers over the last 6 months
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {data.keyTrends.map((tr) => (
                <Card key={tr.key} tone="cream" className="p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-[#24241E]">{tr.name}</p>
                  <Sparkline
                    points={tr.points}
                    refLow={tr.refLow}
                    refHigh={tr.refHigh}
                    status={tr.status}
                    height={68}
                  />
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Reports list newest first */}
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#56554A]">
            All reports ({data.reports.length})
          </h2>
          <div className="space-y-3">
            {data.reports.map((rep) => (
              <Card key={rep.id} tone="sand" className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-xl font-medium text-[#24241E]">
                      {rep.reportName}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#56554A]">
                      {rep.dateLabel} · {rep.lab} · Ordered by {rep.orderedBy}
                    </p>
                  </div>
                  <Chip tone={rep.overallStatus} label={rep.statusLabel} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDD4BE] pt-3">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#56554A]">
                    <span>{rep.counts?.normal || 0} normal</span>
                    {(rep.counts?.slightly_off || 0) > 0 && (
                      <span>· {rep.counts.slightly_off} slightly off</span>
                    )}
                    {(rep.counts?.attention || 0) > 0 && (
                      <span>· {rep.counts.attention} needs attention</span>
                    )}
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onOpenReport?.(rep.id)}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Open full report
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </Drawer>
  );
}
