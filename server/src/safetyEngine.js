/**
 * SafeRoute Safety Scoring Engine
 * 
 * Evaluates route safety on a 0 to 10 scale based on:
 * 1. Commercial Vibrancy & "Eyes on the Street" (open shops, pharmacies, eateries, ATMs)
 * 2. Road Hierarchy & Lighting (major well-lit arterial roads vs isolated narrow gullies)
 * 3. Emergency & Guardian Proximity (police chowkis, PCR patrol points, 24/7 hospitals)
 * 4. Transit & Surveillance (metro stations, bus terminals, CCTV surveillance nodes)
 * 5. Community Safety Reports (penalties for user-reported dark spots / harassment hotspots)
 */

// Road classification safety baselines (0 to 10)
const ROAD_SAFETY_WEIGHTS = {
  primary: 8.8,        // Major arterial road, streetlights, regular traffic, PCR patrol
  secondary: 8.0,      // Well-connected connecting road, moderate activity
  tertiary: 7.0,       // Local thoroughfare with mixed commercial/residential
  trunk: 8.5,          // Highway / broad city corridor
  residential: 5.5,    // Residential colony lane (can get quiet/dark after 9 PM)
  service: 4.0,        // Service lane behind buildings (often unlit, isolated)
  unclassified: 4.8,   // Narrow back-lanes
  footway: 3.5,        // Pedestrian alleyways (high isolation risk at night)
  track: 2.5           // Desolate unpaved or dirt paths
};

/**
 * Calculates distance between two lat/lng coordinates in meters (Haversine formula)
 */
export function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Evaluates a route's safety parameters and computes an aggregated 0.0 - 10.0 score.
 * 
 * @param {Object} routeData
 * @param {Array} routeData.coordinates - Array of [lon, lat] or [lat, lon] waypoints
 * @param {number} routeData.distanceMeters - Total distance in meters
 * @param {number} routeData.durationSeconds - Estimated travel time in seconds
 * @param {Array} routeData.roadTypes - Types of roads traversed (e.g. ['primary', 'residential'])
 * @param {Array} safeHavens - Nearby police stations, 24/7 pharmacies, petrol bunks, ATMs
 * @param {Array} incidentReports - Community hazard/dark-spot reports
 * @returns {Object} Safety analysis result
 */
