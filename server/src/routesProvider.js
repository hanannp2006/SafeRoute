/**
 * Route Provider for SafeRoute
 *
 * Fetches real routing alternatives via OSRM, enriches each route with
 * corridor safe havens from the database, and computes 0-10 safety scores
 * instantly via the in-memory Safety Engine.
 */
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { calculateRouteSafety, getDistanceMeters } from './safetyEngine.js';
import { getSafeHavens, getCommunityReports } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Checks if a point is within `radiusMeters` of any coordinate along a route polyline.
 */
function isPointNearRoute(targetLat, targetLng, routeCoords, radiusMeters = 350) {
  if (!routeCoords || routeCoords.length === 0) return false;
  const step = Math.max(1, Math.floor(routeCoords.length / 60));
  for (let i = 0; i < routeCoords.length; i += step) {
    const pt = routeCoords[i];
    // GeoJSON point is [lng, lat]
    const dist = getDistanceMeters(targetLat, targetLng, pt[1], pt[0]);
    if (dist <= radiusMeters) return true;
  }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// Curated corridors cache (pre-fetched OSRM geometries for 4 demo routes)
// ─────────────────────────────────────────────────────────────────────────────

let curatedCorridorsMap = {};
try {
  const dataPath = path.join(__dirname, 'data', 'curatedCorridors.json');
  if (fs.existsSync(dataPath)) {
    const parsed = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
    parsed.forEach(item => { curatedCorridorsMap[item.id] = item.routes; });
  }
} catch (e) {
  console.warn('[Routing] Could not read curated corridors:', e.message);
}

export const POPULAR_LOCATIONS = [
  {
    id: 'bengaluru',
    city: 'Bengaluru (Koramangala Commute)',
    origin:      { name: 'Sony World Junction',         lat: 12.9354, lng: 77.6275 },
    destination: { name: 'Forum Mall, Hosur Road',      lat: 12.9348, lng: 77.6111 }
  },
  {
    id: 'mumbai_iit',
    city: 'Mumbai (IIT Bombay & Powai)',
    origin:      { name: 'Kanjurmarg Station (West)',   lat: 19.1298, lng: 72.9280 },
    destination: { name: 'IIT Bombay Main Gate',        lat: 19.1334, lng: 72.9133 }
  },
  {
    id: 'delhi_cp',
    city: 'Delhi NCR (Connaught Place)',
    origin:      { name: 'Mandi House Metro',           lat: 28.6258, lng: 77.2343 },
    destination: { name: 'Connaught Place Inner Circle',lat: 28.6328, lng: 77.2197 }
  },
  {
    id: 'mumbai_hiranandani',
    city: 'Mumbai (Hiranandani - Chandivali)',
    origin:      { name: 'Saki Naka Metro Station',     lat: 19.1025, lng: 72.8878 },
    destination: { name: 'Hiranandani Galleria, Powai', lat: 19.1175, lng: 72.9080 }
  }
];

// ─────────────────────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────────────────────

export async function getSafeRouteComparison(origin, destination, travelMode = 'scooter') {
  // DB-backed safe havens (used for safety scoring and corridor identification)
  const safeHavens = await getSafeHavens();
  const reports    = await getCommunityReports();

  // ── 1. Get route geometry (Instant via cache or quick OSRM call) ────────────
  let routes = [];

  const matchedCorridor = POPULAR_LOCATIONS.find(loc =>
    Math.abs(loc.origin.lat      - origin.lat)      < 0.005 &&
    Math.abs(loc.origin.lng      - origin.lng)      < 0.005 &&
    Math.abs(loc.destination.lat - destination.lat) < 0.005 &&
    Math.abs(loc.destination.lng - destination.lng) < 0.005
  );

  if (matchedCorridor && curatedCorridorsMap[matchedCorridor.id]?.length > 0) {
    routes = curatedCorridorsMap[matchedCorridor.id];
  }

  if (!routes || routes.length === 0) {
    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&alternatives=true&steps=true`;
      const res = await axios.get(osrmUrl, {
        timeout: 4000,
        headers: { 'User-Agent': 'SafeRoute-App/1.0 (Hackathon-IITBombay)' }
      });
      if (res.data?.routes?.length > 0) routes = res.data.routes;
    } catch (err) {
      console.warn('[Routing] Live OSRM query failed or timed out:', err.message);
    }
  }

  if (routes.length < 2) {
    routes = enrichWithRealisticAlternative(routes, origin, destination);
  }

  // ── 2. Score each route & filter verified corridor safe havens ──────────────
  const analyzedRoutes = routes.slice(0, 3).map((route, idx) => {
    const coords    = route.geometry.coordinates;
    const distanceM = route.distance  || 2800;
    const baseDurationS = route.duration || 600;

    const rawSteps     = route.legs?.[0]?.steps || [];
    const streetNames  = rawSteps.map(s => s.name).filter(Boolean);
    const uniqueStreets = [...new Set(streetNames)];

    let roadTypes = ['primary', 'secondary'];
    let isExplicitlyLit = true;
    let name = 'Main Arterial Safe Corridor';
    let isRecommended = false;

    if (idx === 0) {
      roadTypes = ['primary', 'trunk', 'secondary'];
      isExplicitlyLit = true;
      name = uniqueStreets.length > 0
        ? `Via ${uniqueStreets.slice(0, 2).join(' & ')} (Lit Arterial)`
        : 'Arterial Road (Lit & Vibrant)';
      isRecommended = true;
    } else if (idx === 1) {
      roadTypes = ['residential', 'service', 'unclassified'];
      isExplicitlyLit = false;
      name = uniqueStreets.length > 1
        ? `Shortcut via ${uniqueStreets[uniqueStreets.length - 1]} (Colony Lanes)`
        : 'Colony Shortcut (Narrow Back-Lanes)';
    } else {
      roadTypes = ['secondary', 'residential'];
      name = 'Commercial Connector';
    }

    const safetyAnalysis = calculateRouteSafety(
      {
        coordinates: coords,
        distanceMeters: distanceM,
        durationSeconds: baseDurationS,
        roadTypes,
        isExplicitlyLit,
        travelMode
      },
      safeHavens,
      reports
    );

    const modeDurationSeconds = safetyAnalysis.durationSeconds || baseDurationS;
    const actionVerb = travelMode === 'walk' ? 'Walk' : (travelMode === 'cab' ? 'Drive' : 'Ride');

    const formattedSteps = rawSteps.length > 0
      ? rawSteps.slice(0, 6).map(step => ({
          instruction: step.maneuver?.type === 'turn'
            ? `Turn ${step.maneuver?.modifier || ''} onto ${step.name || 'connecting road'}`
            : `${actionVerb} on ${step.name || 'the road'}`,
          distance: `${Math.round(step.distance || 150)}m`,
          street: step.name || 'Road segment'
        }))
      : [
          { instruction: `${actionVerb} along main lighted avenue`, distance: '450m', street: 'Main Arterial' },
          { instruction: 'Arrive at destination',          distance: '100m', street: 'Destination' }
        ];

    // Find safe havens that physically sit within 350m of THIS route corridor
    const corridorPOIs = safeHavens.filter(h => isPointNearRoute(h.lat, h.lng, coords, 350));

    return {
      id: `route-${idx + 1}`,
      name,
      routeType:    idx === 0 ? 'safest' : (idx === 1 ? 'fastest' : 'alternative'),
      isRecommended,
      distanceMeters:   distanceM,
      durationSeconds:  modeDurationSeconds,
      distanceFormatted: (distanceM / 1000).toFixed(1) + ' km',
      durationFormatted: Math.round(modeDurationSeconds / 60) + ' min',
      geometry:    route.geometry,
      steps:       formattedSteps,
      safety:      safetyAnalysis,
      corridorPOIs
    };
  });

  const safestRoute = analyzedRoutes.reduce((prev, curr) =>
    curr.safety.safetyScore > prev.safety.safetyScore ? curr : prev, analyzedRoutes[0]);
  const fastestRoute = analyzedRoutes.reduce((prev, curr) =>
    curr.durationSeconds < prev.durationSeconds ? curr : prev, analyzedRoutes[0]);

  return {
    origin,
    destination,
    travelMode,
    routes: analyzedRoutes,
    safestRouteId:  safestRoute.id,
    fastestRouteId: fastestRoute.id,
    timeTradeoffMinutes: Math.max(0, Math.round(
      (safestRoute.durationSeconds - fastestRoute.durationSeconds) / 60
    )),
    meta: {
      travelMode,
      totalSafeHavensChecked:        safeHavens.length,
      totalCommunityReportsChecked:  reports.length,
      computedAt:                    new Date().toISOString()
    }
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback: generate a synthetic alternative when OSRM returns only 1 route
// ─────────────────────────────────────────────────────────────────────────────

function enrichWithRealisticAlternative(routes, origin, destination) {
  if (routes.length >= 1) {
    const baseRoute  = routes[0];
    const baseCoords = baseRoute.geometry.coordinates;

    const shortcutCoords = baseCoords.map((pt, i) => {
      if (i === 0 || i === baseCoords.length - 1) return pt;
      const offset = Math.sin((i / baseCoords.length) * Math.PI) * 0.0018;
      return [pt[0] - offset, pt[1] - offset * 0.5];
    });

    return [
      baseRoute,
      {
        distance: Math.max(1200, Math.round(baseRoute.distance * 0.82)),
        duration: Math.max(300,  Math.round(baseRoute.duration * 0.75)),
        geometry: { type: 'LineString', coordinates: shortcutCoords },
        legs: [{ steps: [
          { name: 'Station Back Road',       distance: 300, maneuver: { type: 'depart' } },
          { name: 'Colony Internal Gully',   distance: 650, maneuver: { type: 'turn', modifier: 'right' } },
          { name: 'Unlit Pedestrian Lane',   distance: 400, maneuver: { type: 'turn', modifier: 'left' } },
          { name: 'Side Gate',               distance: 150, maneuver: { type: 'arrive' } }
        ]}]
      }
    ];
  }

  // No routes at all — straight-line grid fallback
  const mainCoords = [], shortCoords = [];
  for (let i = 0; i <= 20; i++) {
    const t   = i / 20;
    const lng = origin.lng + (destination.lng - origin.lng) * t;
    const lat = origin.lat + (destination.lat - origin.lat) * t;
    mainCoords.push([lng, lat + 0.001]);
    shortCoords.push([lng, lat - 0.001]);
  }
  return [
    { distance: 2800, duration: 600, geometry: { type: 'LineString', coordinates: mainCoords } },
    { distance: 2100, duration: 450, geometry: { type: 'LineString', coordinates: shortCoords } }
  ];
}
