import React from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  RotateCcw,
  Server,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import type { AutoConnectMode, VpnProtocol, VpnSettings } from '../types/vpn';
import { Button3D, Card3D, Switch3D } from './ui3d';

interface SettingsViewProps {
  settings: VpnSettings;
  onUpdateSettings: (next: VpnSettings) => void;
  onResetLocalPreferences: () => void;
  user: User | null;
  syncStatus: 'local-only' | 'synced' | 'syncing' | 'error';
  onSignIn: () => void;
  onSignOut: () => void;
}

interface ToggleRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  nativeNote?: string;
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
  nativeNote,
}: ToggleRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div className="space-y-1 max-w-xl">
        <label htmlFor={id} className="block text-sm font-semibold text-[#071F15] cursor-pointer">
          {label}
        </label>
        <p className="text-xs leading-relaxed text-[#4B6B5C]">{description}</p>
        {nativeNote && (
          <p className="text-[11px] font-medium text-[#057A4B]">{nativeNote}</p>
        )}
      </div>

      <Switch3D id={id} checked={checked} onChange={onChange} />
    </div>
  );
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetLocalPreferences,
  user,
  syncStatus,
  onSignIn,
  onSignOut,
}: SettingsViewProps) {
  const updateField = <K extends keyof VpnSettings>(key: K, value: VpnSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: value });
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#CBEAD7] pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#071F15]">
          Settings & architecture
        </h1>
        <p className="mt-1 text-sm text-[#4B6B5C] max-w-2xl">
          Configure tunnel protocols, leak protections, accessibility, and Firebase account sync.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6">
          <section
            aria-label="Network protection settings"
            className="rounded-2xl border border-[#CBEAD7] bg-white p-6 atlas-3d-panel"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E3F3EA]">
              <h2 className="font-display text-lg font-semibold text-[#071F15]">
                Tunnel & leak protection
              </h2>
              <span className="text-xs font-medium text-[#057A4B]">
                OS-level controls require native client
              </span>
            </div>

            <div className="divide-y divide-[#E8F5EE]">
              <ToggleRow
                id="toggle-auto-connect"
                label="Auto-connect"
                description="Automatically establish a WireGuard tunnel when joining untrusted Wi-Fi or on device boot."
                nativeNote="Requires native client integration · Preference saved"
                checked={settings.autoConnect}
                onChange={(val) => updateField('autoConnect', val)}
              />

              {settings.autoConnect && (
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label
                    htmlFor="auto-connect-mode"
                    className="text-xs font-semibold text-[#071F15]"
                  >
                    Auto-connect trigger
                  </label>
                  <select
                    id="auto-connect-mode"
                    value={settings.autoConnectMode}
                    onChange={(e) =>
                      updateField('autoConnectMode', e.target.value as AutoConnectMode)
                    }
                    className="btn-3d btn-3d-light rounded-xl px-3.5 py-2 text-xs font-semibold text-[#071F15] focus:border-[#00C868] focus:outline-none cursor-pointer"
                  >
                    <option value="untrusted-wifi">Untrusted Wi-Fi networks</option>
                    <option value="launch">On application launch</option>
                    <option value="always">Always keep tunnel active</option>
                  </select>
                </div>
              )}

              <ToggleRow
                id="toggle-kill-switch"
                label="System kill switch"
                description="Block all non-tunnel IPv4/IPv6 traffic at the OS firewall level if the VPN tunnel drops unexpectedly."
                nativeNote="Requires native client integration · Preference saved"
                checked={settings.killSwitch}
                onChange={(val) => updateField('killSwitch', val)}
              />

              <ToggleRow
                id="toggle-dns-leak"
                label="DNS leak protection"
                description="Force all DNS lookups through Atlas VPN's private encrypted resolvers inside the tunnel interface."
                nativeNote="Requires native client integration · Preference saved"
                checked={settings.dnsLeakProtection}
                onChange={(val) => updateField('dnsLeakProtection', val)}
              />
            </div>
          </section>

          <section
            aria-label="Client preferences"
            className="rounded-2xl border border-[#CBEAD7] bg-white p-6 atlas-3d-panel"
          >
            <h2 className="font-display text-lg font-semibold text-[#071F15] pb-2 border-b border-[#E3F3EA]">
              Client & accessibility
            </h2>

            <div className="divide-y divide-[#E8F5EE]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4">
                <div>
                  <label
                    htmlFor="protocol-select"
                    className="block text-sm font-semibold text-[#071F15]"
                  >
                    Tunnel protocol
                  </label>
                  <p className="text-xs text-[#4B6B5C] mt-0.5">
                    WireGuard offers faster handshakes and lower battery draw; IKEv2 supports legacy enterprise gateways.
                  </p>
                </div>
                <select
                  id="protocol-select"
                  value={settings.protocol}
                  onChange={(e) => updateField('protocol', e.target.value as VpnProtocol)}
                  className="btn-3d btn-3d-light rounded-xl px-3.5 py-2 text-xs font-semibold text-[#071F15] focus:border-[#00C868] focus:outline-none shrink-0 cursor-pointer"
                >
                  <option value="wireguard">WireGuard (Recommended)</option>
                  <option value="ikev2">IKEv2 / IPsec</option>
                </select>
              </div>

              <ToggleRow
                id="toggle-latency-select"
                label="Latency-based server selection"
                description="Rank available gateways using round-trip ping and current load when choosing Fastest available."
                checked={settings.latencyAutoSelect}
                onChange={(val) => updateField('latencyAutoSelect', val)}
              />

              <ToggleRow
                id="toggle-reduced-motion"
                label="Reduced motion"
                description="Minimize 3D globe motion and dial transitions in addition to your OS reduced-motion setting."
                checked={settings.reducedMotion}
                onChange={(val) => updateField('reducedMotion', val)}
              />
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-5 space-y-6">
          <section
            aria-label="Account and persistence"
            className="rounded-2xl border border-[#CBEAD7] bg-[#F0FAF4] p-6 space-y-4 atlas-3d-panel"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#071F15]">
                Account & sync
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#057A4B]">
                <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {syncStatus === 'synced'
                    ? 'Synced to Firestore'
                    : syncStatus === 'syncing'
                      ? 'Syncing...'
                      : syncStatus === 'error'
                        ? 'Sync error (using local)'
                        : 'Saved locally'}
                </span>
              </span>
            </div>

            {user ? (
              <div className="space-y-3 border-t border-[#CBEAD7] pt-4">
                <div className="text-sm text-[#071F15]">
                  <p className="font-semibold">{user.displayName || 'Signed in user'}</p>
                  <p className="text-xs text-[#4B6B5C]">{user.email}</p>
                </div>
                <p className="text-xs text-[#2B4A3C]">
                  Favourites, recent locations, and settings are persisted in Firestore and mirrored locally.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button3D
                    variant="light"
                    size="xs"
                    onClick={onSignOut}
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign out</span>
                  </Button3D>
                  <Button3D
                    variant="danger"
                    size="xs"
                    onClick={onResetLocalPreferences}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset preferences</span>
                  </Button3D>
                </div>
              </div>
            ) : (
              <div className="space-y-3 border-t border-[#CBEAD7] pt-4">
                <p className="text-xs leading-relaxed text-[#2B4A3C]">
                  Preferences are saved in this browser. Sign in with Google to sync your
                  favourites, recent connections, and settings across devices via Firestore.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button3D
                    variant="neon"
                    size="xs"
                    onClick={onSignIn}
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign in with Google</span>
                  </Button3D>
                  <Button3D
                    variant="light"
                    size="xs"
                    onClick={onResetLocalPreferences}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset local data</span>
                  </Button3D>
                </div>
              </div>
            )}
          </section>

          <Card3D
            tiltIntensity={3}
            className="rounded-2xl border border-[#CBEAD7] bg-white p-6 space-y-2"
          >
            <div className="flex items-center gap-2">
              <Wifi className="h-4 w-4 text-[#059669]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#071F15]">
                Exit IP vs. physical GPS & browser permissions
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[#4B6B5C]">
              A VPN tunnel replaces your network IP address with the selected exit server.
              Device GPS sensors, Wi-Fi BSSID triangulation, and browser{' '}
              <code className="font-mono text-[#071F15]">navigator.geolocation</code> prompts
              operate independently and can still expose physical coordinates if granted permission.
            </p>
          </Card3D>

          <Card3D
            dark
            tiltIntensity={3}
            className="rounded-2xl border border-[#10B981]/30 p-6 space-y-4 text-white"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Native WireGuard architecture
              </h2>
              <p className="mt-1 text-xs text-[#A7F3D0]/85">
                The UI binds to a typed <code className="font-mono text-[#00FF87]">VpnService</code>{' '}
                interface for seamless desktop and mobile deployment:
              </p>
            </div>

            <ul className="space-y-3 text-xs leading-relaxed text-[#D1FAE5]/90">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#00FF87] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-white">Native OS tunnels:</strong>{' '}
                  <code className="font-mono text-[#A7F3D0]">NEPacketTunnelProvider</code> on
                  macOS/iOS, <code className="font-mono text-[#A7F3D0]">VpnService</code> on Android,
                  and WinTun on Windows handle kernel packet routing and kill-switch rules.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Server className="h-4 w-4 text-[#00FF87] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-white">Global WireGuard PoPs:</strong> Regional kernel
                  WireGuard gateways paired with live RTT health probes across all 195 countries.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <KeyRound className="h-4 w-4 text-[#00FF87] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-white">Ephemeral Curve25519 keys:</strong> Device-bound
                  keypairs stored in OS Keychain/Keystore with short-lived peer leases.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Lock className="h-4 w-4 text-[#00FF87] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-white">Exit-IP verification:</strong> Post-handshake
                  GeoIP verification confirms tunnel egress before marking traffic protected.
                </span>
              </li>
            </ul>
          </Card3D>
        </div>
      </div>
    </div>
  );
}
