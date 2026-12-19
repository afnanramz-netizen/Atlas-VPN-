import countriesTopology from 'world-atlas/countries-110m.json';
import { feature, mesh } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry, Position } from 'geojson';
import { COUNTRY_CATALOG } from '../data/countries';
import type { VpnServerLocation } from '../types/vpn';

export interface CountryGeoFeature {
  name: string;
  countryCode: string | null;
  geometry: Geometry;
  bbox: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
}

const NAME_TO_CODE: Record<string, string> = Object.fromEntries(
  COUNTRY_CATALOG.map((c) => [c.countryName.toLowerCase(), c.countryCode])
);

const ALIAS_TO_CODE: Record<string, string> = {
  'united states of america': 'US',
  'dem. rep. congo': 'CD',
  'dominican rep.': 'DO',
  'central african rep.': 'CF',
  congo: 'CG',
  'eq. guinea': 'GQ',
  eswatini: 'SZ',
  'solomon is.': 'SB',
  'bosnia and herz.': 'BA',
  macedonia: 'MK',
  's. sudan': 'SS',
  greenland: 'DK',
  'puerto rico': 'US',
  'new caledonia': 'FR',
  'falkland is.': 'GB',
  'n. cyprus': 'CY',
  'w. sahara': 'MA',
  somaliland: 'SO',
  kosovo: 'RS',
  taiwan: 'JP',
};

function computeBBox(geometry: Geometry): [number, number, number, number] {
  let minLng = 180;
  let minLat = 90;
  let maxLng = -180;
  let maxLat = -90;

  const scanRing = (ring: Position[]) => {
    for (const [lng, lat] of ring) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  };

  if (geometry.type === 'Polygon') {
    geometry.coordinates.forEach(scanRing);
  } else if (geometry.type === 'MultiPolygon') {
    geometry.coordinates.forEach((poly) => poly.forEach(scanRing));
  }

  return [minLng, minLat, maxLng, maxLat];
}

function pointInRing(lng: number, lat: number, ring: Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    // Skip antimeridian wrap segments (> 180 deg longitude jump)
    if (Math.abs(xi - xj) > 180) continue;

    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInPolygon(lng: number, lat: number, rings: Position[][]): boolean {
  if (rings.length === 0 || !pointInRing(lng, lat, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) {
    if (pointInRing(lng, lat, rings[i])) return false;
  }
  return true;
}

function pointInGeometry(lng: number, lat: number, geometry: Geometry): boolean {
  if (geometry.type === 'Polygon') {
    return pointInPolygon(lng, lat, geometry.coordinates);
  }
  if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      if (pointInPolygon(lng, lat, poly)) return true;
    }
  }
  return false;
}

const topology = countriesTopology as unknown as Topology<{
  countries: GeometryCollection<{ name?: string }>;
}>;

const geoFeatureCollection = feature(
  topology,
  topology.objects.countries
) as FeatureCollection<Geometry, { name?: string }>;

export const WORLD_COUNTRY_FEATURES: CountryGeoFeature[] = geoFeatureCollection.features.map(
  (f) => {
    const rawName = String(f.properties?.name || 'Unknown');
    const lower = rawName.toLowerCase();
    const countryCode = NAME_TO_CODE[lower] ?? ALIAS_TO_CODE[lower] ?? null;
    return {
      name: rawName,
      countryCode,
      geometry: f.geometry,
      bbox: computeBBox(f.geometry),
    };
  }
);

export const WORLD_BORDER_MULTILINESTRING = mesh(
  topology,
  topology.objects.countries
);

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findCountryFeatureAt(
  lat: number,
  lng: number
): CountryGeoFeature | null {
  for (const feat of WORLD_COUNTRY_FEATURES) {
    const [minLng, minLat, maxLng, maxLat] = feat.bbox;
    if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat) {
      continue;
    }
    if (pointInGeometry(lng, lat, feat.geometry)) {
      return feat;
    }
  }
  return null;
}

export function findLocationForCoordinates(
  lat: number,
  lng: number,
  allLocations: VpnServerLocation[]
): {
  location: VpnServerLocation;
  matchedCountryName: string;
} {
  const countryFeat = findCountryFeatureAt(lat, lng);

  // 1. If the user clicked inside a specific country, pick the closest server inside that country
  if (countryFeat?.countryCode) {
    const inCountry = allLocations.filter(
      (loc) => loc.countryCode === countryFeat.countryCode
    );
    if (inCountry.length > 0) {
      let best = inCountry[0];
      let bestDist = haversineDistanceKm(lat, lng, best.lat, best.lng);
      for (let i = 1; i < inCountry.length; i++) {
        const d = haversineDistanceKm(lat, lng, inCountry[i].lat, inCountry[i].lng);
        if (d < bestDist) {
          bestDist = d;
          best = inCountry[i];
        }
      }
      return {
        location: best,
        matchedCountryName: best.countryName,
      };
    }
  }

  // 2. Otherwise (oceans, seas, micro-territories), connect to the nearest regional server by great-circle distance
  let nearest = allLocations[0];
  let minDist = haversineDistanceKm(lat, lng, nearest.lat, nearest.lng);
  for (let i = 1; i < allLocations.length; i++) {
    const d = haversineDistanceKm(lat, lng, allLocations[i].lat, allLocations[i].lng);
    if (d < minDist) {
      minDist = d;
      nearest = allLocations[i];
    }
  }

  return {
    location: nearest,
    matchedCountryName: countryFeat?.name ?? nearest.countryName,
  };
}
