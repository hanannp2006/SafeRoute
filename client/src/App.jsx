import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import MapContainer from './components/MapContainer';
import RouteSearch from './components/RouteSearch';
import RouteCard from './components/RouteCard';
import AISafetySummary from './components/AISafetySummary';
import ReportModal from './components/ReportModal';
import SosModal from './components/SosModal';
import { Shield, Sparkles, Filter, Info, Eye, Layers, Compass } from 'lucide-react';

const CITIES = [
  {
    city: 'Mumbai (IIT Bombay & Powai)',
    origin: { name: 'Kanjurmarg Station (West)', lat: 19.1298, lng: 72.9280 },
    destination: { name: 'IIT Bombay Main Gate', lat: 19.1334, lng: 72.9133 }
  },
  {
    city: 'Mumbai (Hiranandani - Chandivali)',
    origin: { name: 'Saki Naka Metro Station', lat: 19.1025, lng: 72.8878 },
    destination: { name: 'Hiranandani Galleria, Powai', lat: 19.1175, lng: 72.9080 }
  },
  {
    city: 'Delhi NCR (Connaught Place)',
    origin: { name: 'Mandi House Metro', lat: 28.6258, lng: 77.2343 },
    destination: { name: 'Connaught Place Inner Circle', lat: 28.6328, lng: 77.2197 }
  },
  {
    city: 'Bengaluru (Koramangala Commute)',
    origin: { name: 'Sony World Junction', lat: 12.9354, lng: 77.6275 },
    destination: { name: 'Forum Mall, Hosur Road', lat: 12.9348, lng: 77.6111 }
  }
];