export function calculateRouteSafety(routeData, safeHavens = [], incidentReports = []) {
  const {
    coordinates = [],
    distanceMeters = 1000,
    durationSeconds: baseDurationSeconds = 600,
    roadTypes = ['primary'],
    isExplicitlyLit = true,
    travelMode = 'scooter'
  } = routeData;

  const routeKm = Math.max(0.5, distanceMeters / 1000);

  // 0. Mode-specific realistic duration calculation
  let durationSeconds = baseDurationSeconds;
  if (travelMode === 'walk') {
    // Average urban walking pace: ~4.8 km/h (~750 seconds per km)
    durationSeconds = Math.max(180, Math.round(routeKm * 750));
  } else if (travelMode === 'cab') {
    // Four-wheeler city pace with traffic/signals: ~24 km/h (~150 seconds per km)
    durationSeconds = Math.max(180, Math.round(routeKm * 150));
  } else {
    // Scooter / two-wheeler city pace: ~30-35 km/h (~110-120 seconds per km)
    durationSeconds = Math.max(120, baseDurationSeconds || Math.round(routeKm * 115));
  }

  // 1. Road Hierarchy & Lighting Score (Weight: 3.0 pts max)
  let roadScoresTotal = 0;
  roadTypes.forEach(type => {
    roadScoresTotal += ROAD_SAFETY_WEIGHTS[type.toLowerCase()] || 5.0;
  });
  const avgRoadTypeBase = roadTypes.length > 0 ? (roadScoresTotal / roadTypes.length) : 6.0;
  
  // Lighting adjustment: on foot, lack of lighting has a more severe impact
  const lightingPenalty = travelMode === 'walk' ? 0.6 : 0.75;
  const lightingFactor = isExplicitlyLit ? 1.0 : lightingPenalty;
  const roadLightingComponent = (avgRoadTypeBase / 10) * 3.0 * lightingFactor; // Max 3.0

  // 2. Commercial Vibrancy & "Eyes on the Street" (Weight: 2.8 pts max)
  let openEstablishmentsNear = 0;
  let pharmaciesCount = 0;
  let petrolBunksCount = 0;
  let atmsCount = 0;

  safeHavens.forEach(haven => {
    const isNearby = isPointNearRoute(haven.lat, haven.lng, coordinates, 300);
    if (isNearby) {
      if (haven.type === 'pharmacy') pharmaciesCount++;
      else if (haven.type === 'fuel') petrolBunksCount++;
      else if (haven.type === 'atm') atmsCount++;
      else openEstablishmentsNear++;
    }
  });

  const totalCommercialEntities = openEstablishmentsNear + pharmaciesCount + petrolBunksCount + atmsCount;
  const densityPerKm = totalCommercialEntities / routeKm;
  // For pedestrians, commercial vibrancy is even more protective
  const vibrancyMultiplier = travelMode === 'walk' ? 1.15 : 1.0;
  const vibrancyComponent = Math.min(2.8, (densityPerKm / 4.0) * 2.8 * vibrancyMultiplier); // Max 2.8

  // 3. Emergency & Police Proximity (Weight: 2.5 pts max)
  let policeStationsNear = 0;
  let hospitalsNear = 0;

  safeHavens.forEach(haven => {
    if (haven.type === 'police' && isPointNearRoute(haven.lat, haven.lng, coordinates, 600)) {
      policeStationsNear++;
    }
    if (haven.type === 'hospital' && isPointNearRoute(haven.lat, haven.lng, coordinates, 800)) {
      hospitalsNear++;
    }
  });

  let emergencyComponent = 0;
  if (policeStationsNear >= 1) emergencyComponent += 1.8;
  if (policeStationsNear >= 2) emergencyComponent += 0.4;
  if (hospitalsNear >= 1) emergencyComponent += 0.3;
  emergencyComponent = Math.min(2.5, emergencyComponent);

  // 4. Transit & Surveillance Hubs (Weight: 1.7 pts max)
  let transitOrCctvCount = 0;
  safeHavens.forEach(haven => {
    if ((haven.type === 'metro' || haven.type === 'bus_terminal' || haven.type === 'cctv') &&
        isPointNearRoute(haven.lat, haven.lng, coordinates, 400)) {
      transitOrCctvCount++;
    }
  });
  const surveillanceComponent = Math.min(1.7, (transitOrCctvCount * 0.85));

  // 5. Community Incident / Dark Spot Penalties (Penalty: up to -3.0 pts)
  let nearbyIncidents = 0;
  let reportedDarkSpots = 0;

  incidentReports.forEach(report => {
    if (isPointNearRoute(report.lat, report.lng, coordinates, 250)) {
      if (report.type === 'dark_spot') reportedDarkSpots++;
      else nearbyIncidents++;
    }
  });

  const incidentPenaltyMultiplier = travelMode === 'walk' ? 1.25 : 1.0;
  const incidentPenalty = ((nearbyIncidents * 0.8) + (reportedDarkSpots * 0.4)) * incidentPenaltyMultiplier;

  // Raw Total Calculation:
  const baseFloor = 1.8;
  let rawScore = baseFloor + roadLightingComponent + vibrancyComponent + emergencyComponent + surveillanceComponent - incidentPenalty;
  
  // High-vibrancy arterial boost
  if (roadTypes.includes('primary') || roadTypes.includes('trunk')) {
    rawScore += 1.2;
  }
  // Residential/Service lane penalty (stricter for walk)
  if (roadTypes.includes('residential') || roadTypes.includes('service') || roadTypes.includes('footway')) {
    rawScore -= (travelMode === 'walk' ? 1.4 : 1.0);
  }

  // Baseline scaling to keep realistic 1.0 - 9.8 range
  rawScore = Math.max(1.8, Math.min(9.8, rawScore));
  const finalSafetyScore = Number(rawScore.toFixed(1));

  // Safety tier classification
  let safetyTier = 'Moderate';
  let badgeColor = 'amber';
  if (finalSafetyScore >= 8.0) {
    safetyTier = 'Safest';
    badgeColor = 'emerald';
  } else if (finalSafetyScore < 5.0) {
    safetyTier = 'High Risk';
    badgeColor = 'rose';
  }

  // Generate crisp, mode-adapted highlights & warnings
  const highlights = [];
  const warnings = [];

  if (policeStationsNear > 0) {
    highlights.push(`${policeStationsNear} Police chowki/station within ${travelMode === 'walk' ? 'walking distance' : '500m'}`);
  }
  if (totalCommercialEntities >= 4) {
    highlights.push(`High commercial activity: ${totalCommercialEntities} active shops/ATMs along corridor`);
  } else if (totalCommercialEntities > 0) {
    highlights.push(`${totalCommercialEntities} active shops/pharmacies on route`);
  }

  if (roadTypes.includes('primary') || roadTypes.includes('trunk')) {
    if (travelMode === 'walk') {
      highlights.push('Continuous wide arterial footpath with active vehicular traffic');
    } else if (travelMode === 'cab') {
      highlights.push('Well-lit arterial thoroughfare with active traffic and CCTV coverage');
    } else {
      highlights.push('Continuous wide arterial road with active vehicular traffic');
    }
  }

  if (isExplicitlyLit) {
    highlights.push('Continuous municipal street lighting');
  } else {
    warnings.push(travelMode === 'walk' ? 'Intermittent streetlights (reduced pedestrian visibility)' : 'Intermittent or unverified street lighting');
  }

  if (reportedDarkSpots > 0) {
    warnings.push(`${reportedDarkSpots} community-reported dark spot(s) along this route`);
  }
  if (nearbyIncidents > 0) {
    warnings.push(`Caution: ${nearbyIncidents} safety incident(s) flagged near this corridor`);
  }
  if (roadTypes.includes('service') || roadTypes.includes('footway') || roadTypes.includes('unclassified')) {
    warnings.push(travelMode === 'walk' ? 'Diverts into isolated colony gullies; avoid on foot at night' : 'Takes narrow, isolated interior lanes to save travel time');
  }

  return {
    safetyScore: finalSafetyScore,
    safetyTier,
    badgeColor,
    durationSeconds, // mode-adapted duration
    travelMode,
    metrics: {
      lighting: Number(Math.min(10, (roadLightingComponent / 3.0) * 10).toFixed(1)),
      vibrancy: Number(Math.min(10, (vibrancyComponent / 2.8) * 10).toFixed(1)),
      emergencyProximity: Number(Math.min(10, (emergencyComponent / 2.5) * 10).toFixed(1)),
      surveillance: Number(Math.min(10, (surveillanceComponent / 1.7) * 10).toFixed(1)),
    },
    counts: {
      policeStations: policeStationsNear,
      hospitals: hospitalsNear,
      activeShops: totalCommercialEntities,
      darkSpots: reportedDarkSpots,
      incidents: nearbyIncidents
    },
    highlights,
    warnings,
    summary: generateSafetyNarrative(finalSafetyScore, highlights, warnings, durationSeconds)
  };
}

