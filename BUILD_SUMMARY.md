# SafeRoute — Build Summary
**Techfest 2026-27 | Campus to Cloud Hackathon sponsored by AWS**

---

## 1. AWS Cloud Architecture & Services Used

SafeRoute is engineered as a **100% serverless, cloud-native architecture** designed specifically to run reliably within the **AWS Free Tier**.

```
  [ Commuter Web / Mobile Client ]
                 │
                 ▼
  [ AWS Amplify / Amazon S3 + CloudFront ]  <-- Static Web Edge Hosting
                 │
                 ▼
     [ Amazon API Gateway (HTTP) ]         <-- Serverless API Gateway
                 │
                 ▼
       [ AWS Lambda Function ]             <-- Node.js 20 Serverless Compute
                 │
   ┌─────────────┼──────────────┬──────────────┐
   ▼             ▼              ▼              ▼
[DynamoDB]  [DynamoDB]     [AWS SNS]      [Amazon Location / OSM]
(Reports)   (Safe Havens)  (Emergency)    (Corridor Geo-Enrichment)
```

### Detailed Service Breakdown:

| AWS Service | Why We Chose It | Free Tier Alignment |
|---|---|---|
| **AWS Lambda** | Executes the 0–10 Safety Scoring Engine on demand. Eliminates server management and cold costs, scaling instantly during peak night commute hours. | 1,000,000 free invocations/month |
| **Amazon API Gateway** | Provides low-latency HTTP REST API endpoints with built-in CORS, throttling, and SSL termination. | 1,000,000 free calls/month |
| **Amazon DynamoDB** | Ultra-low latency NoSQL database storing crowdsourced hazard reports and verified safe havens (police stations, 24/7 pharmacies, petrol pumps). | 25 GB storage + 25 WCU/RCU forever free |
| **AWS Amplify / S3 + CloudFront** | Distributes the React + MapLibre GL frontend across global edge locations with automatic HTTPS. | 15 GB data transfer + 5 GB storage free |
| **Amazon SNS (Simple Notification Service)** | Powers the Emergency SOS broadcast, dispatching instant SMS/notifications to trusted contacts and nearest patrol points. | 1,000,000 mobile push notifications free |

---

## 2. Technical Stack & Implementation Details

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, MapLibre GL JS (high-performance vector map rendering).
- **Backend**: Node.js 20, Express (wrapped with `@vendia/serverless-express` for zero-overhead Lambda execution).
- **AWS SDK**: AWS SDK for JavaScript v3 (`@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`, `@aws-sdk/client-location`).
- **Geospatial & Safety Engine**: Haversine distance calculations, corridor buffering, road hierarchy weighting, and multi-criteria decision analysis.

---

## 3. Cost & Scalability Analysis

- **Operational Cost**: **$0.00 / month** on AWS Free Tier for current usage and demo evaluation.
- **Estimated Cost at Scale (100,000 daily active commuters)**: Less than **$12 / month** due to serverless pay-per-request pricing and edge-cached tile rendering.
