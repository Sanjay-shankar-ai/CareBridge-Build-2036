import React from 'react';
import {
  Calendar,
  Users,
  FileText,
  TrendingDown,
  UserRound,
  LogOut,
  X,
} from 'lucide-react';
import { OliveBrandMark } from '../ui';

const NAV_ITEMS = [
  { id: 'today', label: 'Today', icon: Calendar },
  { id: 'patients', label: 'Patients', icon: Users },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'dropoffs', label: 'Drop-offs', icon: TrendingDown },
  { id: 'profile', label: 'Profile', icon: UserRound },
];

export default function DoctorSidebar({
  activeTab,
  onSelectTab,
  doctor,
  badges = {},
  onSignOut,
  mobileOpen = false,
  onCloseMobile,
}) {
  const navBody = (
    <div className="flex h-full flex-col justify-between bg-[#EFE8D6] px-4 py-6 border-r border-[#D8CEB8]">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <OliveBrandMark className="h-9 w-9 shrink-0" />
            <div>
              <span className="font-editorial block text-xl font-semibold leading-none text-[#24241E]">
                CareBridge
              </span>
              <span className="mt-0.5 block text-[11px] font-medium text-[#56554A]">
                Clinic desk
              </span>
            </div>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-full border border-[#D4CCB8] bg-[#F6F1E4] text-[#56554A]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav aria-label="Doctor workspace navigation" className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const badgeCount = badges[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab?.(item.id);
                  onCloseMobile?.();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[46px] w-full items-center justify-between gap-3 rounded-2xl px-3.5 text-sm font-semibold transition cursor-pointer ${
                  isActive
                    ? 'bg-[#4A5A2A] text-[#F6F1E4] shadow-xs'
                    : 'text-[#24241E] hover:bg-[#E5DEC9]'
                }`}
              >
                <span className="inline-flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      item.id === 'reports'
                        ? isActive
                          ? 'bg-[#F6F1E4] text-[#9E3B28]'
                          : 'bg-[#9E3B28] text-[#F6F1E4]'
                        : isActive
                        ? 'bg-[#F6F1E4]/20 text-[#F6F1E4]'
                        : 'bg-[#F6F1E4] text-[#4A5A2A]'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Doctor Identity & Sign out */}
      <div className="space-y-3 border-t border-[#D8CEB8] pt-4">
        <div className="rounded-2xl bg-[#F6F1E4] border border-[#DFD6C0] px-3.5 py-3">
          <p className="font-editorial text-base font-semibold text-[#24241E] leading-snug">
            {doctor?.name || 'Dr. Ananya Iyer'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#56554A]">
            {doctor?.specialty} · {doctor?.registrationNumber}
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[#C9BFA9] bg-[#F6F1E4] text-xs font-semibold text-[#56554A] hover:border-[#4A5A2A] hover:text-[#24241E] transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {navBody}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[#24241E]/40 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
        >
          <div className="h-full w-72 max-w-[85vw]" onClick={(e) => e.stopPropagation()}>
            {navBody}
          </div>
        </div>
      )}
    </>
  );
}
