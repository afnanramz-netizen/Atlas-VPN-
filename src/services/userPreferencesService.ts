import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_LOCATION_ID, LOCATION_BY_ID } from '../data/countries';
import type { VpnSettings } from '../types/vpn';

export interface PersistedUserPreferences {
  selectedLocationId: string;
  favouriteLocationIds: string[];
  recentLocationIds: string[];
  settings: VpnSettings;
}

const LOCAL_STORAGE_KEY = 'atlas_vpn_preferences_v1';

export const DEFAULT_VPN_SETTINGS: VpnSettings = {
  autoConnect: false,
  autoConnectMode: 'untrusted-wifi',
  killSwitch: true,
  dnsLeakProtection: true,
  protocol: 'wireguard',
  latencyAutoSelect: true,
  reducedMotion: false,
};

export const DEFAULT_PREFERENCES: PersistedUserPreferences = {
  selectedLocationId: DEFAULT_LOCATION_ID,
  favouriteLocationIds: ['us-new-york', 'gb-london', 'jp-tokyo'],
  recentLocationIds: ['us-new-york'],
  settings: DEFAULT_VPN_SETTINGS,
};

function sanitizeLocationId(id: unknown): string {
  if (typeof id === 'string' && id.length >= 1 && id.length <= 80 && LOCATION_BY_ID[id]) {
    return id;
  }
  return DEFAULT_LOCATION_ID;
}

function sanitizeLocationArray(arr: unknown, maxLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  const unique: string[] = [];
  for (const item of arr) {
    if (
      typeof item === 'string' &&
      item.length >= 1 &&
      item.length <= 80 &&
      LOCATION_BY_ID[item] &&
      !unique.includes(item)
    ) {
      unique.push(item);
      if (unique.length >= maxLen) break;
    }
  }
  return unique;
}

export function sanitizeSettings(raw: Partial<VpnSettings> | undefined): VpnSettings {
  return {
    autoConnect: typeof raw?.autoConnect === 'boolean' ? raw.autoConnect : DEFAULT_VPN_SETTINGS.autoConnect,
    autoConnectMode:
      raw?.autoConnectMode === 'launch' ||
      raw?.autoConnectMode === 'untrusted-wifi' ||
      raw?.autoConnectMode === 'always'
        ? raw.autoConnectMode
        : DEFAULT_VPN_SETTINGS.autoConnectMode,
    killSwitch: typeof raw?.killSwitch === 'boolean' ? raw.killSwitch : DEFAULT_VPN_SETTINGS.killSwitch,
    dnsLeakProtection:
      typeof raw?.dnsLeakProtection === 'boolean'
        ? raw.dnsLeakProtection
        : DEFAULT_VPN_SETTINGS.dnsLeakProtection,
    protocol: raw?.protocol === 'ikev2' || raw?.protocol === 'wireguard' ? raw.protocol : 'wireguard',
    latencyAutoSelect:
      typeof raw?.latencyAutoSelect === 'boolean'
        ? raw.latencyAutoSelect
        : DEFAULT_VPN_SETTINGS.latencyAutoSelect,
    reducedMotion:
      typeof raw?.reducedMotion === 'boolean'
        ? raw.reducedMotion
        : DEFAULT_VPN_SETTINGS.reducedMotion,
  };
}

export function loadLocalPreferences(): PersistedUserPreferences {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<PersistedUserPreferences>;
    return {
      selectedLocationId: sanitizeLocationId(parsed.selectedLocationId),
      favouriteLocationIds: Array.isArray(parsed.favouriteLocationIds)
        ? sanitizeLocationArray(parsed.favouriteLocationIds, 50)
        : DEFAULT_PREFERENCES.favouriteLocationIds,
      recentLocationIds: Array.isArray(parsed.recentLocationIds)
        ? sanitizeLocationArray(parsed.recentLocationIds, 20)
        : DEFAULT_PREFERENCES.recentLocationIds,
      settings: sanitizeSettings(parsed.settings),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveLocalPreferences(prefs: PersistedUserPreferences): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors in restricted iframe environments
  }
}

export async function ensureUserProfileInFirestore(
  user: User,
  fallbackPrefs: PersistedUserPreferences
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: (user.displayName || 'Atlas User').slice(0, 100),
        email: (user.email || '').slice(0, 254),
        selectedLocationId: sanitizeLocationId(fallbackPrefs.selectedLocationId),
        favouriteLocationIds: sanitizeLocationArray(fallbackPrefs.favouriteLocationIds, 50),
        recentLocationIds: sanitizeLocationArray(fallbackPrefs.recentLocationIds, 20),
        settings: sanitizeSettings(fallbackPrefs.settings),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserPreferences(
  uid: string,
  onData: (prefs: PersistedUserPreferences) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      const prefs: PersistedUserPreferences = {
        selectedLocationId: sanitizeLocationId(data.selectedLocationId),
        favouriteLocationIds: sanitizeLocationArray(data.favouriteLocationIds, 50),
        recentLocationIds: sanitizeLocationArray(data.recentLocationIds, 20),
        settings: sanitizeSettings(data.settings as Partial<VpnSettings>),
      };
      saveLocalPreferences(prefs);
      onData(prefs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function syncSelectedAndRecent(
  uid: string,
  selectedLocationId: string,
  recentLocationIds: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      selectedLocationId: sanitizeLocationId(selectedLocationId),
      recentLocationIds: sanitizeLocationArray(recentLocationIds, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncFavourites(
  uid: string,
  favouriteLocationIds: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      favouriteLocationIds: sanitizeLocationArray(favouriteLocationIds, 50),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncSettings(uid: string, settings: VpnSettings): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      settings: sanitizeSettings(settings),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
