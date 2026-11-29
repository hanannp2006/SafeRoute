/**
 * AWS DynamoDB Client & Storage Layer for SafeRoute
 * 
 * Provides production-ready integration with Amazon DynamoDB,
 * with a built-in memory/cache fallback for local development without credentials.
 */
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { 
  DynamoDBDocumentClient, 
  ScanCommand, 
  PutCommand, 
  UpdateCommand 
} from '@aws-sdk/lib-dynamodb';

const REGION = process.env.AWS_REGION || 'ap-south-1'; // Mumbai region for India
const HAS_AWS_CREDS = Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);

let ddbDocClient = null;

if (HAS_AWS_CREDS) {
  try {
    const client = new DynamoDBClient({ region: REGION });
    ddbDocClient = DynamoDBDocumentClient.from(client);
    console.log(`[DynamoDB] Connected to Amazon DynamoDB in ${REGION}`);
  } catch (err) {
    console.warn(`[DynamoDB] Could not initialize AWS DynamoDB:`, err.message);
  }
}

// In-memory seed data for Indian cities (Mumbai, Delhi, Bengaluru, etc.)
// Ensures demo runs seamlessly out of the box even before AWS deployment!
const defaultSafeHavens = [
  // Mumbai / Bandra - Kurla / Powai (near IIT Bombay)
  { id: 'sh-1', name: 'Powai Police Station', type: 'police', lat: 19.1235, lng: 72.9105, address: 'Near IIT Main Gate, Powai, Mumbai', open24Hours: true },
  { id: 'sh-2', name: 'Apollo 24/7 Pharmacy', type: 'pharmacy', lat: 19.1190, lng: 72.9065, address: 'Central Avenue, Hiranandani Gardens', open24Hours: true },
  { id: 'sh-3', name: 'Indian Oil Petrol Bunk & Convenience', type: 'fuel', lat: 19.1250, lng: 72.9150, address: 'JVLR Road, Powai', open24Hours: true },
  { id: 'sh-4', name: 'IIT Bombay Campus Security Gate', type: 'police', lat: 19.1334, lng: 72.9133, address: 'Main Gate, IIT Bombay', open24Hours: true },
  { id: 'sh-5', name: 'HDFC 24/7 ATM with Security Guard', type: 'atm', lat: 19.1175, lng: 72.9080, address: 'Galleria Mall Road, Powai', open24Hours: true },
  { id: 'sh-6', name: 'Dr. L H Hiranandani Hospital (24/7 ER)', type: 'hospital', lat: 19.1158, lng: 72.9125, address: 'Hillside Avenue, Hiranandani', open24Hours: true },
  { id: 'sh-7', name: 'Kanjurmarg Metro / Railway Station Hub', type: 'metro', lat: 19.1298, lng: 72.9280, address: 'LBS Marg, Kanjurmarg West', open24Hours: true },
  
  // Delhi NCR (Connaught Place / South Delhi)
  { id: 'sh-10', name: 'Connaught Place Police Station', type: 'police', lat: 28.6328, lng: 77.2197, address: 'Inner Circle, CP, New Delhi', open24Hours: true },
  { id: 'sh-11', name: 'MedPlus 24/7 Chemist', type: 'pharmacy', lat: 28.6310, lng: 77.2170, address: 'Barakhamba Road, New Delhi', open24Hours: true },
  { id: 'sh-12', name: 'Rajiv Chowk Metro Security Hub', type: 'metro', lat: 28.6328, lng: 77.2195, address: 'Gate 4, Rajiv Chowk Metro', open24Hours: true },

  // Bengaluru (Koramangala / Indiranagar)
  { id: 'sh-20', name: 'Koramangala Police Station', type: 'police', lat: 12.9352, lng: 77.6245, address: '80 Feet Road, 4th Block, Koramangala', open24Hours: true },
  { id: 'sh-21', name: 'Trust Chemists 24/7', type: 'pharmacy', lat: 12.9340, lng: 77.6190, address: '1st Cross, Koramangala', open24Hours: true },
  { id: 'sh-22', name: 'HP Auto Care Petrol Pump (Lit & Guarded)', type: 'fuel', lat: 12.9380, lng: 77.6270, address: 'Intermediate Ring Road, Bengaluru', open24Hours: true }
];