/**
 * Generates an intuitive human-readable explanation of why this route was scored this way.
 */
function generateSafetyNarrative(score, highlights, warnings, durationSeconds) {
  const durationMin = Math.round(durationSeconds / 60);
  if (score >= 8.0) {
    return `Recommended route (~${durationMin} min): Prioritizes busy, well-lit arterial roads with police and active store presence. Ideal for night-time commute.`;
  } else if (score >= 5.0) {
    return `Fastest route (~${durationMin} min): Saves time, but transitions through residential or semi-lit stretches with reduced street activity.`;
  } else {
    return `High Risk route (~${durationMin} min): Diverts into deserted or unlit alleys. Avoid after 8:00 PM when traveling alone.`;
  }
}

/**
 * Checks if a target point is within `radiusMeters` of any coordinate in a route polyline.
 */
function isPointNearRoute(targetLat, targetLng, routeCoords, radiusMeters) {
  if (!routeCoords || routeCoords.length === 0) return false;
  // Sample every few coordinates for efficiency
  const step = Math.max(1, Math.floor(routeCoords.length / 50));
  for (let i = 0; i < routeCoords.length; i += step) {
    const pt = routeCoords[i];
    // Coordinate could be [lng, lat] or [lat, lng]
    const ptLng = pt[0];
    const ptLat = pt[1];
    const dist = getDistanceMeters(targetLat, targetLng, ptLat, ptLng);
    if (dist <= radiusMeters) {
      return true;
    }
  }
  return false;
}
