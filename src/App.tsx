/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { MotionConfig } from 'motion/react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  ALL_LOCATIONS,
  DEFAULT_LOCATION_ID,
  LOCATION_BY_ID,
} from './data/countries';
import { vpnService } from './services/vpnService';
import {
  DEFAULT_PREFERENCES,
  ensureUserProfileInFirestore,
  loadLocalPreferences,
  saveLocalPreferences,
  subscribeUserPreferences,
  syncFavourites,
  syncSelectedAndRecent,
  syncSettings,
  type PersistedUserPreferences,
} from './services/userPreferencesService';
import type {
  VpnServerLocation,
  VpnSettings,
  VpnStatusSnapshot,
} from './types/vpn';
import { Header, type AppTab } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { LocationsView } from './components/LocationsView';
import { SavedLocationsView } from './components/SavedLocationsView';
import { SettingsView } from './components/SettingsView';
import { Button3D } from './components/ui3d';

const INITIAL_STATUS: VpnStatusSnapshot = {
  state: 'Disconnected',
  activeLocation: null,
  targetLocation: null,
  verification: null,
  error: null,
  connectedSinceMs: null,
  lastTransitionNote: 'Select any of 195 countries and press Connect.',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [prefs, setPrefs] = useState<PersistedUserPreferences>(() => loadLocalPreferences());
  const [status, setStatus] = useState<VpnStatusSnapshot>(INITIAL_STATUS);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'local-only' | 'synced' | 'syncing' | 'error'>(
    'local-only'
  );
  const [notice, setNotice] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);

  const requestSeqRef = useRef(0);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  const selectedLocation = useMemo(
    () => LOCATION_BY_ID[prefs.selectedLocationId] ?? LOCATION_BY_ID[DEFAULT_LOCATION_ID],
    [prefs.selectedLocationId]
  );

  const fastestLocation = useMemo(
    () => vpnService.getFastestAvailable(ALL_LOCATIONS),
    []
  );

  // Sync reduced motion class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.settings.reducedMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
  }, [prefs.settings.reducedMotion]);

  // Firebase Auth & Firestore Subscription
  useEffect(() => {
    let unsubFirestore: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (unsubFirestore) {
        unsubFirestore();
        unsubFirestore = null;
      }

      setUser(nextUser);
      setAuthLoading(false);

      if (!nextUser) {
        setSyncStatus('local-only');
        return;
      }

      setSyncStatus('syncing');
      try {
        await ensureUserProfileInFirestore(nextUser, prefsRef.current);
        unsubFirestore = subscribeUserPreferences(
          nextUser.uid,
          (cloudPrefs) => {
            setPrefs(cloudPrefs);
            setSyncStatus('synced');
          },
          (err) => {
            console.error(err);
            setSyncStatus('error');
            setNotice({
              kind: 'error',
              text: 'Unable to sync with Firestore. Changes remain saved locally.',
            });
          }
        );
      } catch (err) {
        console.error(err);
        setSyncStatus('error');
      }
    });

    return () => {
      if (unsubFirestore) unsubFirestore();
      unsubAuth();
    };
  }, []);

  const showNotice = useCallback((kind: 'info' | 'error', text: string) => {
    setNotice({ kind, text });
  }, []);

  const persistSelectedAndRecent = useCallback(
    (selectedLocationId: string, recentLocationIds: string[]) => {
      setPrefs((prev) => {
        const next: PersistedUserPreferences = {
          ...prev,
          selectedLocationId,
          recentLocationIds,
        };
        saveLocalPreferences(next);
        return next;
      });

      if (user) {
        setSyncStatus('syncing');
        void syncSelectedAndRecent(user.uid, selectedLocationId, recentLocationIds)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('error'));
      }
    },
    [user]
  );

  const handleToggleFavourite = useCallback(
    (locationId: string) => {
      const current = prefsRef.current.favouriteLocationIds;
      const exists = current.includes(locationId);
      const nextFavourites = exists
        ? current.filter((id) => id !== locationId)
        : [locationId, ...current].slice(0, 50);

      setPrefs((prev) => {
        const next = { ...prev, favouriteLocationIds: nextFavourites };
        saveLocalPreferences(next);
        return next;
      });

      if (user) {
        setSyncStatus('syncing');
        void syncFavourites(user.uid, nextFavourites)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('error'));
      }
    },
    [user]
  );

  const handleUpdateSettings = useCallback(
    (nextSettings: VpnSettings) => {
      setPrefs((prev) => {
        const next = { ...prev, settings: nextSettings };
        saveLocalPreferences(next);
        return next;
      });

      if (user) {
        setSyncStatus('syncing');
        void syncSettings(user.uid, nextSettings)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('error'));
      }
    },
    [user]
  );

  const handleClearRecent = useCallback(() => {
    persistSelectedAndRecent(prefsRef.current.selectedLocationId, []);
    showNotice('info', 'Recent connection history cleared.');
  }, [persistSelectedAndRecent, showNotice]);

  const handleResetLocalPreferences = useCallback(() => {
    setPrefs(DEFAULT_PREFERENCES);
    saveLocalPreferences(DEFAULT_PREFERENCES);
    if (user) {
      setSyncStatus('syncing');
      void Promise.all([
        syncSelectedAndRecent(
          user.uid,
          DEFAULT_PREFERENCES.selectedLocationId,
          DEFAULT_PREFERENCES.recentLocationIds
        ),
        syncFavourites(user.uid, DEFAULT_PREFERENCES.favouriteLocationIds),
        syncSettings(user.uid, DEFAULT_PREFERENCES.settings),
      ])
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('error'));
    }
    showNotice('info', 'Preferences reset to defaults.');
  }, [user, showNotice]);

  const runConnectionFlow = useCallback(
    async (location: VpnServerLocation, isSwitch: boolean) => {
      const seq = ++requestSeqRef.current;

      const currentRecent = prefsRef.current.recentLocationIds;
      const nextRecent = [
        location.id,
        ...currentRecent.filter((id) => id !== location.id),
      ].slice(0, 15);
      persistSelectedAndRecent(location.id, nextRecent);

      const protocolLabel = prefsRef.current.settings.protocol === 'ikev2' ? 'IKEv2' : 'WireGuard';

      setStatus((prev) => ({
        state: isSwitch ? 'Reconnecting' : 'Connecting',
        activeLocation: isSwitch ? prev.activeLocation : null,
        targetLocation: location,
        verification: null,
        error: null,
        connectedSinceMs: isSwitch ? prev.connectedSinceMs : null,
        lastTransitionNote: isSwitch
          ? `Switching ${protocolLabel} route to ${location.displayLabel}, ${location.countryName}...`
          : `Establishing ${protocolLabel} tunnel to ${location.displayLabel}, ${location.countryName}...`,
      }));

      const result = isSwitch
        ? await vpnService.switchLocation(location, {
            protocol: prefsRef.current.settings.protocol,
          })
        : await vpnService.connect(location, {
            protocol: prefsRef.current.settings.protocol,
          });

      if (seq !== requestSeqRef.current) return;
      setStatus(result);
    },
    [persistSelectedAndRecent]
  );

  const handleConnect = useCallback(
    (location: VpnServerLocation) => {
      const currentlyActive =
        status.state === 'Connected' || status.state === 'Reconnecting';
      void runConnectionFlow(location, currentlyActive);
    },
    [runConnectionFlow, status.state]
  );

  const handleDisconnect = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    const result = await vpnService.disconnect();
    if (seq !== requestSeqRef.current) return;
    setStatus(result);
  }, []);

  const handleRetry = useCallback(() => {
    const target = status.targetLocation ?? selectedLocation;
    void runConnectionFlow(target, false);
  }, [runConnectionFlow, selectedLocation, status.targetLocation]);

  const handleSelectFastest = useCallback(() => {
    if (!fastestLocation) return;
    setActiveTab('dashboard');
    const currentlyActive =
      status.state === 'Connected' || status.state === 'Reconnecting';
    void runConnectionFlow(fastestLocation, currentlyActive);
  }, [fastestLocation, runConnectionFlow, status.state]);

  const handleSelectLocationOnly = useCallback(
    (location: VpnServerLocation) => {
      persistSelectedAndRecent(location.id, prefsRef.current.recentLocationIds);
      if (status.state === 'Connected' || status.state === 'Reconnecting') {
        setActiveTab('dashboard');
        void runConnectionFlow(location, true);
      } else {
        showNotice(
          'info',
          `Selected ${location.displayLabel}, ${location.countryName}. Click Connect when ready.`
        );
      }
    },
    [persistSelectedAndRecent, runConnectionFlow, showNotice, status.state]
  );

  const handleConnectFromCatalog = useCallback(
    (location: VpnServerLocation) => {
      setActiveTab('dashboard');
      const currentlyActive =
        status.state === 'Connected' || status.state === 'Reconnecting';
      void runConnectionFlow(location, currentlyActive);
    },
    [runConnectionFlow, status.state]
  );

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showNotice('info', 'Signed in with Google. Preferences synced to Firestore.');
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Google sign-in was cancelled.'
          : 'Unable to complete Google sign-in. Please allow popups and try again.';
      showNotice('error', message);
    }
  }, [showNotice]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      showNotice('info', 'Signed out. Preferences remain stored locally.');
    } catch {
      showNotice('error', 'Failed to sign out cleanly.');
    }
  }, [showNotice]);

  const isConnected = status.state === 'Connected';
  const isBusy = status.state === 'Connecting' || status.state === 'Reconnecting';

  return (
    <MotionConfig reducedMotion={prefs.settings.reducedMotion ? 'always' : 'user'}>
      <div className="min-h-screen atlas-canvas text-[#0B2218] flex flex-col">
        <Header
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          user={user}
          authLoading={authLoading}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 pt-6 pb-24 md:pb-12">
          {notice && (
            <div
              role="status"
              className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
                notice.kind === 'error'
                  ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                  : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
              }`}
            >
              <div className="flex items-center gap-2">
                {notice.kind === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0" aria-hidden="true" />
                )}
                <span>{notice.text}</span>
              </div>
              <Button3D
                variant="light"
                size="icon"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notification"
                className="!h-7 !w-7 !rounded-lg"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </Button3D>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              selectedLocation={selectedLocation}
              fastestLocation={fastestLocation}
              status={status}
              settings={prefs.settings}
              favouriteIds={prefs.favouriteLocationIds}
              recentIds={prefs.recentLocationIds}
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
              onRetry={handleRetry}
              onSelectFastest={handleSelectFastest}
              onSwitchLocation={(loc) => handleConnect(loc)}
              onToggleFavourite={handleToggleFavourite}
              onOpenLocations={() => setActiveTab('locations')}
            />
          )}

          {activeTab === 'locations' && (
            <LocationsView
              selectedLocationId={selectedLocation.id}
              activeLocationId={status.activeLocation?.id ?? null}
              isConnected={isConnected}
              isBusy={isBusy}
              favouriteIds={prefs.favouriteLocationIds}
              fastestLocation={fastestLocation}
              onSelectLocation={handleSelectLocationOnly}
              onConnectLocation={handleConnectFromCatalog}
              onToggleFavourite={handleToggleFavourite}
              onSelectFastest={handleSelectFastest}
            />
          )}

          {activeTab === 'favourites' && (
            <SavedLocationsView
              mode="favourites"
              locationIds={prefs.favouriteLocationIds}
              favouriteIds={prefs.favouriteLocationIds}
              selectedLocationId={selectedLocation.id}
              activeLocationId={status.activeLocation?.id ?? null}
              isConnected={isConnected}
              isBusy={isBusy}
              onConnectLocation={handleConnectFromCatalog}
              onSelectLocation={handleSelectLocationOnly}
              onToggleFavourite={handleToggleFavourite}
              onBrowseLocations={() => setActiveTab('locations')}
            />
          )}

          {activeTab === 'recent' && (
            <SavedLocationsView
              mode="recent"
              locationIds={prefs.recentLocationIds}
              favouriteIds={prefs.favouriteLocationIds}
              selectedLocationId={selectedLocation.id}
              activeLocationId={status.activeLocation?.id ?? null}
              isConnected={isConnected}
              isBusy={isBusy}
              onConnectLocation={handleConnectFromCatalog}
              onSelectLocation={handleSelectLocationOnly}
              onToggleFavourite={handleToggleFavourite}
              onClearRecent={handleClearRecent}
              onBrowseLocations={() => setActiveTab('locations')}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={prefs.settings}
              onUpdateSettings={handleUpdateSettings}
              onResetLocalPreferences={handleResetLocalPreferences}
              user={user}
              syncStatus={syncStatus}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
            />
          )}
        </main>

        <footer className="hidden md:block border-t border-[#CBEAD7] bg-white/85">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 text-xs text-[#4B6B5C]">
            <span>Atlas VPN · 195 Countries · 307 Global Gateways</span>
            <Button3D
              variant="light"
              size="xs"
              onClick={() => setActiveTab('settings')}
            >
              Architecture & privacy settings
            </Button3D>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
