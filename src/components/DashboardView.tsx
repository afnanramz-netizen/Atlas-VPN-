import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  Heart,
  Info,
  Loader2,
  MapPin,
  Power,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type {
  VpnServerLocation,
  VpnSettings,
  VpnStatusSnapshot,
} from '../types/vpn';
import { ALL_LOCATIONS, LOCATION_BY_ID } from '../data/countries';
import { LOCAL_CLIENT_IP } from '../services/vpnService';
import { Globe3D } from './Globe3D';
import { Button3D, Card3D } from './ui3d';

interface DashboardViewProps {
  selectedLocation: VpnServerLocation;
  fastestLocation: VpnServerLocation | null;
  status: VpnStatusSnapshot;
  settings: VpnSettings;
  favouriteIds: string[];
  recentIds: string[];
  onConnect: (location: VpnServerLocation) => void;
  onDisconnect: () => void;
  onRetry: () => void;
  onSelectFastest: () => void;
  onSwitchLocation: (location: VpnServerLocation) => void;
  onToggleFavourite: (locationId: string) => void;
  onOpenLocations: () => void;
}

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function DashboardView({
  selectedLocation,
  fastestLocation,
  status,
  settings,
  favouriteIds,
  recentIds,
  onConnect,
  onDisconnect,
  onRetry,
  onSelectFastest,
  onSwitchLocation,
  onToggleFavourite,
  onOpenLocations,
}: DashboardViewProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [dialTilt, setDialTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [dialPressed, setDialPressed] = useState(false);
  const pressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pressTimerRef.current !== null) window.clearTimeout(pressTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!status.connectedSinceMs || (status.state !== 'Connected' && status.state !== 'Reconnecting')) {
      setElapsedSeconds(0);
      return;
    }

    const update = () => {
      const diff = Math.max(0, Math.floor((Date.now() - status.connectedSinceMs!) / 1000));
      setElapsedSeconds(diff);
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [status.connectedSinceMs, status.state]);

  const isConnected = status.state === 'Connected';
  const isBusy = status.state === 'Connecting' || status.state === 'Reconnecting';
  const isError = status.state === 'Connection failed';

  const displayLocation = status.activeLocation ?? status.targetLocation ?? selectedLocation;
  const isSelectedFavourite = favouriteIds.includes(displayLocation.id);

  const quickNodes = [
    ...favouriteIds,
    ...recentIds.filter((id) => !favouriteIds.includes(id)),
  ]
    .map((id) => LOCATION_BY_ID[id])
    .filter((loc): loc is VpnServerLocation => Boolean(loc))
    .slice(0, 6);

  const stateHeadline = (() => {
    switch (status.state) {
      case 'Connected':
        return 'Connected';
      case 'Connecting':
        return 'Connecting...';
      case 'Reconnecting':
        return 'Reconnecting...';
      case 'Connection failed':
        return 'Connection failed';
      default:
        return 'Disconnected';
    }
  })();

  const handlePrimaryDialClick = () => {
    if (!settings.reducedMotion) {
      setDialPressed(true);
      if (pressTimerRef.current !== null) window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = window.setTimeout(() => setDialPressed(false), 180);
    }

    if (isConnected || isBusy) {
      onDisconnect();
    } else if (isError) {
      onRetry();
    } else {
      onConnect(selectedLocation);
    }
  };

  const handleDialPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (settings.reducedMotion || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setDialTilt({
      rx: Number((-ny * 14).toFixed(2)),
      ry: Number((nx * 14).toFixed(2)),
    });
  };

  const handleDialPointerLeave = () => {
    setDialTilt({ rx: 0, ry: 0 });
  };

  const dialAriaLabel = isConnected
    ? `Disconnect VPN from ${displayLocation.displayLabel}`
    : isBusy
      ? 'Cancel connection attempt'
      : isError
        ? `Retry connection to ${displayLocation.displayLabel}`
        : `Connect to ${selectedLocation.displayLabel}, ${selectedLocation.countryName}`;

  const exitIpDisplay = isConnected
    ? status.verification?.exitIp ?? displayLocation.gatewayIp
    : LOCAL_CLIENT_IP;

  const handleDownloadWireGuardConfig = () => {
    const configText = [
      `# Atlas VPN WireGuard Profile Template — ${displayLocation.displayLabel}, ${displayLocation.countryName}`,
      `# Replace REPLACE_WITH_PRIVATE_KEY and REPLACE_WITH_GATEWAY_PUBLIC_KEY with keys from your deployed WireGuard server.`,
      `[Interface]`,
      `PrivateKey = REPLACE_WITH_PRIVATE_KEY`,
      `Address = ${displayLocation.tunnelIp}/32`,
      `DNS = 1.1.1.1, 9.9.9.9`,
      ``,
      `[Peer]`,
      `PublicKey = REPLACE_WITH_GATEWAY_PUBLIC_KEY`,
      `Endpoint = ${displayLocation.gatewayIp}:51820`,
      `AllowedIPs = 0.0.0.0/0, ::/0`,
      `PersistentKeepalive = 25`,
      ``,
    ].join('\n');

    const blob = new Blob([configText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `atlas-${displayLocation.id}.conf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const dialShadow = dialPressed
    ? isConnected
      ? '0 2px 0 #046C47, 0 6px 24px rgba(0,255,135,0.4), inset 0 3px 8px rgba(0,0,0,0.45)'
      : '0 2px 0 #020A07, 0 6px 16px rgba(0,0,0,0.5), inset 0 3px 8px rgba(0,0,0,0.5)'
    : isConnected
      ? '0 10px 0 #046C47, 0 20px 44px rgba(0,255,135,0.38), inset 0 2px 1px rgba(167,243,208,0.45)'
      : isError
        ? '0 10px 0 #7F1D1D, 0 18px 34px rgba(239,68,68,0.3), inset 0 2px 1px rgba(254,202,202,0.35)'
        : '0 10px 0 #020A07, 0 20px 38px rgba(0,255,135,0.22), inset 0 2px 1px rgba(167,243,208,0.28)';

  return (
    <div className="space-y-6">
      {/* Main 2-Column Interactive 3D & Dial Console */}
      <section
        aria-label="VPN control and 3D network globe"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
      >
        {/* Left: Dark-Neon Illuminated 3D Hardware Dial Card */}
        <Card3D
          dark
          tiltIntensity={2}
          className="lg:col-span-5 rounded-2xl border border-[#10B981]/35 p-6 sm:p-7 text-white"
        >
          <div className="flex h-full flex-col justify-between">
            {/* Top Selected Node Bar */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#6EE7B7]">Selected server</p>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <span className="text-2xl shrink-0" aria-hidden="true">
                    {displayLocation.flag}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-semibold text-white truncate">
                      {displayLocation.displayLabel}
                    </h2>
                    <p className="text-xs text-[#A7F3D0]/80 truncate">
                      {displayLocation.countryName} · {displayLocation.hostingType}
                      {displayLocation.hostingType === 'Virtual' && displayLocation.hostedInCountry
                        ? ` (via ${displayLocation.hostedInCountry})`
                        : ''}
                    </p>
                  </div>
                </div>
              </div>

              <Button3D
                variant={isSelectedFavourite ? 'neon' : 'dark'}
                size="icon"
                onClick={() => onToggleFavourite(displayLocation.id)}
                aria-label={
                  isSelectedFavourite
                    ? `Remove ${displayLocation.displayLabel} from favourites`
                    : `Save ${displayLocation.displayLabel} to favourites`
                }
                aria-pressed={isSelectedFavourite}
              >
                <Heart
                  className={`h-4 w-4 ${isSelectedFavourite ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </Button3D>
            </div>

            {/* Center 3D Machined Dome Actuator Button */}
            <div className="my-7 flex flex-col items-center text-center">
              <div
                className="relative flex items-center justify-center rounded-full p-3"
                style={{
                  background: 'radial-gradient(circle, rgba(16,185,129,0.16) 0%, rgba(4,14,10,0.9) 75%)',
                  boxShadow:
                    'inset 0 4px 12px rgba(0,0,0,0.75), 0 1px 0 rgba(167,243,208,0.18)',
                }}
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-1 rounded-full border transition-all duration-200 ${
                    isConnected
                      ? 'border-[#00FF87]/75 shadow-[0_0_42px_rgba(0,255,135,0.42)]'
                      : isBusy
                        ? 'border-[#00FF87]/50 shadow-[0_0_30px_rgba(0,255,135,0.28)]'
                        : isError
                          ? 'border-[#EF4444]/65 shadow-[0_0_26px_rgba(239,68,68,0.28)]'
                          : 'border-[#34D399]/35'
                  }`}
                />

                <button
                  type="button"
                  onClick={handlePrimaryDialClick}
                  onPointerMove={handleDialPointerMove}
                  onPointerLeave={handleDialPointerLeave}
                  aria-label={dialAriaLabel}
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: dialPressed
                      ? 'perspective(700px) translateY(7px) scale(0.97)'
                      : `perspective(700px) rotateX(${dialTilt.rx}deg) rotateY(${dialTilt.ry}deg) translateY(-1px)`,
                    boxShadow: dialShadow,
                    transition:
                      'transform 140ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 140ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className={`relative z-10 flex h-40 w-40 sm:h-44 sm:w-44 flex-col items-center justify-center rounded-full border-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00FF87] ${
                    isConnected
                      ? 'border-[#00FF87] bg-gradient-to-b from-[#134D35] via-[#0B3021] to-[#051810] text-white'
                      : isBusy
                        ? 'border-[#34D399] bg-gradient-to-b from-[#123E2B] to-[#061811] text-[#D1FAE5]'
                        : isError
                          ? 'border-[#EF4444] bg-gradient-to-b from-[#3B1719] to-[#160809] text-[#FEE2E2]'
                          : 'border-[#6EE7B7]/65 bg-gradient-to-b from-[#17402F] via-[#0C261B] to-[#06150F] text-white hover:border-[#00FF87]'
                  }`}
                >
                  {isBusy ? (
                    <Loader2 className="h-8 w-8 text-[#00FF87] animate-spin mb-2" aria-hidden="true" />
                  ) : (
                    <Power
                      className={`h-8 w-8 mb-2 transition-colors ${
                        isConnected
                          ? 'text-[#00FF87] drop-shadow-[0_0_8px_rgba(0,255,135,0.65)]'
                          : isError
                            ? 'text-[#F87171]'
                            : 'text-[#A7F3D0]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-display text-lg font-semibold tracking-tight">
                    {isConnected
                      ? 'Disconnect'
                      : isBusy
                        ? 'Cancel'
                        : isError
                          ? 'Retry'
                          : 'Connect'}
                  </span>
                  <span className="mt-1 font-mono text-xs text-[#6EE7B7] tabular-nums">
                    {isConnected || status.state === 'Reconnecting'
                      ? formatDuration(elapsedSeconds)
                      : 'One-click'}
                  </span>
                </button>
              </div>

              <div className="mt-7 space-y-1" role="status" aria-live="polite">
                <div className="flex items-center justify-center gap-2">
                  {isConnected ? (
                    <CheckCircle2 className="h-4 w-4 text-[#00FF87]" aria-hidden="true" />
                  ) : isError ? (
                    <AlertTriangle className="h-4 w-4 text-[#F87171]" aria-hidden="true" />
                  ) : isBusy ? (
                    <RefreshCw className="h-4 w-4 text-[#00FF87] animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-[#6EE7B7]" aria-hidden="true" />
                  )}
                  <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
                    {stateHeadline}
                  </h1>
                </div>
                <p className="text-xs text-[#A7F3D0]/85 max-w-xs mx-auto">
                  {status.lastTransitionNote}
                </p>
              </div>

              {isError && status.error && (
                <div
                  role="alert"
                  className="mt-4 w-full rounded-lg border border-[#EF4444]/40 bg-[#251011] p-3 text-left text-xs"
                >
                  <p className="font-semibold text-[#FCA5A5]">{status.error.title}</p>
                  <p className="mt-1 text-[#FECACA]/85">{status.error.message}</p>
                </div>
              )}
            </div>

            {/* Bottom 3D Quick Controls */}
            <div className="flex flex-wrap items-center gap-3 border-t border-[#10B981]/20 pt-4">
              {fastestLocation && (
                <Button3D
                  variant="neon"
                  size="sm"
                  onClick={onSelectFastest}
                  disabled={isBusy}
                  className="flex-1"
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Fastest ({fastestLocation.cityName})</span>
                </Button3D>
              )}

              <Button3D
                variant="dark"
                size="sm"
                onClick={onOpenLocations}
                className="flex-1"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All 195 countries</span>
              </Button3D>
            </div>
          </div>
        </Card3D>

        {/* Right: Interactive 3D WebGL Global Network */}
        <div className="lg:col-span-7 flex">
          <Globe3D
            locations={ALL_LOCATIONS}
            selectedLocation={displayLocation}
            connectionState={status.state}
            reducedMotion={settings.reducedMotion}
            onSelectLocationFromGlobe={onSwitchLocation}
          />
        </div>
      </section>

      {/* Honest Browser Sandbox Notice & 3D WireGuard Export */}
      <Card3D
        tiltIntensity={1.5}
        className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] px-5 py-4 text-xs text-[#064E3B]"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3 max-w-3xl">
            <Info className="h-4 w-4 text-[#059669] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold text-[#052E1C]">
                Web app scope: Other browser tabs and device apps still use your ISP IP
              </p>
              <p className="leading-relaxed text-[#14533D]">
                Browsers do not allow web pages to create system-wide VPN tunnels or reroute traffic
                in separate tabs (like TikTok). To change your real exit IP across tabs and apps,
                import a WireGuard profile into a native WireGuard client connected to a deployed VPN server.
              </p>
            </div>
          </div>

          <Button3D
            variant="light"
            size="sm"
            onClick={handleDownloadWireGuardConfig}
            className="self-start md:self-center"
          >
            <Download className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
            <span>Export .conf template</span>
          </Button3D>
        </div>
      </Card3D>

      {/* 3D Tilt Live Telemetry Strip */}
      <section
        aria-label="Session telemetry"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <Card3D tiltIntensity={6} className="rounded-xl border border-[#CBEAD7] bg-white p-4">
          <p className="text-xs font-medium text-[#4B6B5C]">Exit IPv4</p>
          <p className="mt-1 font-mono text-base font-semibold text-[#071F15] tabular-nums">
            {exitIpDisplay}
          </p>
        </Card3D>

        <Card3D tiltIntensity={6} className="rounded-xl border border-[#CBEAD7] bg-white p-4">
          <p className="text-xs font-medium text-[#4B6B5C]">Latency</p>
          <p className="mt-1 font-mono text-base font-semibold text-[#071F15] tabular-nums">
            {isConnected
              ? `${status.verification?.measuredRttMs ?? displayLocation.latencyMs} ms`
              : `${displayLocation.latencyMs} ms est.`}
          </p>
        </Card3D>

        <Card3D tiltIntensity={6} className="rounded-xl border border-[#CBEAD7] bg-white p-4">
          <p className="text-xs font-medium text-[#4B6B5C]">Throughput</p>
          <p className="mt-1 font-mono text-base font-semibold text-[#071F15] tabular-nums">
            {isConnected
              ? `${displayLocation.downloadMbps} / ${displayLocation.uploadMbps} Mbps`
              : 'Standby'}
          </p>
        </Card3D>

        <Card3D tiltIntensity={6} className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4">
          <p className="text-xs font-medium text-[#065F46]">Tunnel cipher</p>
          <p className="mt-1 text-sm font-semibold text-[#064E3B]">
            {settings.protocol === 'wireguard' ? 'WireGuard · ChaCha20' : 'IKEv2 · AES-256-GCM'}
          </p>
        </Card3D>
      </section>

      {/* Quick Location Switch 3D Tile Grid */}
      <section
        aria-label="Quick server switching"
        className="rounded-2xl border border-[#CBEAD7] bg-white p-5 atlas-3d-panel"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#071F15]">
              Quick connect
            </h2>
            <p className="text-xs text-[#4B6B5C]">
              Switch servers in one click or explore all 195 countries.
            </p>
          </div>
          <Button3D
            variant="light"
            size="xs"
            onClick={onOpenLocations}
          >
            <span>Browse 195 countries</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button3D>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {quickNodes.map((loc) => {
            const isCurrent = displayLocation.id === loc.id && isConnected;
            return (
              <Button3D
                key={loc.id}
                variant={isCurrent ? 'emerald' : 'light'}
                size="md"
                tiltIntensity={7}
                disabled={isBusy}
                onClick={() => onSwitchLocation(loc)}
                className="w-full !justify-between !px-4 !py-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xl shrink-0" aria-hidden="true">
                    {loc.flag}
                  </span>
                  <div className="min-w-0 text-left">
                    <p className="text-sm font-semibold text-[#071F15] truncate">
                      {loc.displayLabel}
                    </p>
                    <p className="text-xs font-normal text-[#4B6B5C] truncate">
                      {loc.countryName}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-[#057A4B] tabular-nums shrink-0">
                  {isCurrent ? 'Active' : `${loc.latencyMs} ms`}
                </span>
              </Button3D>
            );
          })}
        </div>
      </section>
    </div>
  );
}
