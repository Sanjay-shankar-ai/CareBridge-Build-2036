import React from 'react';
import { Clock, Users, PhoneCall, LogOut } from 'lucide-react';
import { OliveBrandMark } from '../ui';

// Strictly minimal Patient header:
// Left: Logo. Right ONLY: Timeline, Caregiver, Talk to a human (outlined neutral), Sign out.
// NO language selector, NO chips, NO settings button, NO speed/mic/voice toggles.

export default function PatientHeader({
  caregiverMode,
  onOpenTimeline,
  onToggleCaregiver,
  onTalkToHuman,
  onSignOut,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#DDD4BE] bg-[#F6F1E4]/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <div className="flex items-center gap-2.5 min-w-0">
          <OliveBrandMark className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <span className="font-editorial block text-xl font-semibold leading-none text-[#24241E]">
              CareBridge
            </span>
            <span className="hidden sm:block text-[11px] tracking-wide text-[#6B695D] mt-0.5">
              Voice-first neighborhood care
            </span>
          </div>
        </div>

        {/* Right actions: ONLY Timeline, Caregiver, Talk to a human (outlined neutral), Sign out */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenTimeline}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#D4CCB8] bg-[#EFE8D6] px-3 sm:px-3.5 text-xs font-semibold text-[#24241E] hover:border-[#4A5A2A] transition cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5 text-[#4A5A2A]" />
            <span>Timeline</span>
          </button>

          <button
            type="button"
            onClick={onToggleCaregiver}
            aria-pressed={caregiverMode}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3 sm:px-3.5 text-xs font-semibold transition cursor-pointer ${
              caregiverMode
                ? 'border-[#4A5A2A] bg-[#4A5A2A] text-[#F6F1E4]'
                : 'border-[#D4CCB8] bg-[#F6F1E4] text-[#24241E] hover:border-[#4A5A2A]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Caregiver</span>
          </button>

          <button
            type="button"
            onClick={onTalkToHuman}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#C9BFA9] bg-transparent px-3 sm:px-3.5 text-xs font-semibold text-[#24241E] hover:border-[#4A5A2A] hover:bg-[#EFE8D6]/60 transition cursor-pointer"
          >
            <PhoneCall className="h-3.5 w-3.5 text-[#56554A]" />
            <span className="hidden md:inline">Talk to a human</span>
            <span className="md:hidden">Human</span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-transparent px-2.5 sm:px-3 text-xs font-medium text-[#56554A] hover:bg-[#EFE8D6] hover:text-[#24241E] transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