const defaultReports = [
  {
    id: 'rep-1',
    type: 'dark_spot',
    title: 'Streetlights not working for 400m',
    description: 'Pitch dark stretch behind the railway underpass. No visible shops.',
    lat: 19.1210,
    lng: 72.9215,
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
    upvotes: 18,
    status: 'active'
  },
  {
    id: 'rep-2',
    type: 'harassment',
    title: 'Catcalling reported near deserted godown',
    description: 'Group of men loitering near the empty plot. Strongly advise avoiding this side street after 8 PM.',
    lat: 19.1275,
    lng: 72.9220,
    timestamp: new Date(Date.now() - 3600000 * 12).toISOString(),
    upvotes: 34,
    status: 'active'
  },
  {
    id: 'rep-3',
    type: 'safe_haven',
    title: '24-hour illuminated chai tapri & taxi stand',
    description: 'Friendly vendor and always 3-4 auto-rickshaws waiting here, well-lit corner.',
    lat: 19.1180,
    lng: 72.9090,
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
    upvotes: 42,
    status: 'verified'
  }
];

let memorySafeHavens = [...defaultSafeHavens];
let memoryReports = [...defaultReports];

/**
 * Get all safe havens (from DynamoDB if available, otherwise in-memory store)
 */
export async function getSafeHavens() {
  if (ddbDocClient && process.env.DYNAMODB_HAVENS_TABLE) {
    try {
      const command = new ScanCommand({ TableName: process.env.DYNAMODB_HAVENS_TABLE });
      const res = await ddbDocClient.send(command);
      if (res.Items && res.Items.length > 0) return res.Items;
    } catch (e) {
      console.warn('[DynamoDB] Error reading Havens table, falling back to local store:', e.message);
    }
  }
  return memorySafeHavens;
}

/**
 * Get all community reports
 */
export async function getCommunityReports() {
  if (ddbDocClient && process.env.DYNAMODB_REPORTS_TABLE) {
    try {
      const command = new ScanCommand({ TableName: process.env.DYNAMODB_REPORTS_TABLE });
      const res = await ddbDocClient.send(command);
      if (res.Items && res.Items.length > 0) return res.Items;
    } catch (e) {
      console.warn('[DynamoDB] Error reading Reports table, falling back to local store:', e.message);
    }
  }
  return memoryReports;
}

/**
 * Add a new community report (stored in DynamoDB or memory)
 */
export async function createReport(reportData) {
  const newReport = {
    id: 'rep-' + Date.now(),
    type: reportData.type || 'dark_spot', // 'dark_spot' | 'harassment' | 'isolated' | 'safe_haven'
    title: reportData.title || 'Community Observation',
    description: reportData.description || '',
    lat: Number(reportData.lat),
    lng: Number(reportData.lng),
    timestamp: new Date().toISOString(),
    upvotes: 1,
    status: 'active'
  };

  if (ddbDocClient && process.env.DYNAMODB_REPORTS_TABLE) {
    try {
      const command = new PutCommand({
        TableName: process.env.DYNAMODB_REPORTS_TABLE,
        Item: newReport
      });
      await ddbDocClient.send(command);
      console.log('[DynamoDB] Successfully saved report to AWS DynamoDB:', newReport.id);
      return newReport;
    } catch (e) {
      console.warn('[DynamoDB] Failed to write report to DynamoDB, storing in memory:', e.message);
    }
  }

  memoryReports.unshift(newReport);
  return newReport;
}

/**
 * Upvote a community report to increase confidence
 */
export async function upvoteReport(reportId) {
  const report = memoryReports.find(r => r.id === reportId);
  if (report) {
    report.upvotes += 1;
    return report;
  }
  return null;
}
