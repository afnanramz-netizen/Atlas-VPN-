import React from 'react';
import { ArrowRight, Heart, History, Power, Trash2 } from 'lucide-react';
import { LOCATION_BY_ID } from '../data/countries';
import type { VpnServerLocation } from '../types/vpn';
import { Button3D } from './ui3d';

interface SavedLocationsViewProps {
  mode: 'favourites' | 'recent';
  locationIds: string[];
  favouriteIds: string[];
  selectedLocationId: string;
  activeLocationId: string | null;
  isConnected: boolean;
  isBusy: boolean;
  onConnectLocation: (location: VpnServerLocation) => void;
  onSelectLocation: (location: VpnServerLocation) => void;
  onToggleFavourite: (locationId: string) => void;
  onClearRecent?: () => void;
  onBrowseLocations: () => void;
}

export function SavedLocationsView({
  mode,
  locationIds,
  favouriteIds,
  selectedLocationId,
  activeLocationId,
  isConnected,
  isBusy,
  onConnectLocation,
  onSelectLocation,
  onToggleFavourite,
  onClearRecent,
  onBrowseLocations,
}: SavedLocationsViewProps) {
  const locations = locationIds
    .map((id) => LOCATION_BY_ID[id])
    .filter((loc): loc is VpnServerLocation => Boolean(loc));

  const isFavourites = mode === 'favourites';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#CBEAD7] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#071F15]">
            {isFavourites ? 'Favourite locations' : 'Recent connections'}
          </h1>
          <p className="mt-1 text-sm text-[#4B6B5C]">
            {isFavourites
              ? 'Your saved cities and regions across the 195-country network.'
              : 'Most recently used endpoints for one-click reconnection.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!isFavourites && locations.length > 0 && onClearRecent && (
            <Button3D
              variant="danger"
              size="xs"
              onClick={onClearRecent}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear history</span>
            </Button3D>
          )}
          <Button3D
            variant="dark"
            size="sm"
            onClick={onBrowseLocations}
          >
            <span>Browse all 195 countries</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button3D>
        </div>
      </div>

      {locations.length === 0 ? (
        <div className="rounded-2xl border border-[#CBEAD7] bg-white p-10 text-center atlas-3d-panel">
          {isFavourites ? (
            <Heart className="mx-auto h-8 w-8 text-[#059669]/60" aria-hidden="true" />
          ) : (
            <History className="mx-auto h-8 w-8 text-[#059669]/60" aria-hidden="true" />
          )}
          <h2 className="mt-3 font-display text-lg font-semibold text-[#071F15]">
            {isFavourites ? 'No favourites saved yet' : 'No recent connections yet'}
          </h2>
          <p className="mt-1 text-sm text-[#4B6B5C] max-w-md mx-auto">
            {isFavourites
              ? 'Star any city in the 195-country catalog to pin it here for quick switching.'
              : 'Connect to any server from the Dashboard or Locations catalog and your recent history will appear here.'}
          </p>
          <Button3D
            variant="dark"
            size="sm"
            onClick={onBrowseLocations}
            className="mt-5"
          >
            Explore 195 countries
          </Button3D>
        </div>
      ) : (
        <div className="divide-y divide-[#E3F3EA] rounded-2xl border border-[#CBEAD7] bg-white overflow-hidden atlas-3d-panel">
          {locations.map((loc, index) => {
            const isFav = favouriteIds.includes(loc.id);
            const isActive = isConnected && activeLocationId === loc.id;
            const isSelected = loc.id === selectedLocationId;

            return (
              <div
                key={`${loc.id}-${index}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-[#F3FAF6] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="text-2xl shrink-0" aria-hidden="true">
                    {loc.flag}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#071F15]">
                        {loc.displayLabel}, {loc.countryName}
                      </span>
                      {isActive && (
                        <span className="text-xs font-semibold text-[#059669]">
                          · Connected
                        </span>
                      )}
                      {!isActive && isSelected && (
                        <span className="text-xs font-medium text-[#2B4A3C]">· Selected</span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4B6B5C]">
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
                    variant={isActive ? 'neon' : 'dark'}
                    size="xs"
                    onClick={() => onConnectLocation(loc)}
                    disabled={isBusy}
                  >
                    <Power className="h-3 w-3" aria-hidden="true" />
                    <span>{isActive ? 'Connected' : 'Connect'}</span>
                  </Button3D>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