export default function App() {
  const [selectedCity, setSelectedCity] = useState(CITIES[0].city);
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [originName, setOriginName] = useState('');
  const [destName, setDestName] = useState('');

  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [safestRouteId, setSafestRouteId] = useState(null);
  const [fastestRouteId, setFastestRouteId] = useState(null);
  const [timeTradeoff, setTimeTradeoff] = useState(3);

  const [safeHavens, setSafeHavens] = useState([]);
  const [reports, setReports] = useState([]);

  const [loading, setLoading] = useState(false);
  const [travelMode, setTravelMode] = useState('scooter');
  const [isNightMode, setIsNightMode] = useState(true);

  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isSosOpen, setIsSosOpen] = useState(false);

  // Initial Data Fetch
  useEffect(() => {
    fetchHavensAndReports();
  }, []);

  const fetchHavensAndReports = async () => {
    try {
      const [havensRes, reportsRes] = await Promise.all([
        fetch('/api/havens').then(r => r.json()).catch(() => null),
        fetch('/api/reports').then(r => r.json()).catch(() => null)
      ]);

      if (havensRes?.success && havensRes.havens) {
        setSafeHavens(havensRes.havens);
      }
      if (reportsRes?.success && reportsRes.reports) {
        setReports(reportsRes.reports);
      }
    } catch (e) {
      console.warn('Using fallback data:', e);
    }
  };

  const calculateRoutes = async (start = origin, end = destination, mode = travelMode) => {
    if (!start || !end || isNaN(start.lat) || isNaN(end.lat)) return;

    setLoading(true);
    try {
      const query = new URLSearchParams({
        originLat: start.lat,
        originLng: start.lng,
        originName: start.name || 'Starting Point',
        destLat: end.lat,
        destLng: end.lng,
        destName: end.name || 'Destination',
        travelMode: mode || 'scooter'
      });

      const res = await fetch(`/api/routes?${query.toString()}`);
      const data = await res.json();

      if (data.success && data.data.routes) {
        setRoutes(data.data.routes);
        setSafestRouteId(data.data.safestRouteId);
        setFastestRouteId(data.data.fastestRouteId);
        setSelectedRouteId(data.data.safestRouteId);
        setTimeTradeoff(data.data.timeTradeoffMinutes || 2);
      }
    } catch (err) {
      console.error('Error fetching routes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleModeChange = (newMode) => {
    setTravelMode(newMode);
    if (origin && destination && routes.length > 0) {
      calculateRoutes(origin, destination, newMode);
    }
  };

  // When a location is picked from autocomplete:
  // Points the map to that location in zoomed street POV, but DOES NOT calculate or draw route yet!
  const handleSelectLocation = (field, place) => {
    setRoutes([]);

    if (field === 'origin') {
      const newOrigin = { name: place.name, lat: place.lat, lng: place.lng };
      setOrigin(newOrigin);
      setOriginName(place.name);
      // Clear destination if it was empty in the UI or from an old search
      if (!destName || !destName.trim()) {
        setDestination(null);
      }
    } else {
      const newDest = { name: place.name, lat: place.lat, lng: place.lng };
      setDestination(newDest);
      setDestName(place.name);
      // Clear origin if it was empty in the UI
      if (!originName || !originName.trim()) {
        setOrigin(null);
      }
    }
  };

  // Clear single input field
  const handleClearField = (field) => {
    setRoutes([]);
    if (field === 'origin') {
      setOriginName('');
      setOrigin(null);
    } else {
      setDestName('');
      setDestination(null);
    }
  };

  // Explicit Route Calculation: Only when user clicks "Calculate Safest Routes"
  const handleSearch = async () => {
    if (!originName?.trim() || !destName?.trim()) {
      alert('Please enter both a starting point and a destination.');
      return;
    }

    setLoading(true);
    let currentStart = origin;
    let currentEnd = destination;

    try {
      // 1. Geocode origin if changed or missing
      if (!currentStart || originName !== currentStart.name) {
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(originName.trim())}`);
        const data = await res.json();
        if (data.success && data.results && data.results.length > 0) {
          const match = data.results[0];
          currentStart = { name: match.name, lat: match.lat, lng: match.lng };
          setOrigin(currentStart);
        } else {
          alert(`Could not find location: "${originName}". Please select from suggestions.`);
          setLoading(false);
          return;
        }
      }

      // 2. Geocode destination if changed or missing
      if (!currentEnd || destName !== currentEnd.name) {
        const res = await fetch(`/api/places/search?q=${encodeURIComponent(destName.trim())}`);
        const data = await res.json();
        if (data.success && data.results && data.results.length > 0) {
          const match = data.results[0];
          currentEnd = { name: match.name, lat: match.lat, lng: match.lng };
          setDestination(currentEnd);
        } else {
          alert(`Could not find destination: "${destName}". Please select from suggestions.`);
          setLoading(false);
          return;
        }
      }

      // 3. Both endpoints verified: Now compute safest route!
      await calculateRoutes(currentStart, currentEnd);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCitySelect = (cityName) => {
    const found = CITIES.find(c => c.city === cityName);
    if (found) {
      setSelectedCity(cityName);
      setOrigin(found.origin);
      setDestination(found.destination);
      setOriginName(found.origin.name);
      setDestName(found.destination.name);
      calculateRoutes(found.origin, found.destination);
    }
  };

  const handleSwap = () => {
    const newOrigin = destination;
    const newDest = origin;
    setOrigin(newOrigin);
    setDestination(newDest);
    setOriginName(newOrigin?.name || '');
    setDestName(newDest?.name || '');
    if (newOrigin && newDest && routes.length > 0) {
      calculateRoutes(newOrigin, newDest);
    } else {
      setRoutes([]);
    }
  };

  const handleReportSubmit = async (reportData) => {
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reportData)
      });
      const data = await res.json();
      if (data.success && data.report) {
        setReports(prev => [data.report, ...prev]);
        if (origin && destination && routes.length > 0) {
          calculateRoutes(origin, destination);
        }
      }
    } catch (e) {
      console.error('Report submission error:', e);
    }
  };

  const safestRoute = routes.find(r => r.id === safestRouteId) || routes[0];
  const fastestRoute = routes.find(r => r.id === fastestRouteId) || routes[1];

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <Navbar
        onOpenSos={() => setIsSosOpen(true)}
        onOpenReport={() => setIsReportOpen(true)}
        destinationName={destName || destination?.name || ''}
      />

      {/* Main Split Interface */}
      <div className="flex-1 flex flex-col md:flex-row relative overflow-hidden">
        {/* Left Control Panel / Route Explorer */}
        <aside className="w-full md:w-[420px] lg:w-[460px] h-[50vh] md:h-full flex flex-col bg-slate-950/95 border-r border-slate-800 z-10 shadow-2xl overflow-y-auto">
          <div className="p-4 space-y-4">
            {/* Search Box */}
            <RouteSearch
              originName={originName}
              setOriginName={setOriginName}
              destName={destName}
              setDestName={setDestName}
              onSwap={handleSwap}
              onSearch={handleSearch}
              onClearField={handleClearField}
              onSelectLocation={handleSelectLocation}
              loading={loading}
              travelMode={travelMode}
              setTravelMode={handleModeChange}
              isNightMode={isNightMode}
              setIsNightMode={setIsNightMode}
              popularPresets={CITIES}
              onSelectPreset={(p) => {
                setSelectedCity(p.city);
                setOrigin(p.origin);
                setDestination(p.destination);
                setOriginName(p.origin.name);
                setDestName(p.destination.name);
                calculateRoutes(p.origin, p.destination);
              }}
            />

            {/* If routes are calculated, show AI summary and Route Cards */}
            {routes.length > 0 ? (
              <>
                {/* AI Safety Intelligence Briefing */}
                <AISafetySummary
                  safestRoute={safestRoute}
                  fastestRoute={fastestRoute}
                  timeTradeoffMinutes={timeTradeoff}
                />

                {/* Route Comparison Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Calculated Routes ({routes.length})
                    </h3>
                    <span className="text-[11px] text-emerald-400 font-semibold">
                      Ranked by Safety (0–10)
                    </span>
                  </div>

                  {routes.map((route) => (
                    <RouteCard
                      key={route.id}
                      route={route}
                      isSelected={route.id === selectedRouteId}
                      onSelect={() => setSelectedRouteId(route.id)}
                      isSafest={route.id === safestRouteId}
                      isFastest={route.id === fastestRouteId}
                      timeTradeoffMinutes={timeTradeoff}
                    />
                  ))}
                </div>
              </>
            ) : (
              /* Awaiting User Input State */
              <div className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                  <Compass className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200 text-sm">Ready to Navigate</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {origin && !destination
                      ? 'Starting point set. Now enter your destination and click Calculate.'
                      : !origin && destination
                      ? 'Destination set. Now enter your starting point and click Calculate.'
                      : 'Enter both starting point & destination, then click Calculate Safest Routes.'}
                  </p>
                </div>
              </div>
            )}

            {/* Safety Metrics Explanation */}
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400 space-y-2">
              <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-emerald-400" />
                <span>How the 0–10 Safety Score Works</span>
              </div>
              <p className="leading-relaxed">
                SafeRoute evaluates the corridor for commercial activity (24/7 pharmacies, petrol pumps), municipal street lighting, proximity to police chowkis, and avoids isolated or user-flagged dark spots.
              </p>
            </div>
          </div>
        </aside>

        {/* Right Map Canvas (MapLibre GL) */}
        <main className="flex-1 h-[50vh] md:h-full relative bg-slate-900">
          <MapContainer
            routes={routes}
            selectedRouteId={selectedRouteId}
            onSelectRoute={(id) => setSelectedRouteId(id)}
            origin={origin}
            destination={destination}
            safeHavens={safeHavens}
            reports={reports}
          />
        </main>
      </div>

      {/* Modals */}
      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        onSubmitReport={handleReportSubmit}
        defaultCoords={origin || { lat: 19.1298, lng: 72.9280 }}
      />

      <SosModal
        isOpen={isSosOpen}
        onClose={() => setIsSosOpen(false)}
        currentCoords={origin || { lat: 19.1298, lng: 72.9280 }}
      />
    </div>
  );
}
