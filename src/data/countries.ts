import type {
  CountryCatalogEntry,
  LocationHostingType,
  RegionName,
  VpnServerLocation,
} from '../types/vpn';

interface RawCitySpec {
  cityName: string;
  stateOrProvince?: string;
  hostingType?: LocationHostingType;
  hostedInCountry?: string;
  latencyOffset?: number;
  lat?: number;
  lng?: number;
}

interface RawCountrySpec {
  code: string;
  name: string;
  region: RegionName;
  hostingType: LocationHostingType;
  hostedInCountry?: string;
  baseLatencyMs: number;
  lat: number;
  lng: number;
  cities: Array<string | RawCitySpec>;
}

function isoToFlag(code: string): string {
  const upper = code.toUpperCase();
  if (upper.length !== 2) return '🏳️';
  return String.fromCodePoint(
    0x1f1e6 + upper.charCodeAt(0) - 65,
    0x1f1e6 + upper.charCodeAt(1) - 65
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function generateGatewayIp(seedIndex: number): string {
  const prefixes = ['198.51.100', '203.0.113', '192.0.2'];
  const prefix = prefixes[seedIndex % prefixes.length];
  const octet = ((seedIndex * 37 + 11) % 240) + 10;
  return `${prefix}.${octet}`;
}

function generateTunnelIp(seedIndex: number): string {
  const third = Math.floor(seedIndex / 200) + 10;
  const fourth = (seedIndex % 200) + 2;
  return `10.8.${third}.${fourth}`;
}

const RAW_COUNTRIES: RawCountrySpec[] = [
  // ================= NORTH AMERICA (10) =================
  {
    code: 'US',
    name: 'United States',
    region: 'North America',
    hostingType: 'Physical',
    baseLatencyMs: 16,
    lat: 39.8,
    lng: -98.6,
    cities: [
      { cityName: 'New York', stateOrProvince: 'New York', latencyOffset: 0, lat: 40.71, lng: -74.01 },
      { cityName: 'Los Angeles', stateOrProvince: 'California', latencyOffset: 14, lat: 34.05, lng: -118.24 },
      { cityName: 'Dallas', stateOrProvince: 'Texas', latencyOffset: 8, lat: 32.78, lng: -96.8 },
      { cityName: 'Miami', stateOrProvince: 'Florida', latencyOffset: 12, lat: 25.76, lng: -80.19 },
      { cityName: 'Chicago', stateOrProvince: 'Illinois', latencyOffset: 6, lat: 41.88, lng: -87.63 },
    ],
  },
  {
    code: 'CA',
    name: 'Canada',
    region: 'North America',
    hostingType: 'Physical',
    baseLatencyMs: 22,
    lat: 45.4,
    lng: -75.7,
    cities: [
      { cityName: 'Toronto', stateOrProvince: 'Ontario', latencyOffset: 0, lat: 43.65, lng: -79.38 },
      { cityName: 'Vancouver', stateOrProvince: 'British Columbia', latencyOffset: 16, lat: 49.28, lng: -123.12 },
      { cityName: 'Montreal', stateOrProvince: 'Quebec', latencyOffset: 4, lat: 45.5, lng: -73.57 },
      { cityName: 'Calgary', stateOrProvince: 'Alberta', latencyOffset: 14, lat: 51.04, lng: -114.07 },
      { cityName: 'Halifax', stateOrProvince: 'Nova Scotia', latencyOffset: 18, lat: 44.65, lng: -63.57 },
    ],
  },
  {
    code: 'MX',
    name: 'Mexico',
    region: 'North America',
    hostingType: 'Physical',
    baseLatencyMs: 42,
    lat: 19.43,
    lng: -99.13,
    cities: [
      { cityName: 'Mexico City', stateOrProvince: 'CDMX', lat: 19.43, lng: -99.13 },
      { cityName: 'Monterrey', stateOrProvince: 'Nuevo León', latencyOffset: -4, lat: 25.69, lng: -100.32 },
      { cityName: 'Guadalajara', stateOrProvince: 'Jalisco', latencyOffset: 3, lat: 20.66, lng: -103.35 },
      { cityName: 'Querétaro', stateOrProvince: 'Querétaro', latencyOffset: 5, lat: 20.59, lng: -100.39 },
    ],
  },
  {
    code: 'CR',
    name: 'Costa Rica',
    region: 'North America',
    hostingType: 'Virtual',
    hostedInCountry: 'United States',
    baseLatencyMs: 54,
    lat: 9.93,
    lng: -84.09,
    cities: ['San José', 'Alajuela'],
  },
  {
    code: 'PA',
    name: 'Panama',
    region: 'North America',
    hostingType: 'Physical',
    baseLatencyMs: 50,
    lat: 8.98,
    lng: -79.52,
    cities: ['Panama City', 'Colón'],
  },
  {
    code: 'GT',
    name: 'Guatemala',
    region: 'North America',
    hostingType: 'Virtual',
    hostedInCountry: 'United States',
    baseLatencyMs: 58,
    lat: 14.63,
    lng: -90.51,
    cities: ['Guatemala City', 'Quetzaltenango'],
  },
  {
    code: 'HN',
    name: 'Honduras',
    region: 'North America',
    hostingType: 'Virtual',
    hostedInCountry: 'United States',
    baseLatencyMs: 62,
    lat: 14.07,
    lng: -87.19,
    cities: ['Tegucigalpa', 'San Pedro Sula'],
  },
  {
    code: 'SV',
    name: 'El Salvador',
    region: 'North America',
    hostingType: 'Virtual',
    hostedInCountry: 'United States',
    baseLatencyMs: 60,
    lat: 13.69,
    lng: -89.22,
    cities: ['San Salvador'],
  },
  {
    code: 'NI',
    name: 'Nicaragua',
    region: 'North America',
    hostingType: 'Virtual',
    hostedInCountry: 'Panama',
    baseLatencyMs: 66,
    lat: 12.11,
    lng: -86.24,
    cities: ['Managua'],
  },
  {
    code: 'BZ',
    name: 'Belize',
    region: 'North America',
    hostingType: 'Virtual',
    hostedInCountry: 'United States',
    baseLatencyMs: 64,
    lat: 17.5,
    lng: -88.19,
    cities: ['Belize City'],
  },

  // ================= SOUTH AMERICA (12) =================
  {
    code: 'BR',
    name: 'Brazil',
    region: 'South America',
    hostingType: 'Physical',
    baseLatencyMs: 108,
    lat: -23.55,
    lng: -46.63,
    cities: [
      { cityName: 'São Paulo', stateOrProvince: 'São Paulo', lat: -23.55, lng: -46.63 },
      { cityName: 'Rio de Janeiro', stateOrProvince: 'Rio de Janeiro', latencyOffset: 6, lat: -22.91, lng: -43.17 },
      { cityName: 'Fortaleza', stateOrProvince: 'Ceará', latencyOffset: -10, lat: -3.73, lng: -38.52 },
      { cityName: 'Brasília', stateOrProvince: 'Distrito Federal', latencyOffset: 10, lat: -15.79, lng: -47.88 },
      { cityName: 'Curitiba', stateOrProvince: 'Paraná', latencyOffset: 12, lat: -25.43, lng: -49.27 },
    ],
  },
  {
    code: 'AR',
    name: 'Argentina',
    region: 'South America',
    hostingType: 'Physical',
    baseLatencyMs: 128,
    lat: -34.6,
    lng: -58.38,
    cities: [
      { cityName: 'Buenos Aires', lat: -34.6, lng: -58.38 },
      { cityName: 'Córdoba', latencyOffset: 8, lat: -31.42, lng: -64.18 },
      { cityName: 'Mendoza', latencyOffset: 12, lat: -32.89, lng: -68.85 },
    ],
  },
  {
    code: 'CL',
    name: 'Chile',
    region: 'South America',
    hostingType: 'Physical',
    baseLatencyMs: 118,
    lat: -33.45,
    lng: -70.67,
    cities: [
      { cityName: 'Santiago', lat: -33.45, lng: -70.67 },
      { cityName: 'Valparaíso', latencyOffset: 4, lat: -33.05, lng: -71.61 },
      { cityName: 'Concepción', latencyOffset: 10, lat: -36.82, lng: -73.04 },
    ],
  },
  {
    code: 'CO',
    name: 'Colombia',
    region: 'South America',
    hostingType: 'Physical',
    baseLatencyMs: 70,
    lat: 4.71,
    lng: -74.07,
    cities: [
      { cityName: 'Bogotá', lat: 4.71, lng: -74.07 },
      { cityName: 'Medellín', latencyOffset: 5, lat: 6.24, lng: -75.58 },
      { cityName: 'Barranquilla', latencyOffset: -3, lat: 10.96, lng: -74.8 },
    ],
  },
  {
    code: 'PE',
    name: 'Peru',
    region: 'South America',
    hostingType: 'Physical',
    baseLatencyMs: 92,
    lat: -12.05,
    lng: -77.04,
    cities: ['Lima', 'Arequipa'],
  },
  {
    code: 'EC',
    name: 'Ecuador',
    region: 'South America',
    hostingType: 'Virtual',
    hostedInCountry: 'Colombia',
    baseLatencyMs: 84,
    lat: -0.18,
    lng: -78.47,
    cities: ['Quito', 'Guayaquil'],
  },
  {
    code: 'UY',
    name: 'Uruguay',
    region: 'South America',
    hostingType: 'Virtual',
    hostedInCountry: 'Brazil',
    baseLatencyMs: 122,
    lat: -34.9,
    lng: -56.16,
    cities: ['Montevideo'],
  },
  {
    code: 'PY',
    name: 'Paraguay',
    region: 'South America',
    hostingType: 'Virtual',
    hostedInCountry: 'Brazil',
    baseLatencyMs: 126,
    lat: -25.26,
    lng: -57.58,
    cities: ['Asunción'],
  },
  {
    code: 'BO',
    name: 'Bolivia',
    region: 'South America',
    hostingType: 'Virtual',
    hostedInCountry: 'Chile',
    baseLatencyMs: 132,
    lat: -16.5,
    lng: -68.15,
    cities: ['La Paz', 'Santa Cruz de la Sierra'],
  },
  {
    code: 'VE',
    name: 'Venezuela',
    region: 'South America',
    hostingType: 'Virtual',
    hostedInCountry: 'Colombia',
    baseLatencyMs: 90,
    lat: 10.48,
    lng: -66.9,
    cities: ['Caracas', 'Valencia'],
  },
  {
    code: 'GY',
    name: 'Guyana',
    region: 'South America',
    hostingType: 'Virtual',
    hostedInCountry: 'United States',
    baseLatencyMs: 88,
    lat: 6.8,
    lng: -58.16,
    cities: ['Georgetown'],
  },
  {
    code: 'SR',
    name: 'Suriname',
    region: 'South America',
    hostingType: 'Virtual',
    hostedInCountry: 'Brazil',
    baseLatencyMs: 102,
    lat: 5.85,
    lng: -55.2,
    cities: ['Paramaribo'],
  },

  // ================= EUROPE (45) =================
  {
    code: 'GB',
    name: 'United Kingdom',
    region: 'Europe',
    hostingType: 'Physical',
    baseLatencyMs: 68,
    lat: 51.51,
    lng: -0.13,
    cities: [
      { cityName: 'London', lat: 51.51, lng: -0.13 },
      { cityName: 'Manchester', latencyOffset: 5, lat: 53.48, lng: -2.24 },
      { cityName: 'Edinburgh', latencyOffset: 9, lat: 55.95, lng: -3.19 },
      { cityName: 'Glasgow', latencyOffset: 10, lat: 55.86, lng: -4.25 },
    ],
  },
  {
    code: 'DE',
    name: 'Germany',
    region: 'Europe',
    hostingType: 'Physical',
    baseLatencyMs: 80,
    lat: 50.11,
    lng: 8.68,
    cities: [
      { cityName: 'Frankfurt', lat: 50.11, lng: 8.68 },
      { cityName: 'Berlin', latencyOffset: 7, lat: 52.52, lng: 13.4 },
      { cityName: 'Munich', latencyOffset: 6, lat: 48.14, lng: 11.58 },
      { cityName: 'Hamburg', latencyOffset: 5, lat: 53.55, lng: 9.99 },
      { cityName: 'Düsseldorf', latencyOffset: 3, lat: 51.23, lng: 6.77 },
    ],
  },
  {
    code: 'FR',
    name: 'France',
    region: 'Europe',
    hostingType: 'Physical',
    baseLatencyMs: 74,
    lat: 48.86,
    lng: 2.35,
    cities: [
      { cityName: 'Paris', lat: 48.86, lng: 2.35 },
      { cityName: 'Marseille', latencyOffset: 8, lat: 43.3, lng: 5.37 },
      { cityName: 'Lyon', latencyOffset: 6, lat: 45.76, lng: 4.84 },
      { cityName: 'Strasbourg', latencyOffset: 8, lat: 48.57, lng: 7.75 },
    ],
  },
  {
    code: 'NL',
    name: 'Netherlands',
    region: 'Europe',
    hostingType: 'Physical',
    baseLatencyMs: 72,
    lat: 52.37,
    lng: 4.9,
    cities: [
      { cityName: 'Amsterdam', lat: 52.37, lng: 4.9 },
      { cityName: 'Rotterdam', latencyOffset: 3, lat: 51.92, lng: 4.48 },
      { cityName: 'The Hague', latencyOffset: 4, lat: 52.07, lng: 4.3 },
    ],
  },
  {
    code: 'CH',
    name: 'Switzerland',
    region: 'Europe',
    hostingType: 'Physical',
    baseLatencyMs: 82,
    lat: 47.37,
    lng: 8.54,
    cities: [
      { cityName: 'Zurich', lat: 47.37, lng: 8.54 },
      { cityName: 'Geneva', latencyOffset: 4, lat: 46.2, lng: 6.14 },
      { cityName: 'Basel', latencyOffset: 3, lat: 47.56, lng: 7.59 },
    ],
  },
  {
    code: 'ES',
    name: 'Spain',
    region: 'Europe',
    hostingType: 'Physical',
    baseLatencyMs: 84,
    lat: 40.42,
    lng: -3.7,
    cities: [
      { cityName: 'Madrid', lat: 40.42, lng: -3.7 },
      { cityName: 'Barcelona', latencyOffset: 4, lat: 41.39, lng: 2.17 },
      { cityName: 'Valencia', latencyOffset: 6, lat: 39.47, lng: -0.38 },
      { cityName: 'Bilbao', latencyOffset: 8, lat: 43.26, lng: -2.93 },
    ],
  },
  {
    code: 'IT',
    name: 'Italy',
    region: 'Europe',
    hostingType: 'Physical',
    baseLatencyMs: 88,
    lat: 45.46,
    lng: 9.19,
    cities: [
      { cityName: 'Milan', lat: 45.46, lng: 9.19 },
      { cityName: 'Rome', latencyOffset: 6, lat: 41.9, lng: 12.5 },
      { cityName: 'Palermo', latencyOffset: 12, lat: 38.12, lng: 13.36 },
      { cityName: 'Turin', latencyOffset: 4, lat: 45.07, lng: 7.69 },
    ],
  },
  {
    code: 'SE',
    name: 'Sweden',
    region: 'Europe',
    hostingType: 'Physical',
    baseLatencyMs: 90,
    lat: 59.33,
    lng: 18.07,
    cities: ['Stockholm', 'Gothenburg', 'Malmö'],
  },
  { code: 'NO', name: 'Norway', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 92, lat: 59.91, lng: 10.75, cities: ['Oslo', 'Bergen'] },
  { code: 'DK', name: 'Denmark', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 86, lat: 55.68, lng: 12.57, cities: ['Copenhagen', 'Aarhus'] },
  { code: 'FI', name: 'Finland', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 94, lat: 60.17, lng: 24.94, cities: ['Helsinki', 'Tampere'] },
  { code: 'IS', name: 'Iceland', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 78, lat: 64.15, lng: -21.94, cities: ['Reykjavík'] },
  { code: 'IE', name: 'Ireland', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 66, lat: 53.35, lng: -6.26, cities: ['Dublin', 'Cork'] },
  { code: 'PT', name: 'Portugal', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 80, lat: 38.72, lng: -9.14, cities: ['Lisbon', 'Porto'] },
  { code: 'BE', name: 'Belgium', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 75, lat: 50.85, lng: 4.35, cities: ['Brussels', 'Antwerp'] },
  { code: 'AT', name: 'Austria', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 85, lat: 48.21, lng: 16.37, cities: ['Vienna', 'Graz'] },
  { code: 'PL', name: 'Poland', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 91, lat: 52.23, lng: 21.01, cities: ['Warsaw', 'Kraków', 'Gdańsk'] },
  { code: 'CZ', name: 'Czechia', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 87, lat: 50.08, lng: 14.44, cities: ['Prague', 'Brno'] },
  { code: 'GR', name: 'Greece', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 104, lat: 37.98, lng: 23.73, cities: ['Athens', 'Thessaloniki'] },
  { code: 'RO', name: 'Romania', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 98, lat: 44.43, lng: 26.1, cities: ['Bucharest', 'Cluj-Napoca'] },
  { code: 'HU', name: 'Hungary', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 94, lat: 47.5, lng: 19.04, cities: ['Budapest'] },
  { code: 'BG', name: 'Bulgaria', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 102, lat: 42.7, lng: 23.32, cities: ['Sofia', 'Varna'] },
  { code: 'HR', name: 'Croatia', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 96, lat: 45.81, lng: 15.98, cities: ['Zagreb', 'Split'] },
  { code: 'RS', name: 'Serbia', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 100, lat: 44.79, lng: 20.45, cities: ['Belgrade', 'Novi Sad'] },
  { code: 'SK', name: 'Slovakia', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 89, lat: 48.15, lng: 17.11, cities: ['Bratislava'] },
  { code: 'SI', name: 'Slovenia', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 92, lat: 46.06, lng: 14.51, cities: ['Ljubljana'] },
  { code: 'EE', name: 'Estonia', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 96, lat: 59.44, lng: 24.75, cities: ['Tallinn'] },
  { code: 'LV', name: 'Latvia', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 98, lat: 56.95, lng: 24.11, cities: ['Riga'] },
  { code: 'LT', name: 'Lithuania', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 97, lat: 54.69, lng: 25.28, cities: ['Vilnius', 'Kaunas'] },
  { code: 'UA', name: 'Ukraine', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Poland', baseLatencyMs: 104, lat: 50.45, lng: 30.52, cities: ['Kyiv', 'Lviv'] },
  { code: 'LU', name: 'Luxembourg', region: 'Europe', hostingType: 'Physical', baseLatencyMs: 77, lat: 49.61, lng: 6.13, cities: ['Luxembourg City'] },
  { code: 'MT', name: 'Malta', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Italy', baseLatencyMs: 99, lat: 35.9, lng: 14.51, cities: ['Valletta'] },
  { code: 'CY', name: 'Cyprus', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Greece', baseLatencyMs: 112, lat: 35.19, lng: 33.38, cities: ['Nicosia', 'Limassol'] },
  { code: 'AL', name: 'Albania', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Greece', baseLatencyMs: 106, lat: 41.33, lng: 19.82, cities: ['Tirana'] },
  { code: 'MK', name: 'North Macedonia', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Bulgaria', baseLatencyMs: 108, lat: 41.99, lng: 21.43, cities: ['Skopje'] },
  { code: 'BA', name: 'Bosnia and Herzegovina', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Croatia', baseLatencyMs: 103, lat: 43.86, lng: 18.41, cities: ['Sarajevo'] },
  { code: 'ME', name: 'Montenegro', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Serbia', baseLatencyMs: 109, lat: 42.44, lng: 19.26, cities: ['Podgorica'] },
  { code: 'MD', name: 'Moldova', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Romania', baseLatencyMs: 105, lat: 47.01, lng: 28.86, cities: ['Chișinău'] },
  { code: 'BY', name: 'Belarus', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Lithuania', baseLatencyMs: 112, lat: 53.9, lng: 27.56, cities: ['Minsk'] },
  { code: 'RU', name: 'Russia', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Finland', baseLatencyMs: 116, lat: 55.76, lng: 37.62, cities: ['Moscow', 'Saint Petersburg'] },
  { code: 'AD', name: 'Andorra', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Spain', baseLatencyMs: 87, lat: 42.51, lng: 1.52, cities: ['Andorra la Vella'] },
  { code: 'MC', name: 'Monaco', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 81, lat: 43.74, lng: 7.42, cities: ['Monte Carlo'] },
  { code: 'LI', name: 'Liechtenstein', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Switzerland', baseLatencyMs: 84, lat: 47.14, lng: 9.52, cities: ['Vaduz'] },
  { code: 'SM', name: 'San Marino', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Italy', baseLatencyMs: 93, lat: 43.94, lng: 12.46, cities: ['San Marino'] },
  { code: 'VA', name: 'Vatican City', region: 'Europe', hostingType: 'Virtual', hostedInCountry: 'Italy', baseLatencyMs: 94, lat: 41.9, lng: 12.45, cities: ['Vatican City'] },

  // ================= ASIA-PACIFIC (32) =================
  {
    code: 'JP',
    name: 'Japan',
    region: 'Asia-Pacific',
    hostingType: 'Physical',
    baseLatencyMs: 98,
    lat: 35.68,
    lng: 139.69,
    cities: [
      { cityName: 'Tokyo', lat: 35.68, lng: 139.69 },
      { cityName: 'Osaka', latencyOffset: 6, lat: 34.69, lng: 135.5 },
      { cityName: 'Fukuoka', latencyOffset: 10, lat: 33.59, lng: 130.4 },
      { cityName: 'Sapporo', latencyOffset: 12, lat: 43.06, lng: 141.35 },
    ],
  },
  { code: 'SG', name: 'Singapore', region: 'Asia-Pacific', hostingType: 'Physical', baseLatencyMs: 130, lat: 1.35, lng: 103.82, cities: ['Singapore'] },
  {
    code: 'KR',
    name: 'South Korea',
    region: 'Asia-Pacific',
    hostingType: 'Physical',
    baseLatencyMs: 110,
    lat: 37.57,
    lng: 126.98,
    cities: [
      { cityName: 'Seoul', lat: 37.57, lng: 126.98 },
      { cityName: 'Busan', latencyOffset: 5, lat: 35.18, lng: 129.08 },
    ],
  },
  {
    code: 'IN',
    name: 'India',
    region: 'Asia-Pacific',
    hostingType: 'Virtual',
    hostedInCountry: 'Singapore',
    baseLatencyMs: 142,
    lat: 19.08,
    lng: 72.88,
    cities: [
      { cityName: 'Mumbai', stateOrProvince: 'Maharashtra', lat: 19.08, lng: 72.88 },
      { cityName: 'Bengaluru', stateOrProvince: 'Karnataka', latencyOffset: 4, lat: 12.97, lng: 77.59 },
      { cityName: 'New Delhi', stateOrProvince: 'Delhi', latencyOffset: 8, lat: 28.61, lng: 77.21 },
      { cityName: 'Chennai', stateOrProvince: 'Tamil Nadu', latencyOffset: 6, lat: 13.08, lng: 80.27 },
    ],
  },
  { code: 'ID', name: 'Indonesia', region: 'Asia-Pacific', hostingType: 'Physical', baseLatencyMs: 138, lat: -6.21, lng: 106.85, cities: ['Jakarta', 'Surabaya', 'Denpasar'] },
  { code: 'TH', name: 'Thailand', region: 'Asia-Pacific', hostingType: 'Physical', baseLatencyMs: 134, lat: 13.76, lng: 100.5, cities: ['Bangkok', 'Chiang Mai'] },
  { code: 'MY', name: 'Malaysia', region: 'Asia-Pacific', hostingType: 'Physical', baseLatencyMs: 132, lat: 3.14, lng: 101.69, cities: ['Kuala Lumpur', 'Johor Bahru'] },
  { code: 'VN', name: 'Vietnam', region: 'Asia-Pacific', hostingType: 'Physical', baseLatencyMs: 136, lat: 10.82, lng: 106.63, cities: ['Ho Chi Minh City', 'Hanoi'] },
  { code: 'PH', name: 'Philippines', region: 'Asia-Pacific', hostingType: 'Physical', baseLatencyMs: 128, lat: 14.6, lng: 120.98, cities: ['Manila', 'Cebu City'] },
  { code: 'CN', name: 'China', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Singapore', baseLatencyMs: 152, lat: 31.23, lng: 121.47, cities: ['Shanghai', 'Beijing', 'Shenzhen'] },
  { code: 'PK', name: 'Pakistan', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'United Arab Emirates', baseLatencyMs: 148, lat: 24.86, lng: 67.0, cities: ['Karachi', 'Lahore', 'Islamabad'] },
  { code: 'BD', name: 'Bangladesh', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Singapore', baseLatencyMs: 150, lat: 23.81, lng: 90.41, cities: ['Dhaka', 'Chattogram'] },
  { code: 'LK', name: 'Sri Lanka', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Singapore', baseLatencyMs: 146, lat: 6.93, lng: 79.86, cities: ['Colombo'] },
  { code: 'NP', name: 'Nepal', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Singapore', baseLatencyMs: 154, lat: 27.72, lng: 85.32, cities: ['Kathmandu'] },
  { code: 'BT', name: 'Bhutan', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Singapore', baseLatencyMs: 158, lat: 27.47, lng: 89.64, cities: ['Thimphu'] },
  { code: 'MV', name: 'Maldives', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Singapore', baseLatencyMs: 152, lat: 4.18, lng: 73.51, cities: ['Malé'] },
  { code: 'KH', name: 'Cambodia', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Singapore', baseLatencyMs: 142, lat: 11.56, lng: 104.92, cities: ['Phnom Penh'] },
  { code: 'LA', name: 'Laos', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Thailand', baseLatencyMs: 144, lat: 17.97, lng: 102.63, cities: ['Vientiane'] },
  { code: 'MM', name: 'Myanmar', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Singapore', baseLatencyMs: 149, lat: 16.84, lng: 96.17, cities: ['Yangon'] },
  { code: 'BN', name: 'Brunei', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Singapore', baseLatencyMs: 140, lat: 4.9, lng: 114.94, cities: ['Bandar Seri Begawan'] },
  { code: 'TL', name: 'Timor-Leste', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Indonesia', baseLatencyMs: 156, lat: -8.56, lng: 125.56, cities: ['Dili'] },
  { code: 'MN', name: 'Mongolia', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Japan', baseLatencyMs: 141, lat: 47.92, lng: 106.92, cities: ['Ulaanbaatar'] },
  { code: 'KZ', name: 'Kazakhstan', region: 'Asia-Pacific', hostingType: 'Physical', baseLatencyMs: 132, lat: 43.24, lng: 76.89, cities: ['Almaty', 'Astana'] },
  { code: 'UZ', name: 'Uzbekistan', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Kazakhstan', baseLatencyMs: 138, lat: 41.3, lng: 69.24, cities: ['Tashkent'] },
  { code: 'KG', name: 'Kyrgyzstan', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Kazakhstan', baseLatencyMs: 142, lat: 42.87, lng: 74.59, cities: ['Bishkek'] },
  { code: 'TJ', name: 'Tajikistan', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Kazakhstan', baseLatencyMs: 146, lat: 38.56, lng: 68.79, cities: ['Dushanbe'] },
  { code: 'TM', name: 'Turkmenistan', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Turkey', baseLatencyMs: 150, lat: 37.96, lng: 58.33, cities: ['Ashgabat'] },
  { code: 'AF', name: 'Afghanistan', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'United Arab Emirates', baseLatencyMs: 158, lat: 34.56, lng: 69.21, cities: ['Kabul'] },
  { code: 'GE', name: 'Georgia', region: 'Asia-Pacific', hostingType: 'Physical', baseLatencyMs: 120, lat: 41.72, lng: 44.83, cities: ['Tbilisi', 'Batumi'] },
  { code: 'AM', name: 'Armenia', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Georgia', baseLatencyMs: 124, lat: 40.18, lng: 44.51, cities: ['Yerevan'] },
  { code: 'AZ', name: 'Azerbaijan', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'Turkey', baseLatencyMs: 126, lat: 40.41, lng: 49.87, cities: ['Baku'] },
  { code: 'KP', name: 'North Korea', region: 'Asia-Pacific', hostingType: 'Virtual', hostedInCountry: 'China', baseLatencyMs: 168, lat: 39.04, lng: 125.76, cities: ['Pyongyang'] },

  // ================= MIDDLE EAST & NORTH AFRICA (20) =================
  { code: 'AE', name: 'United Arab Emirates', region: 'Middle East & North Africa', hostingType: 'Physical', baseLatencyMs: 122, lat: 25.2, lng: 55.27, cities: ['Dubai', 'Abu Dhabi'] },
  { code: 'SA', name: 'Saudi Arabia', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'United Arab Emirates', baseLatencyMs: 128, lat: 24.71, lng: 46.68, cities: ['Riyadh', 'Jeddah'] },
  { code: 'QA', name: 'Qatar', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'United Arab Emirates', baseLatencyMs: 126, lat: 25.29, lng: 51.53, cities: ['Doha'] },
  { code: 'BH', name: 'Bahrain', region: 'Middle East & North Africa', hostingType: 'Physical', baseLatencyMs: 124, lat: 26.23, lng: 50.59, cities: ['Manama'] },
  { code: 'KW', name: 'Kuwait', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'Bahrain', baseLatencyMs: 129, lat: 29.38, lng: 47.98, cities: ['Kuwait City'] },
  { code: 'OM', name: 'Oman', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'United Arab Emirates', baseLatencyMs: 130, lat: 23.59, lng: 58.38, cities: ['Muscat'] },
  { code: 'IL', name: 'Israel', region: 'Middle East & North Africa', hostingType: 'Physical', baseLatencyMs: 112, lat: 32.09, lng: 34.78, cities: ['Tel Aviv', 'Haifa'] },
  { code: 'PS', name: 'Palestine', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'Jordan', baseLatencyMs: 120, lat: 31.9, lng: 35.2, cities: ['Ramallah'] },
  { code: 'JO', name: 'Jordan', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'Israel', baseLatencyMs: 118, lat: 31.95, lng: 35.91, cities: ['Amman'] },
  { code: 'LB', name: 'Lebanon', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'Cyprus', baseLatencyMs: 119, lat: 33.89, lng: 35.5, cities: ['Beirut'] },
  { code: 'TR', name: 'Turkey', region: 'Middle East & North Africa', hostingType: 'Physical', baseLatencyMs: 108, lat: 41.01, lng: 28.98, cities: ['Istanbul', 'Ankara', 'İzmir'] },
  { code: 'EG', name: 'Egypt', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'Italy', baseLatencyMs: 110, lat: 30.04, lng: 31.24, cities: ['Cairo', 'Alexandria'] },
  { code: 'MA', name: 'Morocco', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'Spain', baseLatencyMs: 92, lat: 33.57, lng: -7.59, cities: ['Casablanca', 'Rabat'] },
  { code: 'TN', name: 'Tunisia', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'Italy', baseLatencyMs: 100, lat: 36.81, lng: 10.18, cities: ['Tunis'] },
  { code: 'DZ', name: 'Algeria', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 96, lat: 36.75, lng: 3.06, cities: ['Algiers', 'Oran'] },
  { code: 'LY', name: 'Libya', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'Italy', baseLatencyMs: 113, lat: 32.89, lng: 13.19, cities: ['Tripoli'] },
  { code: 'IQ', name: 'Iraq', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'Turkey', baseLatencyMs: 132, lat: 33.31, lng: 44.36, cities: ['Baghdad', 'Erbil'] },
  { code: 'IR', name: 'Iran', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'United Arab Emirates', baseLatencyMs: 136, lat: 35.69, lng: 51.39, cities: ['Tehran'] },
  { code: 'SY', name: 'Syria', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'Turkey', baseLatencyMs: 135, lat: 33.51, lng: 36.28, cities: ['Damascus'] },
  { code: 'YE', name: 'Yemen', region: 'Middle East & North Africa', hostingType: 'Virtual', hostedInCountry: 'United Arab Emirates', baseLatencyMs: 148, lat: 15.37, lng: 44.19, cities: ['Sanaa'] },

  // ================= SUB-SAHARAN AFRICA (49) =================
  { code: 'ZA', name: 'South Africa', region: 'Sub-Saharan Africa', hostingType: 'Physical', baseLatencyMs: 158, lat: -26.2, lng: 28.05, cities: ['Johannesburg', 'Cape Town', 'Durban'] },
  { code: 'KE', name: 'Kenya', region: 'Sub-Saharan Africa', hostingType: 'Physical', baseLatencyMs: 148, lat: -1.29, lng: 36.82, cities: ['Nairobi', 'Mombasa'] },
  { code: 'NG', name: 'Nigeria', region: 'Sub-Saharan Africa', hostingType: 'Physical', baseLatencyMs: 140, lat: 6.52, lng: 3.38, cities: ['Lagos', 'Abuja'] },
  { code: 'GH', name: 'Ghana', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Nigeria', baseLatencyMs: 144, lat: 5.6, lng: -0.19, cities: ['Accra'] },
  { code: 'SN', name: 'Senegal', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 120, lat: 14.72, lng: -17.47, cities: ['Dakar'] },
  { code: 'CI', name: "Côte d'Ivoire", region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 130, lat: 5.36, lng: -4.01, cities: ['Abidjan'] },
  { code: 'ET', name: 'Ethiopia', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Kenya', baseLatencyMs: 154, lat: 9.03, lng: 38.74, cities: ['Addis Ababa'] },
  { code: 'TZ', name: 'Tanzania', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Kenya', baseLatencyMs: 152, lat: -6.79, lng: 39.21, cities: ['Dar es Salaam'] },
  { code: 'UG', name: 'Uganda', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Kenya', baseLatencyMs: 156, lat: 0.35, lng: 32.58, cities: ['Kampala'] },
  { code: 'RW', name: 'Rwanda', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Kenya', baseLatencyMs: 155, lat: -1.94, lng: 30.06, cities: ['Kigali'] },
  { code: 'AO', name: 'Angola', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 164, lat: -8.84, lng: 13.23, cities: ['Luanda'] },
  { code: 'MZ', name: 'Mozambique', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 162, lat: -25.97, lng: 32.57, cities: ['Maputo'] },
  { code: 'BW', name: 'Botswana', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 161, lat: -24.63, lng: 25.91, cities: ['Gaborone'] },
  { code: 'NA', name: 'Namibia', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 163, lat: -22.56, lng: 17.07, cities: ['Windhoek'] },
  { code: 'ZM', name: 'Zambia', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 166, lat: -15.39, lng: 28.32, cities: ['Lusaka'] },
  { code: 'ZW', name: 'Zimbabwe', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 165, lat: -17.83, lng: 31.05, cities: ['Harare'] },
  { code: 'MU', name: 'Mauritius', region: 'Sub-Saharan Africa', hostingType: 'Physical', baseLatencyMs: 168, lat: -20.16, lng: 57.5, cities: ['Port Louis'] },
  { code: 'MG', name: 'Madagascar', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Mauritius', baseLatencyMs: 172, lat: -18.88, lng: 47.51, cities: ['Antananarivo'] },
  { code: 'CM', name: 'Cameroon', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Nigeria', baseLatencyMs: 148, lat: 4.05, lng: 9.77, cities: ['Douala', 'Yaoundé'] },
  { code: 'CD', name: 'DR Congo', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 169, lat: -4.44, lng: 15.27, cities: ['Kinshasa'] },
  { code: 'CG', name: 'Republic of the Congo', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 170, lat: -4.27, lng: 15.24, cities: ['Brazzaville'] },
  { code: 'GA', name: 'Gabon', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 152, lat: 0.42, lng: 9.47, cities: ['Libreville'] },
  { code: 'BJ', name: 'Benin', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Nigeria', baseLatencyMs: 146, lat: 6.37, lng: 2.39, cities: ['Cotonou'] },
  { code: 'TG', name: 'Togo', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Nigeria', baseLatencyMs: 147, lat: 6.13, lng: 1.22, cities: ['Lomé'] },
  { code: 'BF', name: 'Burkina Faso', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 150, lat: 12.37, lng: -1.52, cities: ['Ouagadougou'] },
  { code: 'ML', name: 'Mali', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 149, lat: 12.64, lng: -8.0, cities: ['Bamako'] },
  { code: 'NE', name: 'Niger', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 156, lat: 13.51, lng: 2.13, cities: ['Niamey'] },
  { code: 'TD', name: 'Chad', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 160, lat: 12.13, lng: 15.06, cities: ["N'Djamena"] },
  { code: 'CF', name: 'Central African Republic', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 166, lat: 4.39, lng: 18.56, cities: ['Bangui'] },
  { code: 'MR', name: 'Mauritania', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Spain', baseLatencyMs: 132, lat: 18.07, lng: -15.96, cities: ['Nouakchott'] },
  { code: 'GM', name: 'Gambia', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 128, lat: 13.45, lng: -16.58, cities: ['Banjul'] },
  { code: 'GN', name: 'Guinea', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'France', baseLatencyMs: 140, lat: 9.64, lng: -13.58, cities: ['Conakry'] },
  { code: 'GW', name: 'Guinea-Bissau', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Portugal', baseLatencyMs: 137, lat: 11.86, lng: -15.6, cities: ['Bissau'] },
  { code: 'SL', name: 'Sierra Leone', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'United Kingdom', baseLatencyMs: 142, lat: 8.48, lng: -13.23, cities: ['Freetown'] },
  { code: 'LR', name: 'Liberia', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 148, lat: 6.3, lng: -10.8, cities: ['Monrovia'] },
  { code: 'CV', name: 'Cabo Verde', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Portugal', baseLatencyMs: 116, lat: 14.93, lng: -23.51, cities: ['Praia'] },
  { code: 'ST', name: 'São Tomé and Príncipe', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Portugal', baseLatencyMs: 146, lat: 0.34, lng: 6.73, cities: ['São Tomé'] },
  { code: 'GQ', name: 'Equatorial Guinea', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Spain', baseLatencyMs: 152, lat: 3.75, lng: 8.78, cities: ['Malabo'] },
  { code: 'SD', name: 'Sudan', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Egypt', baseLatencyMs: 158, lat: 15.5, lng: 32.56, cities: ['Khartoum'] },
  { code: 'SS', name: 'South Sudan', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Kenya', baseLatencyMs: 164, lat: 4.86, lng: 31.57, cities: ['Juba'] },
  { code: 'ER', name: 'Eritrea', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Kenya', baseLatencyMs: 168, lat: 15.32, lng: 38.93, cities: ['Asmara'] },
  { code: 'DJ', name: 'Djibouti', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'United Arab Emirates', baseLatencyMs: 146, lat: 11.57, lng: 43.15, cities: ['Djibouti City'] },
  { code: 'SO', name: 'Somalia', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Kenya', baseLatencyMs: 166, lat: 2.05, lng: 45.32, cities: ['Mogadishu'] },
  { code: 'BI', name: 'Burundi', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Kenya', baseLatencyMs: 162, lat: -3.43, lng: 29.93, cities: ['Gitega'] },
  { code: 'MW', name: 'Malawi', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 168, lat: -13.96, lng: 33.77, cities: ['Lilongwe'] },
  { code: 'LS', name: 'Lesotho', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 162, lat: -29.32, lng: 27.48, cities: ['Maseru'] },
  { code: 'SZ', name: 'Eswatini', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'South Africa', baseLatencyMs: 162, lat: -26.31, lng: 31.14, cities: ['Mbabane'] },
  { code: 'KM', name: 'Comoros', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Mauritius', baseLatencyMs: 174, lat: -11.7, lng: 43.26, cities: ['Moroni'] },
  { code: 'SC', name: 'Seychelles', region: 'Sub-Saharan Africa', hostingType: 'Virtual', hostedInCountry: 'Mauritius', baseLatencyMs: 170, lat: -4.62, lng: 55.45, cities: ['Victoria'] },

  // ================= CARIBBEAN & OCEANIA (27) =================
  {
    code: 'AU',
    name: 'Australia',
    region: 'Caribbean & Oceania',
    hostingType: 'Physical',
    baseLatencyMs: 124,
    lat: -33.87,
    lng: 151.21,
    cities: [
      { cityName: 'Sydney', stateOrProvince: 'New South Wales', lat: -33.87, lng: 151.21 },
      { cityName: 'Melbourne', stateOrProvince: 'Victoria', latencyOffset: 8, lat: -37.81, lng: 144.96 },
      { cityName: 'Brisbane', stateOrProvince: 'Queensland', latencyOffset: 6, lat: -27.47, lng: 153.03 },
      { cityName: 'Perth', stateOrProvince: 'Western Australia', latencyOffset: 22, lat: -31.95, lng: 115.86 },
      { cityName: 'Adelaide', stateOrProvince: 'South Australia', latencyOffset: 12, lat: -34.93, lng: 138.6 },
    ],
  },
  { code: 'NZ', name: 'New Zealand', region: 'Caribbean & Oceania', hostingType: 'Physical', baseLatencyMs: 130, lat: -36.85, lng: 174.76, cities: ['Auckland', 'Wellington', 'Christchurch'] },
  { code: 'FJ', name: 'Fiji', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'Australia', baseLatencyMs: 140, lat: -18.14, lng: 178.44, cities: ['Suva'] },
  { code: 'PG', name: 'Papua New Guinea', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'Australia', baseLatencyMs: 148, lat: -9.44, lng: 147.18, cities: ['Port Moresby'] },
  { code: 'WS', name: 'Samoa', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'New Zealand', baseLatencyMs: 150, lat: -13.85, lng: -171.76, cities: ['Apia'] },
  { code: 'TO', name: 'Tonga', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'New Zealand', baseLatencyMs: 152, lat: -21.14, lng: -175.2, cities: ["Nuku'alofa"] },
  { code: 'VU', name: 'Vanuatu', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'Australia', baseLatencyMs: 146, lat: -17.73, lng: 168.32, cities: ['Port Vila'] },
  { code: 'SB', name: 'Solomon Islands', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'Australia', baseLatencyMs: 150, lat: -9.43, lng: 159.95, cities: ['Honiara'] },
  { code: 'FM', name: 'Micronesia', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'Japan', baseLatencyMs: 144, lat: 6.92, lng: 158.16, cities: ['Palikir'] },
  { code: 'PW', name: 'Palau', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'Japan', baseLatencyMs: 141, lat: 7.5, lng: 134.62, cities: ['Ngerulmud'] },
  { code: 'MH', name: 'Marshall Islands', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 138, lat: 7.12, lng: 171.18, cities: ['Majuro'] },
  { code: 'KI', name: 'Kiribati', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'New Zealand', baseLatencyMs: 158, lat: 1.33, lng: 173.0, cities: ['Tarawa'] },
  { code: 'NR', name: 'Nauru', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'Australia', baseLatencyMs: 156, lat: -0.55, lng: 166.92, cities: ['Yaren'] },
  { code: 'TV', name: 'Tuvalu', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'Australia', baseLatencyMs: 160, lat: -8.52, lng: 179.2, cities: ['Funafuti'] },
  { code: 'BS', name: 'Bahamas', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 38, lat: 25.04, lng: -77.35, cities: ['Nassau'] },
  { code: 'JM', name: 'Jamaica', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 44, lat: 18.0, lng: -76.79, cities: ['Kingston', 'Montego Bay'] },
  { code: 'DO', name: 'Dominican Republic', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 48, lat: 18.49, lng: -69.93, cities: ['Santo Domingo', 'Santiago de los Caballeros'] },
  { code: 'CU', name: 'Cuba', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 52, lat: 23.11, lng: -82.37, cities: ['Havana'] },
  { code: 'HT', name: 'Haiti', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 50, lat: 18.59, lng: -72.31, cities: ['Port-au-Prince'] },
  { code: 'TT', name: 'Trinidad and Tobago', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 58, lat: 10.67, lng: -61.51, cities: ['Port of Spain'] },
  { code: 'BB', name: 'Barbados', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 56, lat: 13.1, lng: -59.61, cities: ['Bridgetown'] },
  { code: 'LC', name: 'Saint Lucia', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 59, lat: 14.01, lng: -60.99, cities: ['Castries'] },
  { code: 'GD', name: 'Grenada', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 60, lat: 12.05, lng: -61.75, cities: ["St. George's"] },
  { code: 'VC', name: 'Saint Vincent and the Grenadines', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 61, lat: 13.16, lng: -61.22, cities: ['Kingstown'] },
  { code: 'AG', name: 'Antigua and Barbuda', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 57, lat: 17.13, lng: -61.85, cities: ["St. John's"] },
  { code: 'DM', name: 'Dominica', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 58, lat: 15.3, lng: -61.39, cities: ['Roseau'] },
  { code: 'KN', name: 'Saint Kitts and Nevis', region: 'Caribbean & Oceania', hostingType: 'Virtual', hostedInCountry: 'United States', baseLatencyMs: 57, lat: 17.3, lng: -62.72, cities: ['Basseterre'] },
];

let globalNodeIndex = 0;

export const COUNTRY_CATALOG: CountryCatalogEntry[] = RAW_COUNTRIES.map((country) => {
  const flag = isoToFlag(country.code);
  const locations: VpnServerLocation[] = country.cities.slice(0, 5).map((rawCity, cityIdx) => {
    globalNodeIndex += 1;
    const spec: RawCitySpec =
      typeof rawCity === 'string' ? { cityName: rawCity } : rawCity;

    const hostingType = spec.hostingType ?? country.hostingType;
    const hostedInCountry =
      hostingType === 'Virtual'
        ? spec.hostedInCountry ?? country.hostedInCountry ?? 'United States'
        : undefined;

    const latency = Math.max(8, country.baseLatencyMs + (spec.latencyOffset ?? 0));
    const displayLabel = spec.stateOrProvince
      ? `${spec.cityName}, ${spec.stateOrProvince}`
      : spec.cityName;

    const loadPercent = 18 + ((globalNodeIndex * 11) % 42);
    const lat = spec.lat ?? country.lat + cityIdx * 0.45;
    const lng = spec.lng ?? country.lng + cityIdx * 0.65;

    return {
      id: `${country.code.toLowerCase()}-${slugify(spec.cityName)}`,
      countryCode: country.code,
      countryName: country.name,
      cityName: spec.cityName,
      stateOrProvince: spec.stateOrProvince,
      displayLabel,
      region: country.region,
      flag,
      lat,
      lng,
      status: 'Available',
      hostingType,
      hostedInCountry,
      latencyMs: latency,
      loadPercent,
      gatewayIp: generateGatewayIp(globalNodeIndex),
      tunnelIp: generateTunnelIp(globalNodeIndex),
      downloadMbps: 480 - (globalNodeIndex % 95),
      uploadMbps: 245 - (globalNodeIndex % 55),
    };
  });

  return {
    countryCode: country.code,
    countryName: country.name,
    flag,
    region: country.region,
    lat: country.lat,
    lng: country.lng,
    locations,
  };
});

export const ALL_LOCATIONS: VpnServerLocation[] = COUNTRY_CATALOG.flatMap(
  (country) => country.locations
);

export const LOCATION_BY_ID: Record<string, VpnServerLocation> = Object.fromEntries(
  ALL_LOCATIONS.map((loc) => [loc.id, loc])
);

export const DEFAULT_LOCATION_ID = 'us-new-york';

export const REGIONS: RegionName[] = [
  'North America',
  'South America',
  'Europe',
  'Asia-Pacific',
  'Middle East & North Africa',
  'Sub-Saharan Africa',
  'Caribbean & Oceania',
];

export const CATALOG_STATS = {
  totalCountries: COUNTRY_CATALOG.length,
  totalLocations: ALL_LOCATIONS.length,
  availableCount: ALL_LOCATIONS.length,
  physicalCount: ALL_LOCATIONS.filter((l) => l.hostingType === 'Physical').length,
  virtualCount: ALL_LOCATIONS.filter((l) => l.hostingType === 'Virtual').length,
};
