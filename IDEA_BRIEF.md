# SafeRoute — Idea Brief
**Techfest 2026-27 | Campus to Cloud Hackathon sponsored by AWS**  
**Category:** Bharat Impact (Everyday Systems for India)

---

## 1. Problem Statement
Every night across Indian cities and towns, millions of women, students, and solo commuters return home feeling anxious and unsafe. Over **70% of women traveling alone at night report feeling unsafe on streets**, with thousands of harassment cases reported annually. 

Despite advances in consumer technology, **all mainstream navigation systems (Google Maps, Apple Maps) optimize for a single metric: speed.** To shave off 2–3 minutes, traditional GPS algorithms regularly route pedestrians and two-wheelers through pitch-dark back alleys, deserted service roads, unlit flyover underpasses, and isolated bypasses with zero open establishments.

## 2. Who It's For
- **Women & Solo Commuters**: Night-shift professionals (healthcare workers, BPO/IT staff, retail workers), university students returning from campus/libraries, and solo travelers.
- **Urban Commuters across Bharat**: Anyone walking, riding a two-wheeler, or taking public transit through unfamiliar or poorly lit neighborhoods.
- **Civic & Emergency Guardians**: Local police chowkis and emergency responders looking to map unlit stretches and hazard hotspots.

## 3. The SafeRoute Solution
**SafeRoute is Bharat’s first safety-prioritized navigation system.** Instead of calculating the fastest path, SafeRoute calculates and visualizes the **Safest Route** using a proprietary **0 to 10 Bharat Safety Index**.

When a user enters their origin and destination:
1. **Multi-Route Generation**: SafeRoute generates candidate routes (The Safe Corridor, The Shortest Cut, and Commercial Connectors).
2. **0–10 Safety Index Evaluation**: The corridor is analyzed against five distinct safety vectors:
   - **Commercial Vibrancy ("Eyes on the Street")**: Density of active evening businesses (24/7 pharmacies, petrol bunks, ATMs, grocery/kirana stores, eateries).
   - **Road Hierarchy & Lighting**: Broad, well-lit arterial roads (`primary`, `trunk`) with vehicular headlights and municipal lighting vs. isolated narrow gullies (`service`, `residential`, `footway`).
   - **Guardian Proximity**: Proximity to nearest police stations/chowkis, PCR patrol points, and 24/7 emergency hospitals.
   - **Surveillance & Transit Nodes**: Metro gates, bus terminals, and CCTV surveillance presence.
   - **Community Incident Reports**: Dynamic penalty for crowdsourced dark spots, broken lights, or harassment alerts.
3. **Intuitive Visual Guidance**: The safest corridor is highlighted in emerald green with explicit trade-off transparency (e.g. *"Takes +3 min longer, but 8.6/10 safety score with continuous lighting & 2 open pharmacies"*).
4. **Emergency SOS & Safe Havens**: Integrated 1-click SOS broadcasting to emergency contacts via AWS SNS and immediate dialer for National Emergency 112 and Women Helpline 1091.

## 4. Measurable Real-World Impact
- **Crime & Harassment Prevention**: By guiding commuters through active, observed streets, SafeRoute eliminates the primary vulnerability factor: isolation.
- **Psychological Peace of Mind**: Transparency on *why* a route is safer empowers women to travel independently without constant fear.
- **Civic Actionability**: The crowdsourced hazard data highlights broken infrastructure for municipal corporations and police patrol allocation.
