import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Mic, ArrowDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import CustomCursor from '../components/landing/CustomCursor';
import AuthCard from '../components/landing/AuthCard';
import NineStepStory from '../components/landing/NineStepStory';
import SplitParallax from '../components/landing/SplitParallax';
import LiveVoiceDemo from '../components/landing/LiveVoiceDemo';
import TrustSection from '../components/landing/TrustSection';
import { CareBridgeMark } from '../components/illustrations/JourneyIllustrations';

gsap.registerPlugin(ScrollTrigger);

const HERO_LINES = ['Just say', 'what’s wrong.'];

export default function LandingPage() {
  const { user } = useAuth();
  const orbRef = useRef(null);
  const [orbOffset, setOrbOffset] = useState({ x: 0, y: 0 });
  const [orbPromptIndex, setOrbPromptIndex] = useState(0);

  const ORB_PROMPTS = [
    '“Subah se chakkar aa raha hai…”',
    '“இரண்டு நாளா காய்ச்சல் இருக்கு…”',
    '“Book the earliest slot with Dr. Ananya…”',
    '“నా రిపోర్ట్ గురించి చెప్పండి…”',
  ];

  // Lenis smooth scroll synced cleanly with GSAP ScrollTrigger
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  // Gentle cycling example whisper near the orb
  useEffect(() => {
    const id = setInterval(() => {
      setOrbPromptIndex((i) => (i + 1) % ORB_PROMPTS.length);
    }, 3600);
    return () => clearInterval(id);
  }, []);

  const handleHeroMouseMove = (e) => {
    const orb = orbRef.current;
    if (!orb) return;
    const rect = orb.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-22, Math.min(22, (e.clientX - cx) * 0.065));
    const dy = Math.max(-22, Math.min(22, (e.clientY - cy) * 0.065));
    setOrbOffset({ x: dx, y: dy });
  };

  const resetOrb = () => setOrbOffset({ x: 0, y: 0 });

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="paper-grain relative min-h-screen overflow-x-clip bg-[#F6F1E4] text-[#24241E]">
      <CustomCursor />

      {/* Calm editorial top bar */}
      <header className="sticky top-0 z-30 border-b border-[#D8CEB8]/80 bg-[#F6F1E4]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <a href="#top" className="flex items-center gap-3">
            <CareBridgeMark className="h-9 w-9" />
            <div>
              <span className="font-editorial block text-xl font-semibold leading-none text-[#24241E]">
                CareBridge
              </span>
              <span className="text-[11px] tracking-wide text-[#56554A]">
                Voice-first neighborhood care
              </span>
            </div>
          </a>

          <nav aria-label="Landing navigation" className="hidden items-center gap-7 text-sm font-medium text-[#56554A] md:flex">
            <button type="button" onClick={() => scrollToSection('journey-story')} className="hover:text-[#24241E]">
              How it works
            </button>
            <button type="button" onClick={() => scrollToSection('voice-demo')} className="hover:text-[#24241E]">
              Hear a sample
            </button>
            <button type="button" onClick={() => scrollToSection('trust')} className="hover:text-[#24241E]">
              Safety &amp; trust
            </button>
          </nav>

          <div className="flex items-center gap-3">
            {!user && (
              <button
                type="button"
                onClick={() => scrollToSection('hero-auth')}
                className="inline-flex min-h-[44px] items-center rounded-full border border-[#4A5A2A] px-5 text-sm font-semibold text-[#4A5A2A] transition-colors hover:bg-[#4A5A2A] hover:text-[#F6F1E4]"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      {/* SECTION 1: HERO with reactive mic orb + built-in Patient/Doctor Auth Card */}
      <main id="top">
        <section
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={resetOrb}
          className="relative mx-auto max-w-6xl px-5 pt-12 pb-20 sm:px-8 sm:pt-16 lg:pt-20 lg:pb-28"
        >
          {/* Subtle organic sage shape in background */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 600"
            className="pointer-events-none absolute -top-24 -left-32 h-[480px] w-[480px] opacity-35"
          >
            <path
              d="M447,352Q406,454,295,475Q184,496,112,402Q40,308,95,193Q150,78,278,86Q406,94,447,197Q488,300,447,352Z"
              fill="#E2E7D5"
            />
          </svg>

          <div className="relative grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left Editorial Hero Column */}
            <div className="lg:col-span-7 lg:pr-4">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="inline-flex items-center gap-2 rounded-full border border-[#D8CEB8] bg-[#EFE8D6] px-4 py-1.5 text-xs font-semibold tracking-wide text-[#4A5A2A]"
              >
                English · हिन्दी · தமிழ் · తెలుగు
              </motion.p>

              <h1 className="font-editorial mt-6 text-5xl font-medium leading-[1.08] text-[#24241E] sm:text-6xl lg:text-[74px]">
                {HERO_LINES.map((line, i) => (
                  <motion.span
                    key={line}
                    initial={{ opacity: 0, y: 26 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.65, delay: 0.12 + i * 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="block"
                  >
                    {line}
                  </motion.span>
                ))}
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.45 }}
                className="mt-6 max-w-xl text-lg leading-relaxed text-[#56554A] sm:text-xl"
              >
                Describe how you feel in your own words. We help find the right doctor, book lab tests, read reports aloud in plain speech, and stay gently in touch until you feel better.
              </motion.p>

              {/* Softly pulsing cursor-reactive mic orb */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.58 }}
                className="mt-10 flex flex-col items-start gap-6 sm:flex-row sm:items-center"
              >
                <button
                  ref={orbRef}
                  type="button"
                  data-cursor="mic"
                  onClick={() => scrollToSection('voice-demo')}
                  aria-label="Hear live multilingual voice sample"
                  style={{
                    transform: `translate3d(${orbOffset.x}px, ${orbOffset.y}px, 0)`,
                  }}
                  className="orb-breathe group relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-[#4A5A2A] text-[#F6F1E4] transition-transform duration-200 ease-out hover:bg-[#37451D]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-2 rounded-full border border-[#F6F1E4]/25"
                  />
                  <Mic className="h-9 w-9 transition-transform duration-200 group-hover:scale-110" />
                </button>

                <div className="max-w-sm">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B85D3B]">
                    No typing needed
                  </p>
                  <p
                    aria-live="polite"
                    className="font-editorial mt-1.5 text-xl italic text-[#24241E]"
                  >
                    {ORB_PROMPTS[orbPromptIndex]}
                  </p>
                  <button
                    type="button"
                    data-cursor="play"
                    onClick={() => scrollToSection('voice-demo')}
                    className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#4A5A2A] underline decoration-[#8B9B6E] underline-offset-4 hover:text-[#37451D]"
                  >
                    Hear how CareBridge listens
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>

              {/* Reassurance strip */}
              <div className="mt-12 grid max-w-xl grid-cols-3 gap-4 border-t border-[#D8CEB8] pt-6 text-xs text-[#56554A] sm:text-sm">
                <div>
                  <p className="font-semibold text-[#24241E]">Spoken confirmation</p>
                  <p className="mt-0.5">Always asks before booking</p>
                </div>
                <div>
                  <p className="font-semibold text-[#24241E]">Encrypted reports</p>
                  <p className="mt-0.5">Read aloud with normal ranges</p>
                </div>
                <div>
                  <p className="font-semibold text-[#24241E]">Family mode</p>
                  <p className="mt-0.5">Caregivers can help with consent</p>
                </div>
              </div>
            </div>

            {/* Right Built-In Auth Card Column */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.28 }}
              className="lg:col-span-5"
            >
              <AuthCard id="hero-auth" />
            </motion.div>
          </div>
        </section>

        {/* SECTION 2: PINNED & SCRUBBED 9-STEP SCROLL STORY */}
        <NineStepStory />

        {/* SECTION 3: DOCTOR / PATIENT SPLIT PARALLAX */}
        <SplitParallax />

        {/* SECTION 4: LIVE MULTILINGUAL VOICE DEMO STRIP */}
        <LiveVoiceDemo />

        {/* SECTION 5: TRUST & GUARDRAILS SECTION */}
        <TrustSection />

        {/* SECTION 6: FINAL CLOSING CTA */}
        <section className="border-t border-[#D8CEB8] bg-[#E2E7D5]/60 py-24">
          <div className="mx-auto max-w-4xl px-5 sm:px-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4A5A2A]">
              Ready when you are
            </p>
            <h2 className="font-editorial mt-3 max-w-2xl text-4xl font-medium leading-[1.1] text-[#24241E] sm:text-5xl">
              Healthcare that speaks gently and follows through.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#56554A]">
              Sign in as a patient, a caring family member, or a clinic doctor at the top of the page — or try the pre-loaded demo accounts to experience the full nine-step journey immediately.
            </p>

            <ul className="mt-7 grid grid-cols-1 gap-3 text-sm text-[#24241E] sm:grid-cols-3 sm:gap-5">
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#4A5A2A]" />
                <span>Works completely by voice with large buttons and visible transcripts.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#4A5A2A]" />
                <span>Switches smoothly across English, Hindi, Tamil, and Telugu every turn.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#B85D3B]" />
                <span>Not a doctor — built to explain clearly, escalate red flags, and support your clinician.</span>
              </li>
            </ul>

            <div className="mt-9">
              {user ? (
                <Link
                  to={user.consent_accepted_at ? (user.role === 'doctor' ? '/doctor' : '/patient') : '/consent'}
                  className="inline-flex min-h-[48px] items-center rounded-full bg-[#4A5A2A] px-7 text-sm font-semibold text-[#F6F1E4] transition-colors hover:bg-[#37451D]"
                >
                  Open {user.role === 'doctor' ? 'Doctor Desk' : 'Voice App'}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => scrollToSection('hero-auth')}
                  className="inline-flex min-h-[48px] items-center rounded-full bg-[#4A5A2A] px-7 text-sm font-semibold text-[#F6F1E4] transition-colors hover:bg-[#37451D] cursor-pointer"
                >
                  Sign in to get started
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#D8CEB8] bg-[#F6F1E4] py-8 text-xs text-[#56554A]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2.5">
            <CareBridgeMark className="h-6 w-6" />
            <span className="font-medium text-[#24241E]">CareBridge Voice</span>
            <span>· Caring neighborhood health companion</span>
          </div>
          <p>
            CareBridge explains and organizes care; it does not diagnose or prescribe. In an emergency, call 112 / 108.
          </p>
        </div>
      </footer>
    </div>
  );
}
