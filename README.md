# 🛡️ SafeRoute — Safety-First Navigation for Bharat
### Techfest 2026-27 | Campus to Cloud Hackathon sponsored by AWS (IIT Bombay)

[![AWS Cloud](https://img.shields.io/badge/AWS-Free%20Tier%20Serverless-orange?logo=amazon-aws)](https://aws.amazon.com/)
[![React](https://img.shields.io/badge/Frontend-React%20%2B%20Tailwind%20%2B%20MapLibre-61DAFB?logo=react)](https://reactjs.org/)
[![NodeJS](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express%20%2B%20Lambda-339933?logo=node.js)](https://nodejs.org/)
[![DynamoDB](https://img.shields.io/badge/Database-Amazon%20DynamoDB-4053D6?logo=amazondynamodb)](https://aws.amazon.com/dynamodb/)

> **"Traditional navigation apps optimize for speed. SafeRoute optimizes for life."**

---

## 📌 Problem Context
Over **70% of women in India report feeling unsafe while traveling alone at night**. All mainstream consumer navigation tools (Google Maps, Apple Maps) optimize exclusively for **time**—frequently sending pedestrians and solo commuters through pitch-dark back alleys, unlit flyover underpasses, and isolated service lanes just to shave off 2 minutes.

## 🚀 The Solution: SafeRoute
SafeRoute computes and ranks navigation corridors based on a **0 to 10 Bharat Safety Index**, prioritizing well-lit, vibrant, and guardian-protected routes over dangerous shortcuts.

---

## 🌟 Core Features

- **🛡️ 0 to 10 Bharat Safety Scoring**: Comprehensive multi-factor algorithm evaluating:
  - **Commercial Vibrancy (Eyes on the Street)**: 24/7 pharmacies, petrol bunks, ATMs, grocery/kirana stores, and eateries.
  - **Road Classification & Municipal Lighting**: Wide arterial roads vs. narrow, unlit colony alleys.
  - **Guardian Proximity**: Distance to nearest police chowkis, PCR patrol points, and 24/7 emergency hospitals.
  - **Surveillance & Transit**: Metro stations, bus terminals, and CCTV surveillance nodes.
  - **Community Hazard Reports**: Dynamic penalties for crowdsourced dark spots or reported harassment.
- **🗺️ Interactive GPU Map (MapLibre GL)**: Smooth vector map rendering with color-coded safety corridors (Emerald Green for Safe Route, Amber for Fastest Shortcut).
- **🤖 AI Route Safety Intelligence**: Natural language safety summary breaking down the time-vs-safety trade-off in plain terms.
- **📢 Real-time Hazard Crowdsourcing**: Pin unlit stretches and safety alerts stored in Amazon DynamoDB.
- **🚨 1-Click Emergency SOS**: Instant dialer for National Emergency 112 / Women Helpline 1091 and AWS SNS emergency broadcast.

---

## 🏗️ AWS Cloud Architecture (100% Free Tier)

```
[ Commuter Web / Mobile Client ]
               │
               ▼
 [ AWS Amplify / S3 + CloudFront ]  (Static Edge Hosting)
               │
               ▼
   [ Amazon API Gateway (HTTP) ]    (Serverless REST API)
               │
               ▼
     [ AWS Lambda Function ]        (Node.js 20 Serverless Compute)
               │
   ┌───────────┼────────────┬────────────┐
   ▼           ▼            ▼            ▼
[DynamoDB] [DynamoDB]   [AWS SNS]   [Amazon Location]
(Reports)  (Havens)     (Emergency) (Corridor Routing)
```

---

## ⚡ Quick Start (Local Development)

### 1. Install dependencies:
```bash
# In client/
cd client && npm install

# In server/
cd ../server && npm install
```

### 2. Run the application:
```bash
# Terminal 1: Run Backend API (Port 5000)
npm run dev:server

# Terminal 2: Run Frontend Client (Port 5173)
npm run dev:client
```
Open **`http://localhost:5173`** in your browser!

---

## 📁 Repository Structure

```
SafeRoute/
├── client/                 # React 18 + Tailwind CSS + MapLibre GL frontend
│   ├── src/
│   │   ├── components/     # Navbar, MapContainer, RouteSearch, RouteCard, Modals
│   │   ├── App.jsx         # Main App state and routing views
│   │   └── main.jsx
│   └── package.json
├── server/                 # Express + AWS Lambda serverless backend
│   ├── src/
│   │   ├── safetyEngine.js # The 0 to 10 Bharat Safety Scoring algorithm
│   │   ├── routesProvider.js # Route generation and safety enrichment
│   │   ├── db.js           # Amazon DynamoDB integration with fallback
│   │   ├── lambda.js       # AWS Lambda handler (@vendia/serverless-express)
│   │   └── server.js       # Express REST API
│   └── package.json
├── aws/                    # AWS CloudFormation / SAM Infrastructure
│   ├── template.yaml       # AWS SAM Serverless Deployment Template
│   └── deploy.md           # Step-by-step AWS Free Tier deployment guide
├── IDEA_BRIEF.md           # Official Hackathon Idea Brief
├── BUILD_SUMMARY.md        # Official Hackathon AWS Build Summary
├── DEMO_SCRIPT.md          # 3-Minute Video Script for demo submission
└── README.md
```

---

## 🏆 Submission Deliverables Checklist
- [x] **Working Prototype**: Live interactive map with 0–10 safety scoring.
- [x] **Idea Brief**: Complete documentation in [IDEA_BRIEF.md](file:///c:/Users/LENOVO/OneDrive/Desktop/SafeRoute/IDEA_BRIEF.md).
- [x] **Build Summary**: Complete AWS cloud breakdown in [BUILD_SUMMARY.md](file:///c:/Users/LENOVO/OneDrive/Desktop/SafeRoute/BUILD_SUMMARY.md).
- [x] **AWS Free Tier Deployment Ready**: Fully defined in [aws/template.yaml](file:///c:/Users/LENOVO/OneDrive/Desktop/SafeRoute/aws/template.yaml) & [aws/deploy.md](file:///c:/Users/LENOVO/OneDrive/Desktop/SafeRoute/aws/deploy.md).
- [x] **Demo Video Script**: Under 3 minutes in [DEMO_SCRIPT.md](file:///c:/Users/LENOVO/OneDrive/Desktop/SafeRoute/DEMO_SCRIPT.md).
