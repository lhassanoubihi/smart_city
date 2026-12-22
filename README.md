# The Smart City

An interactive 3D city diorama built with React, React Three Fiber, Three.js, Zustand and Tailwind CSS. It is a local, responsive simulation of the ten IoT + Machine Learning projects in `iot cours.pdf`: smart homes and a smart factory are part of one connected city, not a single-house demo.

## Run

```bash
cd /home/user/smart_city
npm install
npm run dev
```

The Vite server listens on `0.0.0.0:5173`. For a production check:

```bash
npm run typecheck
npm run build
```

The production build is a single self-contained `dist/index.html`. Fonts and textures are local/procedural; the demo does not require a cloud service at runtime.

## The city

- **Meadow Row — project 01, Smart Home:** five houses, presence/light/gas sensing, RFID door, lighting and HVAC controls.
- **Glass Fields — project 02, Smart Agriculture:** two greenhouses, crop rows, soil/tank probes, irrigation and grow lights.
- **Civic Heart — projects 03, 04, 06 and 07:** Smart Store checkout, Smart Studio activity modes, a connected care room, a Smart School, clinic, clock tower, CCTV and an autonomous shuttle stop.
- **Transit Court — project 05, Smart Parking:** parking bays, occupancy LEDs, HC-SR04-style sensors, EV chargers, a barrier and a shuttle stop.
- **Foundry Yards — project 08, Smart Factory:** assembly line, conveyor, press, vibration/temperature sensing, high-bay lights and an Isolation Forest watchdog.
- **Solar Ridge — project 09, Smart Energy:** solar panels, wind turbines, battery stacks, inverter and a live energy/forecast dashboard.
- **Air Garden — project 10, Smart Environment:** park, pond, weather mast, anemometer, air-quality display and environmental alerts.

The words **THE SMART CITY** are actual raised 3D block geometry on the front nameplate of the plinth. No font file or external text renderer is needed.

## Controls

- Drag to orbit, scroll/pinch to zoom. Click a district or a building to fly the camera to it.
- Use the floating pins to open an equipment row in the **Systems** tab.
- **City** contains five whole-city moments, climate controls and district navigation.
- **Systems** contains all 21 equipment rows with type-specific controls.
- **Energy** contains the 24-hour chart, live demand, renewable share, district breakdown, cost and load prediction.
- **Network** contains the MQTT contract, live message feed, sensor readings, ML models, RFID events, alerts and REST endpoints.
- Day / Dusk / Night changes the CSS sky, sun/moon, stars, scene lights and exposure.

The simulation ticks every 2.5 seconds. It is deliberately local: MQTT/REST payloads and the database/ML contracts are represented in the UI, but no real broker, database or cloud credentials are required.

## Wokwi + HiveMQ course deliverable

The complete single-board course package is in [`wokwi/`](wokwi/README.md): the
combined `diagram.json`, ESP32 `sketch.ino`, pinned Arduino libraries, full French
cahier des charges, cabling table, local secrets template and a Wokwi CLI scenario.
It supports local Serial simulation and authenticated MQTT over TLS when local
credentials are supplied. No broker credentials are stored in the repository.

The React dashboard remains usable without a broker. For real dashboard commands,
copy `.env.example` to `.env`, fill only the server-side HiveMQ values locally, and
run `npm run mqtt-proxy` together with `npm run dev`. The browser uses only the
same-origin `/api/mqtt` proxy. The verification proxy was stopped after testing so
the preview does not leave an unauthenticated endpoint exposed; start it explicitly
with `npm run mqtt-proxy` in a trusted local environment. The dashboard
typecheck/production build and both firmware compile modes have been verified; Wokwi
simulation and a live HiveMQ round trip are not claimed without their required local
authorization and credentials. See the Wokwi guide for import, ADC scaling, safety
and validation steps.

## IoT course contract

The dashboard uses the course's `iot/groupeXX/` convention. This demo uses `iot/groupe07/` as its example group:

| Topic | Purpose |
| --- | --- |
| `telemetry` | sensor JSON measurements |
| `status` | node availability and last-will status |
| `alerts` | threshold and anomaly alerts |
| `rfid` | fictitious badge events |
| `commands` | authorised commands |
| `ack` | command receipts |
| `predictions` | model version, score and timestamp |

REST endpoints represented in the control room:

```text
GET  /api/measurements/history
GET  /api/predictions
POST /api/commands
POST /api/auth/login
GET  /api/events
```

The data model called out in the course is also documented here: `devices`, `measurements`, `users`, `cards`, `events`, `commands`, and `predictions`, with timestamped measurements and foreign keys/indexes for a real deployment.

## Machine learning coverage

The UI includes baseline/model comparisons for occupancy classification, soil-moisture regression, spindle anomaly detection, city-load regression, store-queue prediction, studio activity classification, care-room comfort anomalies, school occupancy, and next-hour temperature. A production implementation should export the trained scikit-learn estimator, keep a chronological train/validation/test split, and expose inference through the predictions API. The values in this diorama are clearly labelled as a local simulation, not a claim of production model validation.

## Source layout

```text
src/
  data.ts                 districts, 21 systems, sensors, scenes, MQTT and ML catalogues
  store.ts                Zustand state and deterministic simulation ticks
  energy.ts               demand, generation, tariff and forecast helpers
  components/             scene card, control room, charts, icons and accessible controls
  scene/
    SceneCanvas.tsx       renderer, lighting rig and camera flights
    Diorama.tsx           city composition and DOM pin projection
    Letters.tsx           raised 3D city name
    Houses.tsx            smart homes
    Industry.tsx          smart factory
    EnergyFarm.tsx        solar/wind/battery district
    Agriculture.tsx       smart greenhouse district
    Parking.tsx           smart parking district
    Garden.tsx            environmental station and park
    Civic.tsx             store, studio, care, school and civic systems
    Traffic.tsx           moving cars and shuttle
```
