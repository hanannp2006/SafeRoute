import { getSafeRouteComparison } from './routesProvider.js';
import { getSafeHavens, getCommunityReports, createReport } from './db.js';

async function runTests() {
  console.log('--- Testing SafeRoute Backend Engine ---');
  
  // 1. Check Havens & Reports
  const havens = await getSafeHavens();
  console.log(`Loaded ${havens.length} Safe Havens (Police, 24/7 Med, Fuel, ATMs)`);

  const reports = await getCommunityReports();
  console.log(`Loaded ${reports.length} Community Safety Reports`);

  // 2. Test Route Calculation & 0-10 Safety Scoring
  const origin = { name: 'Kanjurmarg Station (West)', lat: 19.1298, lng: 72.9280 };
  const destination = { name: 'IIT Bombay Main Gate', lat: 19.1334, lng: 72.9133 };

  console.log(`Calculating routes between ${origin.name} and ${destination.name}...`);
  const comparison = await getSafeRouteComparison(origin, destination);

  console.log(`Generated ${comparison.routes.length} route alternatives:`);
  comparison.routes.forEach(r => {
    console.log(`- ${r.name} (${r.routeType}): Score ${r.safety.safetyScore}/10 | Duration: ${r.durationFormatted} | Distance: ${r.distanceFormatted}`);
    console.log(`  Highlights: ${r.safety.highlights.join('; ')}`);
    if (r.safety.warnings.length) {
      console.log(`  Warnings: ${r.safety.warnings.join('; ')}`);
    }
  });

  console.log(`\nSafest Route ID: ${comparison.safestRouteId} (Tradeoff: +${comparison.timeTradeoffMinutes} min)`);
  console.log('--- All Engine Tests Passed Successfully! ---');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
