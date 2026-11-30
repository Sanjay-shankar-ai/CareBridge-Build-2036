import React from 'react';
import { Bell, PhoneCall, Check, TrendingDown } from 'lucide-react';
import { Button, Card, Chip } from '../ui';

export default function DoctorDropoffsView({ funnel, onDropoffAction }) {
  const stages = funnel?.stages || [];
  const stuck = funnel?.stuckPatients || [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4A5A2A]">
          Clinic care drop-offs
        </p>
        <h1 className="font-editorial mt-1 text-3xl font-medium text-[#24241E]">
          Where patients stall — and one-click recovery
        </h1>
      </div>

      {/* 4-Stage Drop-Off Funnel */}
      <Card tone="sand" className="p-6 space-y-5">
        <div className="flex items-center gap-2 text-[#4A5A2A]">
          <TrendingDown className="h-5 w-5" />
          <h2 className="font-editorial text-2xl font-medium text-[#24241E]">
            Patient journey funnel (last 30 days)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map((st, idx) => {
            const prev = idx > 0 ? stages[idx - 1] : null;
            const dropped = prev ? prev.count - st.count : 0;
            return (
              <div
                key={st.key}
                className="flex flex-col justify-between rounded-2xl border border-[#D8CEB8] bg-[#FBF8F0] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#56554A]">{st.label}</span>
                    <span className="text-xs font-bold text-[#4A5A2A]">{st.pct}%</span>
                  </div>
                  <p className="font-editorial mt-2 text-4xl font-semibold text-[#24241E] tabular-nums">
                    {st.count}
                  </p>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E7DEC8]">
                    <div
                      className="h-full rounded-full bg-[#4A5A2A] transition-all duration-300"
                      style={{ width: `${Math.max(12, st.pct)}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-[#6B695D]">
                    {dropped > 0 ? `${dropped} patients stalled before this step` : 'Starting cohort'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Stuck Patients List with One-Click Send Nudge / Request Call-back */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#56554A]">
          Stuck patients needing gentle recovery ({stuck.length})
        </h2>

        <div className="space-y-3">
          {stuck.map((p) => (
            <Card
              key={p.id}
              tone={p.isCritical ? 'terracotta' : 'cream'}
              className="p-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-editorial text-xl font-medium text-[#24241E]">{p.name}</h3>
                  <Chip
                    tone={p.isCritical ? 'critical' : 'slightly_off'}
                    label={p.stage}
                  />
                  <span className="text-xs font-medium text-[#56554A]">
                    Stuck {p.daysStuck} {p.daysStuck === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <p className="text-sm text-[#24241E]">{p.reason}</p>
                <p className="text-xs text-[#56554A]">
                  Phone: {p.phone} · Language: {p.language} · Caregiver: {p.caregiver}
                </p>
                {p.lastAction && (
                  <p className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#3F4E22]">
                    <Check className="h-3.5 w-3.5" />
                    {p.lastAction}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onDropoffAction?.({ patientId: p.id, action: 'nudge' })}
                >
                  <Bell className="h-3.5 w-3.5" />
                  Send nudge
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onDropoffAction?.({ patientId: p.id, action: 'callback' })}
                  className="bg-[#FBF8F0]"
                >
                  <PhoneCall className="h-3.5 w-3.5 text-[#4A5A2A]" />
                  Request call-back
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
