import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Heart,
  Power,
  Search,
  X,
  Zap,
} from 'lucide-react';
import {
  CATALOG_STATS,
  COUNTRY_CATALOG,
  REGIONS,
} from '../data/countries';
import type {
  CountryCatalogEntry,
  LocationHostingType,
  RegionName,
  VpnServerLocation,
} from '../types/vpn';
import { Button3D } from './ui3d';

interface LocationsViewProps {
  selectedLocationId: string;
  activeLocationId: string | null;
  isConnected: boolean;
  isBusy: boolean;
  favouriteIds: string[];
  fastestLocation: VpnServerLocation | null;
  onSelectLocation: (location: VpnServerLocation) => void;
  onConnectLocation: (location: VpnServerLocation) => void;
  onToggleFavourite: (locationId: string) => void;
  onSelectFastest: () => void;
}

export function LocationsView({
  selectedLocationId,
  activeLocationId,
  isConnected,
  isBusy,
  favouriteIds,
  fastestLocation,
  onSelectLocation,
  onConnectLocation,
  onToggleFavourite,
  onSelectFastest,
}: LocationsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'All' | RegionName>('All');
  const [hostingFilter, setHostingFilter] = useState<'All' | LocationHostingType>('All');
  const [expandedCountryCodes, setExpandedCountryCodes] = useState<Record<string, boolean>>({
    US: true,
  });

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCountries = useMemo(() => {
    const matches: Array<{
      country: CountryCatalogEntry;
      matchingLocations: VpnServerLocation[];
    }> = [];

    for (const country of COUNTRY_CATALOG) {
      if (regionFilter !== 'All' && country.region !== regionFilter) {
        continue;
      }

      const countryMatchesQuery =
        normalizedQuery.length === 0 ||
        country.countryName.toLowerCase().includes(normalizedQuery) ||
        country.countryCode.toLowerCase() === normalizedQuery;

      const matchingLocations = country.locations.filter((loc) => {
        if (hostingFilter !== 'All' && loc.hostingType !== hostingFilter) return false;
        if (normalizedQuery.length === 0 || countryMatchesQuery) return true;

        return (
          loc.cityName.toLowerCase().includes(normalizedQuery) ||
          (loc.stateOrProvince?.toLowerCase().includes(normalizedQuery) ?? false) ||
          loc.displayLabel.toLowerCase().includes(normalizedQuery) ||
          (loc.hostedInCountry?.toLowerCase().includes(normalizedQuery) ?? false)
        );
      });

      if (matchingLocations.length > 0) {
        matches.push({ country, matchingLocations });
      }
    }

    return matches;
  }, [regionFilter, hostingFilter, normalizedQuery]);

  const groupedByRegion = useMemo(() => {
    const groups = new Map<
      RegionName,
      Array<{ country: CountryCatalogEntry; matchingLocations: VpnServerLocation[] }>
    >();

    for (const region of REGIONS) {
      groups.set(region, []);
    }

    for (const item of filteredCountries) {
      const bucket = groups.get(item.country.region);
      if (bucket) {
        bucket.push(item);
      }
    }

    return Array.from(groups.entries()).filter(([, items]) => items.length > 0);
  }, [filteredCountries]);

  const toggleCountry = (code: string) => {
    setExpandedCountryCodes((prev) => ({
      ...prev,
      [code]: !prev[code],
    }));
  };

  const resetFilters = () => {
    setSearchQuery('');
    setRegionFilter('All');
    setHostingFilter('All');
  };

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-[#CBEAD7] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#071F15]">
            {CATALOG_STATS.totalCountries}-country server network
          </h1>
          <p className="mt-1 text-sm text-[#4B6B5C]">
            All {CATALOG_STATS.totalCountries} countries and {CATALOG_STATS.totalLocations} server locations are online and available.
          </p>
        </div>

        {fastestLocation && (
          <Button3D
            variant="neon"
            size="sm"
            onClick={onSelectFastest}
            disabled={isBusy}
            className="self-start lg:self-auto"
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Fastest available ({fastestLocation.cityName} · {fastestLocation.latencyMs} ms)
            </span>
          </Button3D>
        )}
      </div>

      {/* 3D Search & Region Filter Console */}
      <div className="rounded-2xl border border-[#CBEAD7] bg-white p-4 sm:p-5 space-y-4 atlas-3d-panel">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B6B5C]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search country, city, or state (e.g., Texas, Dallas, Tokyo, London)..."
              aria-label="Search countries, cities, or states"
              className="input-3d-well w-full rounded-xl border border-[#CBEAD7] bg-[#F7FCF9] py-2.5 pl-10 pr-10 text-sm text-[#071F15] placeholder:text-[#6B8C7B] focus:border-[#00C868] focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="btn-3d btn-3d-light absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#4B6B5C] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="hosting-filter" className="sr-only">
              Filter by physical or virtual hosting
            </label>
            <select
              id="hosting-filter"
              value={hostingFilter}
              onChange={(e) => setHostingFilter(e.target.value as 'All' | LocationHostingType)}
              className="btn-3d btn-3d-light rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#0B2218] focus:border-[#00C868] focus:outline-none cursor-pointer"
            >
              <option value="All">All server types</option>
              <option value="Physical">Physical servers</option>
              <option value="Virtual">Virtual servers</option>
            </select>
          </div>
        </div>

        {/* 3D Keycap Region Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter by world region"
          className="flex flex-wrap items-center gap-2"
        >
          <Button3D
            role="tab"
            aria-selected={regionFilter === 'All'}
            variant={regionFilter === 'All' ? 'dark' : 'light'}
            size="xs"
            onClick={() => setRegionFilter('All')}
          >
            All 195
          </Button3D>
          {REGIONS.map((region) => (
            <Button3D
              key={region}
              role="tab"
              aria-selected={regionFilter === region}
              variant={regionFilter === region ? 'dark' : 'light'}
              size="xs"
              onClick={() => setRegionFilter(region)}
            >
              {region}
            </Button3D>
          ))}
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between text-xs text-[#4B6B5C]">
        <span>
          Showing <strong className="text-[#071F15] tabular-nums">{filteredCountries.length}</strong>{' '}
          {filteredCountries.length === 1 ? 'country' : 'countries'} · All servers online
        </span>
        {(searchQuery || regionFilter !== 'All' || hostingFilter !== 'All') && (
          <Button3D
            variant="light"
            size="xs"
            onClick={resetFilters}
          >
            Reset filters
          </Button3D>
        )}
      </div>

      {/* Empty State */}
      {groupedByRegion.length === 0 ? (
        <div className="rounded-2xl border border-[#CBEAD7] bg-white p-10 text-center atlas-3d-panel">
          <p className="font-display text-lg font-semibold text-[#071F15]">
            No matching countries or cities
          </p>
          <p className="mt-1 text-sm text-[#4B6B5C]">
            Try clearing your search or switching region filters.
          </p>
          <Button3D
            variant="dark"
            size="sm"
            onClick={resetFilters}
            className="mt-4"
          >
            Show all 195 countries
          </Button3D>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedByRegion.map(([region, items]) => (
            <section key={region} aria-label={region} className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-[#CBEAD7] pb-2">
                <h2 className="font-display text-lg font-semibold text-[#071F15]">
                  {region}
                </h2>
                <span className="text-xs text-[#4B6B5C] tabular-nums">
                  {items.length} {items.length === 1 ? 'country' : 'countries'}
                </span>
              </div>

              <div className="divide-y divide-[#E3F3EA] rounded-2xl border border-[#CBEAD7] bg-white overflow-hidden atlas-3d-panel">
                {items.map(({ country, matchingLocations }) => {
                  const isExpanded =
                    normalizedQuery.length > 0 ||
                    Boolean(expandedCountryCodes[country.countryCode]);
                  const hasSelectedChild = matchingLocations.some(
                    (loc) => loc.id === selectedLocationId
                  );

                  return (
                    <div key={country.countryCode}>
                      <button
                        type="button"
                        onClick={() => toggleCountry(country.countryCode)}
                        aria-expanded={isExpanded}
                        className={`flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-all duration-150 hover:bg-[#F3FAF6] active:translate-y-[1px] active:bg-[#EAF8F0] cursor-pointer ${
                          hasSelectedChild ? 'bg-[#ECFDF5]' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-lg border transition-all shrink-0 ${
                              isExpanded
                                ? 'border-[#34D399] bg-[#D1FAE5] text-[#059669] shadow-[0_2px_0_#10B981]'
                                : 'border-[#CBEAD7] bg-[#F7FCF9] text-[#6B8C7B] shadow-[0_2px_0_#CBEAD7]'
                            }`}
                          >
                            {isExpanded ? (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </span>
                          <span className="text-xl shrink-0" aria-hidden="true">
                            {country.flag}
                          </span>
                          <span className="font-semibold text-sm text-[#071F15] truncate">
                            {country.countryName}
                          </span>
                        </div>

                        <span className="text-xs text-[#4B6B5C] tabular-nums shrink-0">
                          {matchingLocations.length}{' '}
                          {matchingLocations.length === 1 ? 'location' : 'locations'}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="border-t border-[#E3F3EA] bg-[#F9FDFB] divide-y divide-[#E8F5EE]">
                          {matchingLocations.map((loc) => {
                            const isFav = favouriteIds.includes(loc.id);
                            const isSelected = loc.id === selectedLocationId;
                            const isLiveActive = isConnected && activeLocationId === loc.id;

                            return (
                              <div
                                key={loc.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 sm:pl-14 hover:bg-[#EEF9F2] transition-colors"
                              >
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-semibold text-[#071F15]">
                                      {loc.displayLabel}
                                    </span>
                                    {isLiveActive && (
                                      <span className="text-xs font-semibold text-[#059669]">
                                        · Connected
                                      </span>
                                    )}
                                    {!isLiveActive && isSelected && (
                                      <span className="text-xs font-medium text-[#2B4A3C]">
                                        · Selected
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4B6B5C]">
                                    <span className="text-[#057A4B] font-medium">Available</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{loc.hostingType}</span>
                                    {loc.hostingType === 'Virtual' && loc.hostedInCountry && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span>Hosted in {loc.hostedInCountry}</span>
                                      </>
                                    )}
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">{loc.latencyMs} ms</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2.5 shrink-0">
                                  <Button3D
                                    variant={isFav ? 'emerald' : 'light'}
                                    size="icon"
                                    onClick={() => onToggleFavourite(loc.id)}
                                    aria-label={
                                      isFav
                                        ? `Remove ${loc.displayLabel} from favourites`
                                        : `Save ${loc.displayLabel} to favourites`
                                    }
                                    aria-pressed={isFav}
                                  >
                                    <Heart
                                      className={`h-4 w-4 ${isFav ? 'fill-[#059669] text-[#059669]' : ''}`}
                                      aria-hidden="true"
                                    />
                                  </Button3D>

                                  <Button3D
                                    variant={isSelected ? 'emerald' : 'light'}
                                    size="xs"
                                    onClick={() => onSelectLocation(loc)}
                                  >
                                    {isSelected ? 'Selected' : 'Select'}
                                  </Button3D>

                                  <Button3D
                                    variant={isLiveActive ? 'neon' : 'dark'}
                                    size="xs"
                                    onClick={() => onConnectLocation(loc)}
                                    disabled={isBusy}
                                  >
                                    <Power className="h-3 w-3" aria-hidden="true" />
                                    <span>{isLiveActive ? 'Connected' : 'Connect'}</span>
                                  </Button3D>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
