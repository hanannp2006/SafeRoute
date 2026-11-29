# SafeRoute — 3-Minute Demo Video Script
**Target Duration:** 2 minutes 45 seconds (Under the 3-minute hackathon limit)  
**Objective:** High-impact storytelling, live UI demonstration, and AWS cloud build explanation.

---

### [0:00 - 0:35] The Hook & The Problem in Bharat
- **Visual:** Open with headline statistics on screen: *"70% of women feel unsafe traveling alone at night in Indian cities"*. Show traditional navigation app directing someone through a pitch-dark, deserted back alley.
- **Speaker:**  
  *"Every night across India, millions of women, healthcare workers, and students face a terrifying dilemma. You open your navigation app, and it gives you the 'Fastest Route'. But here’s the flaw: traditional GPS only understands one parameter — **time**.*  
  *It will happily guide a solo woman down a pitch-dark alley, an unlit underpass, or a desolate service road just to save two minutes. For Indian commuters, speed doesn't matter if you don't feel safe.*  
  *We built **SafeRoute**: Bharat’s first safety-prioritized navigation engine."*

---

### [0:35 - 1:40] Live Working Prototype Demonstration
- **Visual:** Switch screen to the live SafeRoute web app showing Mumbai (Powai / IIT Bombay corridor).
- **Speaker:**  
  *"Let's see SafeRoute live. Here we are at Kanjurmarg Station heading to the IIT Bombay Main Gate after 9 PM.*  
  *When we search, instead of just showing the shortest path, SafeRoute calculates and ranks all corridors using our **0 to 10 Bharat Safety Index**.*  
  *[Click on Route 1 - Green]: SafeRoute recommends the **Arterial Corridor**, scoring **8.6 out of 10**. Why? Because it keeps you on broad, continuously lit roads with verified streetlights, passes 4 active 24/7 pharmacies and petrol bunks, and stays within 500 meters of the Powai Police Chowki.*  
  *[Click on Route 2 - Orange]: Notice the fastest route. It saves 3 minutes, but drops to **5.0 out of 10** because it cuts through isolated colony back-lanes with zero open shops.*  
  *Our AI intelligence summary clearly explains the trade-off to the commuter in plain language."*

---

### [1:40 - 2:15] Real-Time Crowdsourcing & Emergency SOS
- **Visual:** Click "Report Hazard" button. Show modal pinning a dark spot. Show the score dynamically adapting. Then click the red "SOS" button.
- **Speaker:**  
  *"Safety isn't static — it's community-driven. If a commuter encounters a broken streetlight or an isolated spot, they can click 'Report Hazard'. This pins the observation instantly and updates our safety model.*  
  *And in any threatening situation, a single tap on the **Emergency SOS** shares live GPS coordinates, dials 112 or Women Helpline 1091, and dispatches an emergency broadcast to trusted contacts."*

---

### [2:15 - 2:45] The AWS Architecture & Impact
- **Visual:** Show the clean AWS architecture diagram (Amplify, API Gateway, Lambda, DynamoDB).
- **Speaker:**  
  *"Under the hood, SafeRoute is built entirely on the **AWS Free Tier**. The frontend is deployed globally via AWS Amplify. The safety scoring engine runs serverless on **AWS Lambda** with **Amazon API Gateway**, while community reports and safe havens are stored in **Amazon DynamoDB** with single-digit millisecond latency.*  
  *SafeRoute transforms navigation from 'how fast can you get there' to 'how safely can you get home'. This is technology built for the India we live in every day.*  
  *Thank you."*
