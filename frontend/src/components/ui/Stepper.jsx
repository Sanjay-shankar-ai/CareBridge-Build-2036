import React from 'react';
import { Check } from 'lucide-react';

export const JOURNEY_STEPS = [
  { id: 'symptoms', label: 'Symptoms' },
  { id: 'appointment', label: 'Doctor' },
  { id: 'tests', label: 'Tests' },
  { id: 'reports', label: 'Report' },
  { id: 'followups', label: 'Follow-up' },
  { id: 'recap', label: 'Recap' },
];

export default function Stepper({ currentStep = 0, completedSteps = [], onSelectStep }) {
  return (
    <nav aria-label="Care journey steps" className="w-full overflow-x-auto pb-1">
      <ol className="grid min-w-[520px] grid-cols-6 gap-2">
        {JOURNEY_STEPS.map((step, idx) => {
          const isCurrent = idx === currentStep;
          const isDone = completedSteps.includes(step.id) || idx < currentStep;
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelectStep?.(step.id, idx)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`group flex w-full flex-col items-start gap-2 rounded-2xl border px-3 py-2.5 text-left transition cursor-pointer ${
                  isCurrent
                    ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4] shadow-xs'
                    : isDone
                    ? 'border-[#C5D3AE] bg-[#E8EFE0] text-[#24241E] hover:border-[#4A5A2A]'
                    : 'border-[#DDD4BE] bg-[#FBF8F0] text-[#56554A] hover:border-[#4A5A2A]/50'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      isCurrent
                        ? 'bg-[#F6F1E4] text-[#4A5A2A]'
                        : isDone
                        ? 'bg-[#4A5A2A] text-[#F6F1E4]'
                        : 'bg-[#EFE8D6] text-[#56554A]'
                    }`}
                  >
                    {isDone && !isCurrent ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                  </span>
                  <span
                    className={`h-[2px] flex-1 ml-2 rounded-full ${
                      isCurrent
                        ? 'bg-[#F6F1E4]/40'
                        : isDone
                        ? 'bg-[#4A5A2A]/35'
                        : 'bg-[#E0D6C0]'
                    }`}
                  />
                </div>
                <span className="text-xs font-semibold tracking-tight leading-none">
                  {step.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
