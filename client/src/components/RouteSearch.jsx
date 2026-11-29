import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, ArrowUpDown, Moon, Car, Bike, Footprints, LocateFixed, Search, X } from 'lucide-react';

export default function RouteSearch({
  originName,
  setOriginName,
  destName,
  setDestName,
  onSwap,
  onSearch,
  onClearField,
  loading,
  travelMode,
  setTravelMode,
  isNightMode,
  setIsNightMode,
  popularPresets = [],
  onSelectPreset,
  onSelectLocation
}) {
  const [originSuggestions, setOriginSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);
  const [activeField, setActiveField] = useState(null); // 'origin' | 'dest' | null
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);

  const searchTimeoutRef = useRef(null);

  // Debounced Place Search
  const fetchSuggestions = (query, field) => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (!query || query.trim().length < 2) {
      if (field === 'origin') setOriginSuggestions([]);
      if (field === 'dest') setDestSuggestions([]);
      return;
    }

    setIsSearchingPlaces(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(query.trim())}`);
        const data = await res.json();
        if (data.success && data.results) {
          if (field === 'origin') setOriginSuggestions(data.results);
          if (field === 'dest') setDestSuggestions(data.results);
        }
      } catch (err) {
        console.warn('Autocomplete fetch error:', err);
      } finally {
        setIsSearchingPlaces(false);
      }
    }, 280);
  };

  const handleOriginChange = (e) => {
    const val = e.target.value;
    setOriginName(val);
    setActiveField('origin');
    fetchSuggestions(val, 'origin');
  };

  const handleDestChange = (e) => {
    const val = e.target.value;
    setDestName(val);
    setActiveField('dest');
    fetchSuggestions(val, 'dest');
  };

  const handleSelectSuggestion = (place, field) => {
    if (field === 'origin') {
      setOriginName(place.name);
      setOriginSuggestions([]);
      if (onSelectLocation) {
        onSelectLocation('origin', { name: place.name, lat: place.lat, lng: place.lng });
      }
    } else {
      setDestName(place.name);
      setDestSuggestions([]);
      if (onSelectLocation) {
        onSelectLocation('dest', { name: place.name, lat: place.lat, lng: place.lng });
      }
    }
    setActiveField(null);
  };

  // Browser HTML5 Current Geolocation
  const handleUseCurrentLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setOriginName('My Current Location');
          if (onSelectLocation) {
            onSelectLocation('origin', { name: 'My Current Location', lat, lng });
          }
        },
        () => {
          alert('Could not access current location. Please grant location permissions in your browser.');
        }
      );
    }
  };

  return (
    <div className="bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-800 p-4 shadow-2xl space-y-4 relative">
      {/* Night mode & Travel mode bar */}
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800 text-xs">
          {[
            { id: 'walk', label: 'Walk', icon: Footprints },
            { id: 'scooter', label: 'Scooter', icon: Bike },
            { id: 'cab', label: 'Cab', icon: Car }
          ].map((mode) => {
            const Icon = mode.icon;
            const isSelected = travelMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => setTravelMode(mode.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition ${
                  isSelected
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>

        {/* Night Prioritization Toggle */}
        <button
          onClick={() => setIsNightMode(!isNightMode)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold border transition ${
            isNightMode
              ? 'bg-indigo-950/70 border-indigo-500/60 text-indigo-300 shadow-sm shadow-indigo-500/30'
              : 'bg-slate-950/60 border-slate-800 text-slate-400'
          }`}
          title="Boosts safety weighting for streetlights and commercial hubs"
        >
          <Moon className={`w-3.5 h-3.5 ${isNightMode ? 'text-indigo-400' : 'text-slate-500'}`} />
          <span>Night Safety: {isNightMode ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {/* Input Fields Container */}
      <div className="space-y-2 relative">
        {/* Origin Field */}
        <div className="relative">
          <div className="relative flex items-center">
            <div className="absolute left-3 text-emerald-400">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-4 ring-emerald-500/20"></div>
            </div>
            <input
              type="text"
              value={originName}
              onChange={handleOriginChange}
              onFocus={() => setActiveField('origin')}
              onKeyDown={(e) => { if (e.key === 'Enter') onSearch(); }}
              placeholder="Starting Point (e.g. Indiranagar, Station)..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-16 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
            />
            
            <div className="absolute right-2.5 flex items-center gap-1">
              {originName && (
                <button
                  type="button"
                  onClick={() => onClearField('origin')}
                  className="p-1 rounded-md text-slate-500 hover:text-slate-200 hover:bg-slate-800 transition"
                  title="Clear starting point"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {/* GPS Locate Button */}
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                className="p-1 rounded-md text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition"
                title="Use Current GPS Location"
              >
                <LocateFixed className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Origin Autocomplete Dropdown */}
          {activeField === 'origin' && originSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1.5 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 max-h-56 overflow-y-auto divide-y divide-slate-800">
              {originSuggestions.map((place, idx) => (
                <div
                  key={idx}
                  onMouseDown={() => handleSelectSuggestion(place, 'origin')}
                  className="p-2.5 hover:bg-slate-800/80 cursor-pointer transition flex items-start gap-2.5 text-left"
                >
                  <MapPin className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div className="overflow-hidden">
                    <div className="font-semibold text-xs text-slate-100 truncate">{place.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{place.displayName}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Swap button (centered between inputs) */}
        <div className="flex justify-center -my-2.5 relative z-10">
          <button
            onClick={onSwap}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition shadow-md hover:scale-110 active:scale-95"
            title="Swap locations"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Destination Field */}
        <div className="relative">
          <div className="relative flex items-center">
            <div className="absolute left-3 text-rose-500">
              <MapPin className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={destName}
              onChange={handleDestChange}
              onFocus={() => setActiveField('dest')}
              onKeyDown={(e) => { if (e.key === 'Enter') onSearch(); }}
              placeholder="Destination in India (e.g. Forum Mall, Bandra)..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-9 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
            />
            {destName && (
              <button
                type="button"
                onClick={() => onClearField('dest')}
                className="absolute right-2.5 p-1 rounded-md text-slate-500 hover:text-slate-200 hover:bg-slate-800 transition"
                title="Clear destination"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Destination Autocomplete Dropdown */}
          {activeField === 'dest' && destSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1.5 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 max-h-56 overflow-y-auto divide-y divide-slate-800">
              {destSuggestions.map((place, idx) => (
                <div
                  key={idx}
                  onMouseDown={() => handleSelectSuggestion(place, 'dest')}
                  className="p-2.5 hover:bg-slate-800/80 cursor-pointer transition flex items-start gap-2.5 text-left"
                >
                  <MapPin className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                  <div className="overflow-hidden">
                    <div className="font-semibold text-xs text-slate-100 truncate">{place.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{place.displayName}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Calculate Button */}
      <button
        onClick={onSearch}
        disabled={loading || !originName?.trim() || !destName?.trim()}
        className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-xl shadow-lg shadow-emerald-600/30 transition active:scale-[0.99] text-xs sm:text-sm"
      >
        <Navigation className="w-4 h-4" />
        <span>{loading ? 'Evaluating Corridor Safety Across Bharat...' : 'Calculate Safest Routes'}</span>
      </button>

      {/* Quick Indian Demo Corridors */}
      {popularPresets.length > 0 && (
        <div className="pt-2 border-t border-slate-800/80">
          <div className="text-[11px] text-slate-400 font-semibold mb-1.5 flex items-center justify-between">
            <span>Quick Demo Corridors:</span>
            <span className="text-emerald-400 text-[10px]">1-Click Load</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {popularPresets.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => onSelectPreset(preset)}
                className="text-[10px] px-2 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-emerald-300 transition"
              >
                📍 {preset.origin.name.split('(')[0]} → {preset.destination.name.split(',')[0]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
