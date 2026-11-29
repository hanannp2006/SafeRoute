# Deploying SafeRoute to AWS Free Tier

This guide explains how to deploy **SafeRoute** onto your AWS Free Tier account.

---

## Architecture Overview (100% Free Tier)

| Service | Role | Free Tier Allowance |
|---|---|---|
| **AWS Amplify Hosting** or **S3 + CloudFront** | Hosts the React / MapLibre frontend | 1,000 build mins/month, 5 GB storage, 15 GB data transfer |
| **AWS Lambda** | Runs the 0–10 Safety Scoring Engine & APIs | 1,000,000 requests/month forever free |
| **Amazon API Gateway** | HTTP REST API endpoints | 1,000,000 API calls/month free for 12 months |
| **Amazon DynamoDB** | Stores crowd-sourced safety reports & safe havens | 25 GB storage + 25 WCU / 25 RCU forever free |

---

## Option A: 1-Click Frontend Deployment with AWS Amplify (Easiest)

1. Push this repository to GitHub.
2. Sign in to the **[AWS Management Console](https://console.aws.amazon.com/)**.
3. Search for **AWS Amplify** and click **Create new app**.
4. Select **GitHub** as the source repository and choose `SafeRoute`.
5. In build settings:
   - App root: `client`
   - Build command: `npm run build`
   - Output directory: `dist`
6. Click **Save and Deploy**. In ~2 minutes, AWS Amplify will provide a live public HTTPS URL (e.g. `https://main.d123456.amplifyapp.com`) that you can submit for Demo Day!

---

## Option B: Deploy Backend with AWS SAM / CloudFormation

1. Install [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) or use AWS CloudShell in your browser.
2. From the `aws/` directory, run:
   ```bash
   sam build
   sam deploy --guided
   ```
3. SAM will automatically provision:
   - `SafeRoute-Reports` DynamoDB table
   - `SafeRoute-Havens` DynamoDB table
   - Lambda function with Express handler
   - API Gateway HTTP endpoint
4. Copy the output `ApiEndpoint` URL and paste it into `client/.env.production`:
   ```env
   VITE_API_URL=https://<your-api-id>.execute-api.ap-south-1.amazonaws.com
   ```

---

## Local Development Verification

To run both frontend and backend locally before deploying:

1. **Terminal 1 (Backend API)**:
   ```bash
   npm run dev:server
   ```
   Runs on `http://localhost:5000`.

2. **Terminal 2 (Frontend Client)**:
   ```bash
   npm run dev:client
   ```
   Opens on `http://localhost:5173` with automatic hot-reloading and proxying to backend!
