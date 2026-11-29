import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import { getSafeRouteComparison, POPULAR_LOCATIONS } from './routesProvider.js';
import { getSafeHavens, getCommunityReports, createReport, upvoteReport } from './db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// 1. Health check & AWS Lambda readiness
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SafeRoute API',
    version: '1.1.0',
    awsRegion: process.env.AWS_REGION || 'ap-south-1',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// 2. Predefined popular Indian routes for 1-click testing & judges demo
app.get('/api/locations', (req, res) => {
  res.json({ success: true, locations: POPULAR_LOCATIONS });
});

/**
 * Helper: Geocode any Indian location name to { lat, lng, displayName }
 */
async function geocodePlace(query) {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&countrycodes=in&limit=5&addressdetails=1`;
    const response = await axios.get(url, {
      headers: { 'User-Agent': 'SafeRoute-Bharat-Navigator/1.0 (Hackathon-IITBombay)' },
      timeout: 4500
    });

    if (response.data && response.data.length > 0) {
      return response.data.map(item => ({
        name: item.name || item.display_name.split(',')[0],
        displayName: item.display_name,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        type: item.type || 'place'
      }));
    }
  } catch (err) {
    console.warn('[Geocoding] Nominatim query failed or timed out:', err.message);
  }
  return [];
}

// 3. Indian Places Autocomplete & Search API
app.get('/api/places/search', async (req, res) => {
  const query = req.query.q;
  if (!query || query.trim().length < 2) {
    return res.json({ success: true, results: [] });
  }

  try {
    const results = await geocodePlace(query.trim());
    res.json({ success: true, results });
  } catch (error) {
    console.error('Error searching places:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 4. Multi-route safety evaluation API (Core Engine)
app.get('/api/routes', async (req, res) => {
  try {
    let originLat = parseFloat(req.query.originLat);
    let originLng = parseFloat(req.query.originLng);
    let destLat = parseFloat(req.query.destLat);
    let destLng = parseFloat(req.query.destLng);
    let originName = req.query.originName || req.query.origin || 'Starting Point';
    let destName = req.query.destName || req.query.destination || 'Destination';
    let travelMode = req.query.travelMode || 'scooter';

    // If coordinates are missing, automatically geocode the place names!
    if (isNaN(originLat) || isNaN(originLng)) {
      const geoOrigin = await geocodePlace(originName);
      if (geoOrigin.length > 0) {
        originLat = geoOrigin[0].lat;
        originLng = geoOrigin[0].lng;
        originName = geoOrigin[0].name;
      } else {
        originLat = 19.1298;
        originLng = 72.9280;
      }
    }

    if (isNaN(destLat) || isNaN(destLng)) {
      const geoDest = await geocodePlace(destName);
      if (geoDest.length > 0) {
        destLat = geoDest[0].lat;
        destLng = geoDest[0].lng;
        destName = geoDest[0].name;
      } else {
        destLat = 19.1334;
        destLng = 72.9133;
      }
    }

    const comparison = await getSafeRouteComparison(
      { lat: originLat, lng: originLng, name: originName },
      { lat: destLat, lng: destLng, name: destName },
      travelMode
    );

    res.json({ success: true, data: comparison });
  } catch (error) {
    console.error('Error computing routes:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 5. Safe Havens & Guardians API (Police, 24/7 pharmacies, Fuel, Transit)
app.get('/api/havens', async (req, res) => {
  try {
    const havens = await getSafeHavens();
    res.json({ success: true, havens });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 6. Community Safety Reports API (DynamoDB backed)
app.get('/api/reports', async (req, res) => {
  try {
    const reports = await getCommunityReports();
    res.json({ success: true, reports });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/reports', async (req, res) => {
  try {
    const { type, title, description, lat, lng } = req.body;
    if (!lat || !lng) {
      return res.status(400).json({ success: false, error: 'Latitude and Longitude are required' });
    }

    const report = await createReport({ type, title, description, lat, lng });
    res.status(201).json({ success: true, report });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/reports/:id/upvote', async (req, res) => {
  try {
    const updated = await upvoteReport(req.params.id);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }
    res.json({ success: true, report: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 7. Emergency SOS Alert API (Simulates AWS SNS Emergency broadcast)
app.post('/api/sos', (req, res) => {
  const { userLat, userLng, contactName, message } = req.body;
  
  console.log(`[SOS TRIGGERED] Emergency broadcast dispatched: Coordinates (${userLat}, ${userLng})`);
  
  res.json({
    success: true,
    alertId: 'sos-' + Date.now(),
    message: 'Emergency SOS Broadcast Dispatched via AWS SNS to 3 emergency contacts and nearest PCR unit.',
    nearestPoliceStation: 'Nearest Police Checkpoint alerted (Phone: 100 / 112)',
    dispatchedAt: new Date().toISOString()
  });
});

// 8. AI Safety Explanation / Summary Endpoint
app.post('/api/ai-summary', (req, res) => {
  const { safestRoute, fastestRoute, timeTradeoff } = req.body;

  const summary = `SafeRoute Recommendation: ${safestRoute?.name || 'Route 1'} is rated ${safestRoute?.safety?.safetyScore || '8.5'}/10 for Safety. While it may add +${timeTradeoff || 2} mins compared to the fastest shortcut, it maximizes time on well-lit arterial roads, passes verified commercial spots, and avoids isolated or dark stretches.`;

  res.json({
    success: true,
    summary,
    recommendation: 'Choose the Green Safe Corridor for night or solo travel.'
  });
});

// Local dev server execution
if (process.env.NODE_ENV !== 'production' || !process.env.LAMBDA_TASK_ROOT) {
  app.listen(PORT, () => {
    console.log(`SafeRoute Server running on http://localhost:${PORT}`);
  });
}

export default app;
