import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { JourneyStepIllustration } from '../illustrations/JourneyIllustrations';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    num: '01',
    title: 'Speak what hurts, in your own words',
    copy: 'Mix Hindi, Tamil, Telugu, and English freely. CareBridge listens, notes when it started, and immediately checks for warning signs.',
    whisper: '“Subah se chakkar aa raha hai, aur thodi thakan hai…”',
  },
  {
    num: '02',
    title: 'Find a doctor who speaks your language',
    copy: 'Matches the right specialty near your neighborhood, weighing earliest slots, distance, consultation fee, and spoken language.',
    whisper: 'Matched: General Medicine · 2.1 km away · Speaks Hindi & Tamil',
  },
  {
    num: '03',
    title: 'Your doctor gets a calm one-page brief',
    copy: 'Before you walk in, symptoms, timeline, current medicines, and flagged concerns sit neatly on one page — no repeating yourself.',
    whisper: 'Pre-visit brief ready on Dr. Ananya’s desk',
  },
  {
    num: '04',
    title: 'Doctor orders tests, explained plainly',
    copy: 'Every ordered blood test or scan arrives with a warm spoken note explaining why the doctor asked for it and how to prepare.',
    whisper: '“This blood test checks iron levels to see why you feel tired.”',
  },
  {
    num: '05',
    title: 'Book a nearby lab by voice',
    copy: 'Compare trusted neighborhood labs by price and morning slot, confirm aloud, and get a gentle fasting reminder the night before.',
    whisper: 'Prana Diagnostics · ₹420 · Fast 8–10 hours, plain water is fine',
  },
  {
    num: '06',
    title: 'Upload a report, hear what it means',
    copy: 'Snap a photo or pick a PDF. Each number is read aloud next to its normal range — never diagnosing, always helping you prepare questions.',
    whisper: '“Hemoglobin is 10.2, a little below the normal 12 to 15.”',
  },
  {
    num: '07',
    title: 'Always four clear appointment choices',
    copy: 'Earliest slot, best fit, lowest cost, or your same doctor. Just say “the second one” — we read it back and wait for your yes.',
    whisper: '“Should I confirm Dr. Ananya tomorrow at 10:30 AM for ₹500?”',
  },
  {
    num: '08',
    title: 'Kind follow-ups so nobody slips through',
    copy: 'Gentle check-ins for tests, reports, and medicines. If there is no reply, reminders step carefully up — reaching a family caregiver if needed.',
    whisper: 'In-app voice → Call → WhatsApp → Family caregiver',
  },
  {
    num: '09',
    title: 'Take home a voice recap in your language',
    copy: 'After the visit, your doctor’s advice and next steps are saved as a spoken summary you and your family can replay anytime.',
    whisper: 'Saved to Lakshmi’s care timeline · Replay at 0.75x or 1x',
  },
];

