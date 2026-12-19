import React from 'react';
import { Compass, Heart, History, LogIn, LogOut, MapPin, Settings } from 'lucide-react';
import type { User } from 'firebase/auth';
import { Button3D } from './ui3d';

export type AppTab = 'dashboard' | 'locations' | 'favourites' | 'recent' | 'settings';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: Compass },
  { id: 'locations', label: 'Locations', icon: MapPin },
  { id: 'favourites', label: 'Favourites', icon: Heart },
  { id: 'recent', label: 'Recent', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Header({
  activeTab,
  onSelectTab,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#CBEAD7] bg-white/95 backdrop-blur-md shadow-[0_4px_14px_-6px_rgba(7,31,21,0.08)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark with 3D Emblem */}
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="group flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 rounded-xl px-1.5 py-1 transition-transform active:translate-y-[2px] focus-visible:outline-2 focus-visible:outline-[#00C868] cursor-pointer"
            aria-label="Atlas VPN Home"
          >
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#10B981]/60 bg-[#071510] shadow-[0_3px_0_#020805,0_6px_12px_-3px_rgba(0,230,118,0.28)] group-hover:-translate-y-0.5 group-active:translate-y-[2px] group-active:shadow-[0_1px_0_#020805] transition-all shrink-0"
              aria-hidden="true"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 28 28"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M14 4.5L21.5 14L14 23.5L6.5 14L14 4.5Z"
                  stroke="#00FF87"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
                <circle cx="14" cy="14" r="2.6" fill="#FFFFFF" />
              </svg>
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-[#071F15] whitespace-nowrap shrink-0">
              Atlas VPN
            </span>
          </button>

          {/* Zone 2: 3D Tactile Navigation Keycaps */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-2"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <Button3D
                  key={item.id}
                  variant={isActive ? 'dark' : 'light'}
                  size="xs"
                  tiltIntensity={10}
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {item.label}
                </Button3D>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Account Action */}
          <div className="flex items-center shrink-0">
            {authLoading ? (
              <span className="text-xs text-[#4B6B5C] whitespace-nowrap shrink-0">
                Checking account...
              </span>
            ) : user ? (
              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline text-xs font-medium text-[#0B2218] max-w-[150px] truncate">
                  {user.displayName || user.email}
                </span>
                <Button3D
                  variant="light"
                  size="xs"
                  onClick={onSignOut}
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign out</span>
                </Button3D>
              </div>
            ) : (
              <Button3D
                variant="neon"
                size="xs"
                onClick={onSignIn}
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign in with Google</span>
              </Button3D>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom 3D Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex md:hidden h-16 items-center justify-around gap-1 border-t border-[#CBEAD7] bg-white/95 backdrop-blur-md px-2 pb-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`btn-3d flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'btn-3d-dark'
                  : 'btn-3d-light'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
