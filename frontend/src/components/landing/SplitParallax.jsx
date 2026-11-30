import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function SplitParallax() {
  const containerRef = useRef(null);
  const leftCardRef = useRef(null);
  const rightCardRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        leftCardRef.current,
        { y: 24 },
        {
          y: -24,
          ease: 'none',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );

      gsap.fromTo(
        rightCardRef.current,
        { y: -18 },
        {
          y: 28,
          ease: 'none',
          scrollTrigger: {
            trigger: containerRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={containerRef}
      className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A5A2A]">
          Two sides of the same visit
        </p>
        <h2 className="font-editorial mt-3 text-4xl font-medium leading-[1.12] text-[#24241E] sm:text-5xl">
          Effortless speech at home. Clarity on the clinic desk.
        </h2>
        <p className="mt-4 text-base leading-relaxed text-[#56554A]">
          Patients never wrestle with medical jargon or tiny phone keyboards. Doctors never wade through scattered WhatsApp screenshots or fifteen minutes of intake catch-up.
        </p>
      </div>

      <div className="mt-14 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: Patient voice view */}
        <div
          ref={leftCardRef}
          className="overflow-hidden rounded-[28px] border border-[#D8CEB8] bg-[#EFE8D6] lg:col-span-6"
        >
          <div className="relative">
            <img
              src="/images/family-home.jpg"
              alt="An elderly mother and her adult son speaking comfortably together in a sunlit home living room"
              loading="lazy"
              className="aspect-[16/10] w-full object-cover"
            />
            <span className="absolute bottom-4 left-4 rounded-full bg-[#F6F1E4]/95 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#4A5A2A]">
              Patient &amp; Family View
            </span>
          </div>

          <div className="p-6 sm:p-8">
            <h3 className="font-editorial text-2xl font-medium text-[#24241E]">
              “Speak naturally, in whatever language feels like home.”
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#56554A]">
              Large mic button, calm 2–3 sentence replies, adjustable speed, and a transcript that stays on screen. A son or daughter can help from across town with a clear “Acting for Mom” banner.
            </p>

            {/* Realistic patient voice vignette */}
            <div className="mt-6 space-y-3 rounded-2xl border border-[#D8CEB8] bg-[#F6F1E4] p-5 text-sm">
              <div className="flex items-center justify-between text-xs text-[#56554A]">
                <span className="font-semibold text-[#4A5A2A]">Lakshmi Devi · Spoken in Hindi</span>
                <span>0.85x speed</span>
              </div>
              <p className="text-[#24241E]">
                “कल से चक्कर आ रहा है, क्या मुझे डॉ. अनन्या के पास जाना चाहिए?”
              </p>
              <div className="rounded-xl bg-[#E2E7D5] p-3.5 text-[#24241E]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4A5A2A]">
                  CareBridge replies aloud
                </p>
                <p className="mt-1 leading-relaxed">
                  “मैंने नोट कर लिया है कि कल से चक्कर आ रहा है। डॉ. अनन्या कल सुबह 10:30 बजे उपलब्ध हैं। क्या मैं आपके लिए चार विकल्प पढ़ूँ?”
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Doctor one-page brief view */}
        <div
          ref={rightCardRef}
          className="overflow-hidden rounded-[28px] border border-[#C9BFA9] bg-[#24241E] text-[#F6F1E4] lg:col-span-6 lg:mt-10"
        >
          <div className="relative">
            <img
              src="/images/doctor-desk.jpg"
              alt="Calm wooden clinic desk with a neatly structured brief, stethoscope, and warm teacup"
              loading="lazy"
              className="aspect-[16/10] w-full object-cover opacity-90"
            />
            <span className="absolute bottom-4 left-4 rounded-full bg-[#24241E]/90 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#E2E7D5]">
              Doctor’s One-Page Brief
            </span>
          </div>

          <div className="p-6 sm:p-8">
            <h3 className="font-editorial text-2xl font-medium text-[#F6F1E4]">
              Walk into the consult already knowing the story.
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[#DDD4BF]">
              Structured onset, medication list, flagged critical labs, and a clinic funnel showing which patients haven’t booked their blood work yet.
            </p>

            {/* Structured clinical brief preview */}
            <div className="mt-6 rounded-2xl border border-[#F6F1E4]/15 bg-[#2E2E26] p-5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F6F1E4]/12 pb-3">
                <div>
                  <p className="font-semibold text-[#F6F1E4]">Lakshmi Devi · 68F</p>
                  <p className="text-xs text-[#A8B88C]">Prefers Hindi · Caregiver: Arjun (consented)</p>
                </div>
                <span className="rounded-full bg-[#4A5A2A] px-3 py-1 text-xs font-medium text-[#F6F1E4]">
                  10:30 AM Today
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-[#24241E] p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#A8B88C]">Chief Complaints</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#EFE8D6]">
                    Morning dizziness (3 days), exertional fatigue on stairs. No chest pain, no syncope.
                  </p>
                </div>
                <div className="rounded-xl bg-[#24241E] p-3">
                  <p className="text-[11px] uppercase tracking-wider text-[#A8B88C]">Meds &amp; Latest Lab</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#EFE8D6]">
                    Amlodipine 5mg OD. Prior Hb 10.2 g/dL (low, ref 12–15).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
