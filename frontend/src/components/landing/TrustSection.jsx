import React from 'react';
import { ShieldCheck, PhoneCall, HeartHandshake, CheckCircle2 } from 'lucide-react';
import { BotanicalSprig } from '../illustrations/JourneyIllustrations';

const GUARDRAILS = [
  {
    icon: PhoneCall,
    eyebrow: 'Guardrail 01',
    title: 'Immediate emergency escalation',
    body: 'Mention chest tightness, trouble breathing, stroke signs, or heavy bleeding and CareBridge pauses everything — showing urgent steps, dialing emergency help, and alerting your caregiver.',
    accent: 'text-[#9E3B28] bg-[#F5E5DC]',
  },
  {
    icon: ShieldCheck,
    eyebrow: 'Guardrail 02',
    title: 'Explains clearly, never diagnoses',
    body: 'CareBridge is not a doctor and never prescribes. It reads your report numbers beside their normal ranges, answers from your records alone, and suggests honest questions for your physician.',
    accent: 'text-[#4A5A2A] bg-[#E2E7D5]',
  },
  {
    icon: HeartHandshake,
    eyebrow: 'Guardrail 03',
    title: 'A real person is one tap away',
    body: 'At any moment — whether you feel overwhelmed, unsure about a report, or just want to speak with the front desk — you can ask for a clinic coordinator callback.',
    accent: 'text-[#4A5A2A] bg-[#E2E7D5]',
  },
  {
    icon: CheckCircle2,
    eyebrow: 'Guardrail 04',
    title: 'Spoken confirmation before acting',
    body: 'Nothing sensitive happens quietly. Before booking a doctor, reserving a lab, sharing a report, or confirming medicine, CareBridge reads it back aloud and waits for your spoken yes.',
    accent: 'text-[#B85D3B] bg-[#F5E5DC]',
  },
];

export default function TrustSection() {
  return (
    <section id="trust" className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <BotanicalSprig className="w-24 h-8" />
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#4A5A2A]">
            Built on clinic trust
          </p>
          <h2 className="font-editorial mt-3 text-4xl font-medium leading-[1.12] text-[#24241E] sm:text-5xl">
            Careful by habit. Honest about its limits.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-[#56554A]">
            Health conversations deserve patience and privacy. Reports are encrypted at rest, health details are never written into plain server logs, and every clinical decision stays firmly with your doctor.
          </p>

          <div className="mt-8 rounded-2xl border border-[#D8CEB8] bg-[#EFE8D6] p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4A5A2A]">
              Family &amp; Caregiver Mode
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#24241E]">
              With the patient’s recorded consent, a trusted relative can receive missed-test alerts and help manage bookings — always labeled clearly so everyone knows who spoke.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
          {GUARDRAILS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className={`rounded-[24px] border border-[#D8CEB8] bg-[#EFE8D6] p-6 ${
                  idx % 2 === 1 ? 'sm:translate-y-4' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#56554A]">
                    {item.eyebrow}
                  </span>
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.accent}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                </div>
                <h3 className="font-editorial mt-5 text-2xl font-medium leading-snug text-[#24241E]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#56554A]">
                  {item.body}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
