export type RegionName =
  | 'North America'
  | 'South America'
  | 'Europe'
  | 'Asia-Pacific'
  | 'Middle East & North Africa'
  | 'Sub-Saharan Africa'
  | 'Caribbean & Oceania';

export type ServerStatus = 'Available';

export type LocationHostingType = 'Physical' | 'Virtual';

export type VpnConnectionState =
  | 'Disconnected'
  | 'Connecting'
  | 'Connected'
  | 'Reconnecting'
  | 'Connection failed';

export type AutoConnectMode = 'launch' | 'untrusted-wifi' | 'always';
export type VpnProtocol = 'wireguard' | 'ikev2';

export interface VpnServerLocation {
  id: string;
  countryCode: string;
  countryName: string;
  cityName: string;
  stateOrProvince?: string;
  displayLabel: string;
  region: RegionName;
  flag: string;
  lat: number;
  lng: number;
  status: ServerStatus;
  hostingType: LocationHostingType;
  hostedInCountry?: string;
  latencyMs: number;
  loadPercent: number;
  gatewayIp: string;
  tunnelIp: string;
  downloadMbps: number;
  uploadMbps: number;
}

export interface CountryCatalogEntry {
  countryCode: string;
  countryName: string;
  flag: string;
  region: RegionName;
  lat: number;
  lng: number;
  locations: VpnServerLocation[];
}

export interface VpnSettings {
  autoConnect: boolean;
  autoConnectMode: AutoConnectMode;
  killSwitch: boolean;
  dnsLeakProtection: boolean;
  protocol: VpnProtocol;
  latencyAutoSelect: boolean;
  reducedMotion: boolean;
}

export interface TunnelVerificationResult {
  verified: boolean;
  expectedCountryCode: string;
  expectedCountryName: string;
  detectedCountryCode: string;
  detectedCountryName: string;
  exitIp: string;
  measuredRttMs: number;
  checkedAtIso: string;
  message: string;
}

export interface VpnConnectionError {
  code: 'NETWORK_OFFLINE' | 'HANDSHAKE_TIMEOUT' | 'CANCELLED';
  title: string;
  message: string;
  recoverable: boolean;
}

export interface VpnStatusSnapshot {
  state: VpnConnectionState;
  activeLocation: VpnServerLocation | null;
  targetLocation: VpnServerLocation | null;
  verification: TunnelVerificationResult | null;
  error: VpnConnectionError | null;
  connectedSinceMs: number | null;
  lastTransitionNote: string;
}

export interface VpnService {
  connect(
    location: VpnServerLocation,
    options?: { protocol?: VpnProtocol }
  ): Promise<VpnStatusSnapshot>;
  switchLocation(
    location: VpnServerLocation,
    options?: { protocol?: VpnProtocol }
  ): Promise<VpnStatusSnapshot>;
  disconnect(): Promise<VpnStatusSnapshot>;
  verifyExitIp(location: VpnServerLocation): Promise<TunnelVerificationResult>;
  checkServerHealth(location: VpnServerLocation): Promise<{
    healthy: boolean;
    latencyMs: number;
    status: ServerStatus;
  }>;
  getFastestAvailable(locations: VpnServerLocation[]): VpnServerLocation | null;
}