export default function NineStepStory() {
  const sectionRef = useRef(null);
  const pathRef = useRef(null);
  const progressRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      const path = pathRef.current;
      if (path) {
        const length = path.getTotalLength();
        gsap.set(path, {
          strokeDasharray: length,
          strokeDashoffset: length,
        });

        gsap.to(path, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 55%',
            end: 'bottom 70%',
            scrub: 0.9,
          },
        });
      }

      if (progressRef.current) {
        gsap.fromTo(
          progressRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            transformOrigin: 'top center',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 35%',
              end: 'bottom 75%',
              scrub: 0.6,
            },
          }
        );
      }

      const cards = sectionRef.current?.querySelectorAll('.story-step-card') || [];
      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { opacity: 0, y: 36 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 84%',
              end: 'top 52%',
              scrub: 0.4,
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="journey-story"
      ref={sectionRef}
      className="relative mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32"
    >
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
        {/* Pinned left editorial column */}
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A5A2A]">
              One patient’s journey
            </p>
            <h2 className="font-editorial mt-3 text-4xl font-medium leading-[1.12] text-[#24241E] sm:text-5xl">
              Nine quiet steps, connected by one voice.
            </h2>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-[#56554A]">
              Follow Lakshmi’s week from her first morning symptom to her follow-up recap. No typing, no confusing menus, no forgotten lab slips.
            </p>

            {/* Vertical progress rail */}
            <div className="mt-10 hidden items-center gap-4 lg:flex">
              <div className="relative h-44 w-[3px] overflow-hidden rounded-full bg-[#DDD4BF]">
                <div
                  ref={progressRef}
                  className="h-full w-full rounded-full bg-[#4A5A2A]"
                />
              </div>
              <div className="space-y-2 text-xs text-[#56554A]">
                <p className="font-medium text-[#24241E]">Scroll to trace the path</p>
                <p>Steps 01 → 09</p>
                <p className="text-[#4A5A2A]">Every sensitive step asks aloud before acting.</p>
              </div>
            </div>

            {/* Warm documentary clinic photo */}
            <figure className="mt-10 hidden overflow-hidden rounded-[22px] border border-[#D8CEB8] bg-[#EFE8D6] lg:block">
              <img
                src="/images/clinic-listening.jpg"
                alt="A neighborhood clinic doctor listening calmly to an elderly patient in warm morning daylight"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="px-4 py-3 text-xs leading-relaxed text-[#56554A]">
                Designed around unhurried clinic conversations — especially for older parents and regional-language families.
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Right scrollable story with drawn olive SVG line */}
        <div className="relative lg:col-span-8">
          {/* Continuous hand-drawn organic olive line running down behind cards */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 1800"
            preserveAspectRatio="none"
            className="pointer-events-none absolute top-4 left-6 hidden h-[calc(100%-32px)] w-24 sm:block"
          >
            <path
              d="M42 0 C 86 120, 12 240, 48 360 C 84 480, 14 600, 46 720 C 82 840, 18 960, 48 1080 C 84 1200, 14 1320, 46 1440 C 82 1560, 20 1680, 48 1800"
              stroke="#DDD4BF"
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
            />
            <path
              ref={pathRef}
              d="M42 0 C 86 120, 12 240, 48 360 C 84 480, 14 600, 46 720 C 82 840, 18 960, 48 1080 C 84 1200, 14 1320, 46 1440 C 82 1560, 20 1680, 48 1800"
              stroke="#4A5A2A"
              strokeWidth="3.2"
              fill="none"
              strokeLinecap="round"
            />
          </svg>

          <ol className="relative space-y-8 sm:pl-24">
            {STEPS.map((item, idx) => {
              const stepNumber = idx + 1;
              const isOffset = idx % 2 === 1;
              return (
                <li
                  key={item.num}
                  className={`story-step-card relative rounded-[24px] border border-[#D8CEB8] bg-[#EFE8D6]/90 p-6 transition-shadow hover:shadow-[0_14px_34px_-18px_rgba(74,90,42,0.22)] sm:p-7 ${
                    isOffset ? 'sm:ml-6' : 'sm:mr-4'
                  }`}
                >
                  {/* Node marker connecting to drawn olive line */}
                  <span
                    aria-hidden="true"
                    className="absolute top-10 -left-[58px] hidden h-4 w-4 rounded-full border-2 border-[#4A5A2A] bg-[#F6F1E4] sm:block"
                  />

                  <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
                    <div className="sm:col-span-8">
                      <div className="flex items-center gap-3">
                        <span className="font-editorial text-sm font-semibold text-[#B85D3B]">
                          Step {item.num}
                        </span>
                        <span className="h-[1px] w-8 bg-[#C9BFA9]" />
                      </div>
                      <h3 className="font-editorial mt-2 text-2xl font-medium leading-snug text-[#24241E]">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 text-[15px] leading-relaxed text-[#56554A]">
                        {item.copy}
                      </p>
                      <p className="mt-4 inline-block rounded-xl border border-[#D8CEB8] bg-[#F6F1E4] px-3.5 py-2 text-xs font-medium text-[#4A5A2A]">
                        {item.whisper}
                      </p>
                    </div>

                    <div className="mx-auto flex h-24 w-32 items-center justify-center rounded-2xl border border-[#DDD4BF] bg-[#F6F1E4] p-2 sm:col-span-4 sm:h-28 sm:w-full">
                      <JourneyStepIllustration step={stepNumber} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
