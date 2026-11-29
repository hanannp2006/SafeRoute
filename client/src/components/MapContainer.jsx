import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { Layers, Moon, Map as MapIcon, Satellite, Sun } from 'lucide-react';

const MAP_THEMES = {
  dark: {
    id: 'dark',
    label: 'Midnight Dark (Default)',
    icon: Moon,
    baseTiles: ['https://services.arcgisonline.com/arcgis/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'],
    refTiles: ['https://services.arcgisonline.com/arcgis/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'],
    maxzoom: 16, // Informs MapLibre to overzoom zoom 16 tiles smoothly without requesting unavailable zoom 17+ tiles
    attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors'
  },
  osmNight: {
    id: 'osmNight',
    label: 'Night City Streets (Deep Zoom)',
    icon: Layers,
    baseTiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
    maxzoom: 19,
    filterDark: true,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  },
  streets: {
    id: 'streets',
    label: 'Daylight Streets',
    icon: Sun,
    baseTiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
    maxzoom: 19,
    filterDark: false,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  },
  satellite: {
    id: 'satellite',
    label: 'Satellite Hybrid',
    icon: Satellite,
    baseTiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
    maxzoom: 18,
    attribution: '&copy; Esri, Maxar, Earthstar Geographics'
  }
};

export default function MapContainer({
  routes = [],
  selectedRouteId,
  onSelectRoute,
  origin,
  destination,
  safeHavens = [],
  reports = [],
  onUpvoteReport
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const corridorMarkersRef = useRef([]);
  const [currentTheme, setCurrentTheme] = useState('dark');
  const [showStyleMenu, setShowStyleMenu] = useState(false);

  const prevOriginRef = useRef(null);
  const prevDestRef = useRef(null);

  // Initialize MapLibre with Midnight Dark as default
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const initialLng = origin?.lng || 72.8878;
    const initialLat = origin?.lat || 19.1025;

    const defaultTheme = MAP_THEMES.dark;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          'base-tiles': {
            type: 'raster',
            tiles: defaultTheme.baseTiles,
            tileSize: 256,
            maxzoom: defaultTheme.maxzoom,
            attribution: defaultTheme.attribution
          },
          'ref-tiles': {
            type: 'raster',
            tiles: defaultTheme.refTiles,
            tileSize: 256,
            maxzoom: defaultTheme.maxzoom
          }
        },
        layers: [
          {
            id: 'base-tiles-layer',
            type: 'raster',
            source: 'base-tiles',
            minzoom: 0,
            maxzoom: 22
          },
          {
            id: 'ref-tiles-layer',
            type: 'raster',
            source: 'ref-tiles',
            minzoom: 0,
            maxzoom: 22
          }
        ]
      },
      center: [initialLng, initialLat],
      zoom: 14,
      maxZoom: 18.5, // Caps zoom cleanly at close street level
      pitch: 0
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    mapRef.current = map;

    return () => {
      map.remove();
    };
  }, []);

  // Handle Dynamic Theme Switching
  const handleThemeChange = (themeKey) => {
    setCurrentTheme(themeKey);
    setShowStyleMenu(false);
    const map = mapRef.current;
    if (!map) return;

    const selected = MAP_THEMES[themeKey];

    // Remove existing tile layers and sources
    ['ref-tiles-layer', 'base-tiles-layer'].forEach(l => {
      if (map.getLayer(l)) map.removeLayer(l);
    });
    ['ref-tiles', 'base-tiles'].forEach(s => {
      if (map.getSource(s)) map.removeSource(s);
    });

    // Re-add selected source with strict maxzoom so MapLibre overzooms gracefully
    map.addSource('base-tiles', {
      type: 'raster',
      tiles: selected.baseTiles,
      tileSize: 256,
      maxzoom: selected.maxzoom,
      attribution: selected.attribution
    });

    const routeFirstLayer = map.getStyle().layers.find(l => l.id.startsWith('route-'))?.id;

    // Add base layer below routes
    map.addLayer(
      {
        id: 'base-tiles-layer',
        type: 'raster',
        source: 'base-tiles',
        minzoom: 0,
        maxzoom: 22,
        paint: selected.filterDark ? {
          'raster-brightness-min': 0.05,
          'raster-brightness-max': 0.65,
          'raster-contrast': 0.35,
          'raster-saturation': -0.7
        } : {}
      },
      routeFirstLayer
    );

    // If theme has reference labels (like Esri Dark Reference)
    if (selected.refTiles) {
      map.addSource('ref-tiles', {
        type: 'raster',
        tiles: selected.refTiles,
        tileSize: 256,
        maxzoom: selected.maxzoom
      });
      map.addLayer(
        {
          id: 'ref-tiles-layer',
          type: 'raster',
          source: 'ref-tiles',
          minzoom: 0,
          maxzoom: 22
        },
        routeFirstLayer
      );
    }
  };

  // Update Route Polyline Layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateRoutes = () => {
      // Clean up all existing route layers & sources
      const existingLayers = map.getStyle().layers || [];
      existingLayers.forEach((l) => {
        if (l.id.startsWith('route-')) {
          map.removeLayer(l.id);
        }
      });
      ['route-route-1', 'route-route-2', 'route-route-3', 'route-1', 'route-2', 'route-3'].forEach((id) => {
        if (map.getSource(id)) map.removeSource(id);
        if (map.getSource(`route-${id}`)) map.removeSource(`route-${id}`);
      });

      // If no routes are calculated, stop here (camera effect handles location POV)
      if (!routes || routes.length === 0) {
        return;
      }

      // Draw non-selected routes first, selected route on top
      const sortedToDraw = [...routes].sort((a, b) => {
        if (a.id === selectedRouteId) return 1;
        if (b.id === selectedRouteId) return -1;
        return 0;
      });

      sortedToDraw.forEach((r) => {
        const isSelected = r.id === selectedRouteId;
        const isSafest = r.routeType === 'safest';
        const isFastest = r.routeType === 'fastest';

        const sourceId = `route-${r.id}`;

        // High-contrast glowing neon colors on dark map
        let lineColor = '#10b981'; // Neon Emerald
        let casingColor = '#047857';
        if (isSafest) {
          lineColor = '#10b981';
          casingColor = '#065f46';
        } else if (isFastest) {
          lineColor = '#f59e0b'; // Radiant Amber
          casingColor = '#92400e';
        } else {
          lineColor = '#3b82f6';
          casingColor = '#1e40af';
        }

        if (map.getSource(sourceId)) {
          map.getSource(sourceId).setData(r.geometry);
        } else {
          map.addSource(sourceId, {
            type: 'geojson',
            data: {
              type: 'Feature',
              geometry: r.geometry
            }
          });

          // Outer glowing casing
          map.addLayer({
            id: `${sourceId}-casing`,
            type: 'line',
            source: sourceId,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': isSelected ? lineColor : casingColor,
              'line-width': isSelected ? 14 : 7,
              'line-opacity': isSelected ? 0.45 : 0.25,
              'line-blur': isSelected ? 3 : 0
            }
          });

          // Core crisp route line
          map.addLayer({
            id: sourceId,
            type: 'line',
            source: sourceId,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': lineColor,
              'line-width': isSelected ? 6.5 : 4.5,
              'line-opacity': isSelected ? 1.0 : 0.8,
              'line-dasharray': isFastest && !isSelected ? [2, 1.5] : [1, 0]
            }
          });

          map.on('click', sourceId, () => {
            if (onSelectRoute) onSelectRoute(r.id);
          });
        }
      });

      // Fit map bounds to show route clearly
      const currentRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];
      if (currentRoute && currentRoute.geometry && currentRoute.geometry.coordinates) {
        const coords = currentRoute.geometry.coordinates;
        if (coords.length > 0) {
          const bounds = coords.reduce(
            (b, coord) => b.extend(coord),
            new maplibregl.LngLatBounds(coords[0], coords[0])
          );

          map.fitBounds(bounds, {
            padding: { top: 60, bottom: 80, left: 420, right: 60 },
            maxZoom: 15.5,
            duration: 800
          });
        }
      }
    };

    if (map.isStyleLoaded()) {
      updateRoutes();
    } else {
      map.once('load', updateRoutes);
    }
  }, [routes, selectedRouteId]);

  // Camera Tracking: Zoom in to Street-Level POV on location entry
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // If routes are actively shown, the route bounding box handles it
    if (routes && routes.length > 0) {
      prevOriginRef.current = origin;
      prevDestRef.current = destination;
      return;
    }

    const originChanged = origin && (!prevOriginRef.current || prevOriginRef.current.lat !== origin.lat || prevOriginRef.current.lng !== origin.lng);
    const destChanged = destination && (!prevDestRef.current || prevDestRef.current.lat !== destination.lat || prevDestRef.current.lng !== destination.lng);

    // 1. If Destination was just entered / updated: Zoom directly into Destination Street POV (zoom 15.5)
    if (destChanged && destination?.lat && destination?.lng) {
      map.flyTo({
        center: [destination.lng, destination.lat],
        zoom: 15.5,
        pitch: 20,
        essential: true,
        duration: 900
      });
      prevOriginRef.current = origin;
      prevDestRef.current = destination;
      return;
    }

    // 2. If Origin was just entered / updated: Zoom directly into Origin Street POV (zoom 15.5)
    if (originChanged && origin?.lat && origin?.lng) {
      map.flyTo({
        center: [origin.lng, origin.lat],
        zoom: 15.5,
        pitch: 20,
        essential: true,
        duration: 900
      });
      prevOriginRef.current = origin;
      prevDestRef.current = destination;
      return;
    }

    prevOriginRef.current = origin;
    prevDestRef.current = destination;
  }, [origin, destination, routes]);

  // CORRIDOR POI MARKERS — drawn on the safest route only, wiped/redrawn whenever routes change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear previous corridor markers
    if (corridorMarkersRef.current) {
      corridorMarkersRef.current.forEach(m => m.remove());
      corridorMarkersRef.current = [];
    }

    if (!routes || routes.length === 0) return;

    // Only place corridor POI markers on the safest route
    const safestRoute = routes.find(r => r.routeType === 'safest') || routes[0];
    const pois = safestRoute?.corridorPOIs || [];

    pois.forEach(haven => {
      const el = document.createElement('div');
      el.style.width = '30px';
      el.style.height = '30px';
      el.style.pointerEvents = 'auto';

      let emoji = '🛡️';
      let bg = 'linear-gradient(135deg,#1e40af,#2563eb)';
      let glow = '0 0 10px rgba(37,99,235,0.7)';
      let label = 'Safe Haven';

      if (haven.type === 'police') {
        emoji = '👮'; bg = 'linear-gradient(135deg,#1e3a8a,#1d4ed8)';
        glow = '0 0 12px rgba(59,130,246,0.8)'; label = 'Police Station';
      } else if (haven.type === 'pharmacy') {
        emoji = '💊'; bg = 'linear-gradient(135deg,#065f46,#059669)';
        glow = '0 0 12px rgba(16,185,129,0.8)'; label = '24/7 Pharmacy';
      } else if (haven.type === 'fuel') {
        emoji = '⛽'; bg = 'linear-gradient(135deg,#92400e,#d97706)';
        glow = '0 0 10px rgba(245,158,11,0.7)'; label = 'Fuel Station';
      } else if (haven.type === 'hospital') {
        emoji = '🏥'; bg = 'linear-gradient(135deg,#991b1b,#dc2626)';
        glow = '0 0 10px rgba(239,68,68,0.7)'; label = 'Hospital';
      } else if (haven.type === 'metro') {
        emoji = '🚇'; bg = 'linear-gradient(135deg,#4c1d95,#7c3aed)';
        glow = '0 0 10px rgba(139,92,246,0.7)'; label = 'Metro Station';
      }

      const inner = document.createElement('div');
      // Green ring to visually tie these markers to the green safe route
      inner.style.cssText = `
        width:100%; height:100%; border-radius:50%;
        background:${bg};
        box-shadow:${glow}, 0 0 0 2.5px #10b981;
        border:2px solid #fff;
        display:flex; align-items:center; justify-content:center;
        font-size:13px; cursor:pointer;
        transition:transform 0.2s;
      `;
      inner.innerHTML = emoji;
      inner.addEventListener('mouseenter', () => { inner.style.transform = 'scale(1.25)'; });
      inner.addEventListener('mouseleave', () => { inner.style.transform = 'scale(1)'; });
      el.appendChild(inner);

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([haven.lng, haven.lat])
        .setPopup(new maplibregl.Popup({ offset: 16 }).setHTML(`
          <div style="font-family:sans-serif;color:#f8fafc;background:#0f172a;padding:6px;max-width:200px;border-radius:8px;">
            <div style="font-weight:bold;font-size:13px;">${emoji} ${haven.name}</div>
            <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${haven.address || label}</div>
            <div style="margin-top:5px;padding-top:4px;border-top:1px solid #334155;">
              <span style="font-size:10px;background:#065f46;color:#34d399;padding:2px 6px;border-radius:4px;font-weight:600;">✓ Along Safe Route</span>
            </div>
          </div>
        `))
        .addTo(map);

      corridorMarkersRef.current.push(marker);
    });

  }, [routes]);

  // STABLE MARKERS IMPLEMENTATION:
  // MapLibre positions the outer element using transform: translate3d(x,y,0).
  // All visual styles and hover animations are placed on an isolated INNER child.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // 1. Origin Marker
    if (origin && origin.lat && origin.lng) {
      const el = document.createElement('div');
      el.className = 'origin-marker-container';
      el.style.width = '32px';
      el.style.height = '32px';
      el.style.pointerEvents = 'auto';

      const inner = document.createElement('div');
      inner.className = 'relative w-full h-full rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/50 cursor-pointer transition-transform duration-200 hover:scale-125';
      inner.innerHTML = '<div class="w-3.5 h-3.5 bg-emerald-400 rounded-full animate-ping"></div><div class="absolute w-3 h-3 bg-white rounded-full"></div>';
      el.appendChild(inner);

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([origin.lng, origin.lat])
        .setPopup(new maplibregl.Popup({ offset: 16 }).setHTML(`
          <div style="font-family: sans-serif; color: #f8fafc; background: #0f172a; padding: 4px;">
            <strong style="color: #34d399;">Start Point</strong>
            <div style="font-size: 12px; margin-top: 2px;">${origin.name || 'Origin'}</div>
          </div>
        `))
        .addTo(map);
      markersRef.current.push(marker);
    }

    // 2. Destination Marker (Red Location Pin)
    if (destination && destination.lat && destination.lng) {
      const el = document.createElement('div');
      el.className = 'destination-marker-container';
      el.style.width = '30px';
      el.style.height = '36px';
      el.style.pointerEvents = 'auto';

      const inner = document.createElement('div');
      inner.className = 'w-full h-full flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-125';
      inner.style.filter = 'drop-shadow(0 3px 6px rgba(225, 29, 72, 0.7))';
      inner.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="30" height="36">
          <path fill="#f43f5e" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
          <circle cx="12" cy="9" r="2.8" fill="#ffffff"/>
        </svg>
      `;
      el.appendChild(inner);

      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([destination.lng, destination.lat])
        .setPopup(new maplibregl.Popup({ offset: 18 }).setHTML(`
          <div style="font-family: sans-serif; color: #f8fafc; background: #0f172a; padding: 4px;">
            <strong style="color: #fb7185;">Destination</strong>
            <div style="font-size: 12px; margin-top: 2px;">${destination.name || 'Arrival Point'}</div>
          </div>
        `))
        .addTo(map);
      markersRef.current.push(marker);
    }

    // 3. Safe Havens (Police, 24/7 Med, Fuel, ATMs, Hospitals)
    // When routes are drawn, corridorMarkersRef explicitly renders havens along the safe route.
    // When no routes are drawn yet, only show havens within 3km of the selected origin.
    const getDistM = (lat1, lon1, lat2, lon2) => {
      const R = 6371e3;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    const visibleHavens = (!routes || routes.length === 0) && origin?.lat
      ? safeHavens.filter(h => getDistM(h.lat, h.lng, origin.lat, origin.lng) <= 3500)
      : [];

    visibleHavens.forEach((haven) => {
      const el = document.createElement('div');
      el.className = 'haven-marker-container';
      el.style.width = '28px';
      el.style.height = '28px';
      el.style.pointerEvents = 'auto';

      let emoji = '🛡️';
      let bgGrad = 'background: linear-gradient(135deg, #2563eb, #1d4ed8);';
      let ringColor = 'box-shadow: 0 0 10px rgba(37, 99, 235, 0.6);';

      if (haven.type === 'police') {
        emoji = '👮';
        bgGrad = 'background: linear-gradient(135deg, #1e40af, #1d4ed8);';
        ringColor = 'box-shadow: 0 0 12px rgba(59, 130, 246, 0.7);';
      } else if (haven.type === 'pharmacy') {
        emoji = '💊';
        bgGrad = 'background: linear-gradient(135deg, #059669, #10b981);';
        ringColor = 'box-shadow: 0 0 12px rgba(16, 185, 129, 0.7);';
      } else if (haven.type === 'fuel') {
        emoji = '⛽';
        bgGrad = 'background: linear-gradient(135deg, #d97706, #f59e0b);';
      } else if (haven.type === 'hospital') {
        emoji = '🏥';
        bgGrad = 'background: linear-gradient(135deg, #dc2626, #ef4444);';
      } else if (haven.type === 'metro') {
        emoji = '🚇';
        bgGrad = 'background: linear-gradient(135deg, #7c3aed, #8b5cf6);';
      }

      const inner = document.createElement('div');
      inner.className = 'w-full h-full rounded-full border-2 border-white/90 flex items-center justify-center text-[13px] cursor-pointer transition-transform duration-200 hover:scale-125';
      inner.style = `${bgGrad} ${ringColor}`;
      inner.innerHTML = emoji;
      el.appendChild(inner);

      const popupHtml = `
        <div style="font-family: sans-serif; color: #f8fafc; background: #0f172a; padding: 4px; max-width: 210px;">
          <div style="font-weight: bold; font-size: 13px; display: flex; items-center; gap: 4px;">${emoji} ${haven.name}</div>
          <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">${haven.address || 'Verified Safe Location'}</div>
          <div style="font-size: 11px; color: #34d399; font-weight: 600; margin-top: 4px;">✓ Open 24/7 • Guardian Node</div>
        </div>
      `;

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([haven.lng, haven.lat])
        .setPopup(new maplibregl.Popup({ offset: 16 }).setHTML(popupHtml))
        .addTo(map);
      markersRef.current.push(marker);
    });

    // 4. Community Hazard Reports (show only nearby active origin / corridor)
    const visibleReports = origin?.lat
      ? reports.filter(rep => getDistM(rep.lat, rep.lng, origin.lat, origin.lng) <= 5000)
      : reports;

    visibleReports.forEach((rep) => {
      const el = document.createElement('div');
      el.className = 'report-marker-container';
      el.style.width = '26px';
      el.style.height = '26px';
      el.style.pointerEvents = 'auto';

      let emoji = '⚠️';
      let border = 'border: 2px solid #f59e0b; background: rgba(245, 158, 11, 0.4); box-shadow: 0 0 10px rgba(245, 158, 11, 0.6);';
      if (rep.type === 'dark_spot') {
        emoji = '💡';
        border = 'border: 2px solid #ef4444; background: rgba(239, 68, 68, 0.4); box-shadow: 0 0 10px rgba(239, 68, 68, 0.7);';
      }

      const inner = document.createElement('div');
      inner.className = 'w-full h-full rounded-full flex items-center justify-center text-[12px] cursor-pointer transition-transform duration-200 hover:scale-125';
      inner.style = border;
      inner.innerHTML = emoji;
      el.appendChild(inner);

      const popupHtml = `
        <div style="font-family: sans-serif; color: #f8fafc; background: #0f172a; padding: 4px; max-width: 210px;">
          <div style="font-weight: bold; font-size: 12px; color: #f87171;">${rep.type === 'dark_spot' ? '💡 Dark Stretch' : '⚠️ Hazard Alert'}</div>
          <div style="font-size: 12px; font-weight: 600; margin-top: 2px;">${rep.title}</div>
          ${rep.description ? `<div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">${rep.description}</div>` : ''}
          <div style="font-size: 10px; color: #64748b; margin-top: 4px; border-top: 1px solid #334155; padding-top: 3px;">
            ${rep.upvotes || 1} community reports
          </div>
        </div>
      `;

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([rep.lng, rep.lat])
        .setPopup(new maplibregl.Popup({ offset: 16 }).setHTML(popupHtml))
        .addTo(map);
      markersRef.current.push(marker);
    });

  }, [origin, destination, safeHavens, reports]);

  return (
    <div className="relative w-full h-full min-h-[450px]">
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating Map Theme Switcher */}
      <div className="absolute top-4 left-4 z-20">
        <div className="relative">
          <button
            onClick={() => setShowStyleMenu(!showStyleMenu)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/40 hover:bg-slate-900/60 text-white border border-white/10 shadow-xl text-xs font-semibold backdrop-blur-md transition"
          >
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>Map Theme: {MAP_THEMES[currentTheme].label.split('(')[0]}</span>
          </button>

          {showStyleMenu && (
            <div className="absolute top-full left-0 mt-1.5 w-60 bg-slate-950/70 border border-white/10 rounded-xl shadow-2xl p-1.5 backdrop-blur-md space-y-1">
              {Object.keys(MAP_THEMES).map((key) => {
                const item = MAP_THEMES[key];
                const Icon = item.icon;
                const isSelected = currentTheme === key;
                return (
                  <button
                    key={key}
                    onClick={() => handleThemeChange(key)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-left transition ${
                      isSelected
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 text-slate-400" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Floating Map Legend (Transparent) */}
      <div className="absolute bottom-5 right-5 bg-slate-950/50 backdrop-blur-md border border-white/10 rounded-2xl p-3 text-xs shadow-2xl hidden md:block space-y-2">
        <div className="font-semibold text-slate-200 border-b border-white/10 pb-1.5 flex items-center gap-1.5 text-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>Route Legend</span>
        </div>
        <div className="space-y-1.5 text-slate-200 text-[11px]">
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-1.5 rounded-full bg-emerald-500 shadow-md shadow-emerald-500/70"></span>
            <span className="font-semibold text-emerald-300">Safest Route (Lit Arterial)</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-1.5 rounded-full bg-amber-500 border border-amber-400 shadow-md shadow-amber-500/50"></span>
            <span className="text-amber-200">Alternative Route (Colony Lanes)</span>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-white/10 text-[11px] text-slate-300 gap-2">
            <span>👮 Police</span>
            <span>💊 24/7 Med</span>
            <span>⛽ Fuel</span>
            <span>💡 Dark Spot</span>
          </div>
        </div>
      </div>
    </div>
  );
}
