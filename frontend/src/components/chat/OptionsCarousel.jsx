import React, { useEffect, useRef } from 'react';
import { Calendar, MapPin, Volume2 } from 'lucide-react';

export default function OptionsCarousel({
  options = [],
  fewerNote = null,
  highlightedIndex = null,
  disabled = false,
  onChoose,
}) {
  const cardRefs = useRef([]);

  useEffect(() => {
    if (highlightedIndex !== null && highlightedIndex >= 0 && cardRefs.current[highlightedIndex]) {
      cardRefs.current[highlightedIndex].scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [highlightedIndex]);

  if (!options.length) return null;

  return (
    <div className="mt-3">
      <div
        role="region"
        aria-label="Appointment options"
        className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2.5 snap-x snap-mandatory"
      >
        {options.map((opt, idx) => {
          const isReading = highlightedIndex === idx;
          return (
            <div
              key={`${opt.option_number}-${opt.slot_id}`}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className={`flex w-[256px] shrink-0 snap-start flex-col justify-between rounded-[22px] border p-4 transition-all duration-200 ${
                isReading
                  ? 'border-[#4A5A2A] bg-[#E2E7D5] ring-2 ring-[#4A5A2A]/35 shadow-md'
                  : 'border-[#D5CBB4] bg-[#E9E1CE] hover:border-[#4A5A2A]/70'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      isReading
                        ? 'bg-[#4A5A2A] text-[#F6F1E4]'
                        : 'bg-[#F6F1E4] text-[#4A5A2A]'
                    }`}
                  >
                    {isReading && <Volume2 className="h-3 w-3 animate-pulse" />}
                    {opt.option_number} · {opt.rank_label}
                  </span>
                  <span className="font-editorial text-lg font-semibold text-[#24241E]">
                    ₹{opt.fee}
                  </span>
                </div>

                {opt.rank_label_local && opt.rank_label_local !== opt.rank_label && (
                  <p className="mt-1 text-[11px] font-medium text-[#4A5A2A]">
                    {opt.rank_label_local}
                  </p>
                )}

                <h4 className="font-editorial mt-2 text-lg font-medium leading-snug text-[#24241E]">
                  {opt.doctor_name}
                </h4>
                <p className="text-xs font-medium text-[#4A5A2A]">
                  {opt.specialty}
                </p>

                <div className="mt-3 space-y-1.5 text-xs text-[#56554A]">
                  <p className="flex items-start gap-1.5 text-[#24241E]">
                    <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4A5A2A]" />
                    <span className="font-semibold">{opt.slot_label}</span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4A5A2A]" />
                    <span>
                      {opt.clinic_name} · {opt.distance_km} km
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={disabled}
                onClick={() => onChoose(opt)}
                className="mt-4 min-h-[44px] w-full rounded-full bg-[#4A5A2A] px-4 text-sm font-semibold text-[#F6F1E4] transition-colors hover:bg-[#37451D] disabled:opacity-50"
              >
                Choose
              </button>
            </div>
          );
        })}
      </div>

      {fewerNote && (
        <p className="mt-1 text-xs text-[#56554A]">{fewerNote}</p>
      )}
    </div>
  );
}
