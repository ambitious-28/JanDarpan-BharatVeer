# JanDarpan


JanDarpan is an AI-powered political command center that brings together public signals, geographic intelligence, field reports, AI-generated insights, and direct citizen polling into one operational platform.


Instead of checking news, YouTube, social chatter, constituency data, maps, and citizen feedback in separate tools, JanDarpan consolidates them into a single workflow. The platform ingests public data, analyzes sentiment and emotion, maps regional patterns, compares event impact, enables constituency-level monitoring, supports a multilingual AI advisor, and includes a standalone voting and polling subsystem for direct public participation.


## What This Project Does


JanDarpan helps political and governance teams move from reactive monitoring to proactive decision-making.


At a high level, the platform does five things:


1. Collects signals from public and platform sources such as news, YouTube, social feeds, maps, and ground-level reports.
2. Processes those signals through sentiment, emotion, translation, AI-insight, and aggregation services.
3. Stores structured results in PostgreSQL for querying, dashboards, history, and drill-down analysis.
4. Visualizes the intelligence through dashboards, heatmaps, event-impact views, constituency pages, and feedback modules.
5. Provides an interactive layer through the UNITA AI voice assistant and the new voter polling subsystem.


## Core Modules


### 1. Home Command Center
- Central landing page for live political monitoring.
- Shows top-level metrics, news feed, trending issues, videos, and AI insight cards.


### 2. Event Impact Analysis
- Measures how sentiment shifts before and after a political event.
- Compares public mood around rallies, policies, speeches, or controversies.
- Generates AI-backed interpretation and recommended next steps.


### 3. Heatmaps
- Visualizes geographic patterns in sentiment and issue concentration.
- Uses Delhi constituency overlays and optional Google Maps vector boundaries.
- Helps teams see where support, dissatisfaction, or emerging issues are clustering.


### 4. Field Feedback Intelligence
- Collects civic and ground-level complaints or observations.
- Turns raw issue reporting into structured intelligence with severity, categorization, and location.


### 5. Sentiment Intelligence
- Tracks sentiment trends over time.
- Combines article-level and social-content analysis into a broader view of public mood.


### 6. Constituency Dashboard
- Brings together local political context, issues, and sentiment signals for a single constituency.
- Supports drill-down from broad state-level narratives into local ground reality.


### 7. AI Insights
- Uses LLM-backed reasoning to transform raw sentiment data into concise strategy recommendations.
- Surfaces key takeaways, risks, and suggested actions.


### 8. UNITA AI Advisor
- Multilingual political intelligence assistant.
- Supports voice-based interaction through LiveKit.
- Uses speech-to-text, LLM reasoning, and text-to-speech to answer questions about the current intelligence context.


### 9. Voting and Polling Subsystem
- Standalone public polling system inside the platform.
- Admin manages moderators.
- Moderators publish polls.
- Aadhaar-verified voters cast and change votes until poll close.
- Results are pseudonymous, auditable, and demographically aggregated.
- In v1, this subsystem is intentionally standalone and does not cross-share data with the sentiment and heatmap stack.


## Smooth Illustration Of The System


Think of JanDarpan as a full intelligence loop:


```text
Public Signals
News RSS + YouTube + Social Feeds + Civic Reports + Poll Votes
        |
        v
Ingestion Layer
Express APIs + Monitoring Jobs + External API Connectors
        |
        v
Intelligence Layer
Sentiment Models + Emotion Models + Translation + Gemini Insights + Voting Logic
        |
        v
Storage Layer
PostgreSQL / Neon
        |
        v
Experience Layer
React Dashboards + Heatmaps + Constituency Views + Event Analysis + UNITA + Polling UI
```


The voice assistant path is separate but connected:


```text
Browser UI -> LiveKit -> Python UNITA Agent -> Deepgram / Gemini / ElevenLabs -> Browser UI
```


## Technical Architecture


### Frontend
- React 18
- TypeScript
- Vite
- React Router DOM
- Tailwind CSS
- Framer Motion
- Recharts
- Lucide React


Frontend responsibilities:
- dashboard rendering
- heatmap and constituency interfaces
- event impact views
- AI insights cards
- field feedback forms
- voting UI for voters, moderators, and admin
- LiveKit client integration for UNITA


### Backend API Layer
- Node.js
- Express
- PostgreSQL via `pg`
- `cookie-parser`
- `cors`
- `node-cron`
- `rss-parser`
- `zod`
- `bcrypt`
- `jsonwebtoken`
- `express-rate-limit`


Backend responsibilities:
- data APIs for constituencies, sentiment, news, events, YouTube, civic reports, translation, and social monitoring
- vote casting, moderator onboarding, admin controls, and receipt verification
- scheduled jobs for RSS monitoring, social ingestion, YouTube ingestion, sentiment aggregation, and voting status updates
- database reads and writes
- auth cookie issuance for admin, moderator, and voter sessions


### Token Server
- Express
- `livekit-server-sdk`


Responsibilities:
- generates LiveKit access tokens for browser clients
- keeps real-time voice session auth separate from the main API server


### AI Agent
- Python 3.11+
- LiveKit Agents
- Deepgram STT
- Google Gemini
- ElevenLabs TTS
- Silero VAD
- LiveAvatar integration hooks


Responsibilities:
- powers UNITA, the multilingual political intelligence voice advisor
- handles page-aware greetings and conversational responses
- processes voice and text prompts in real time


### Database
- PostgreSQL
- Recommended provider: Neon


Core data domains:
- constituencies and booths
- sentiment reports
- news articles
- social media mentions
- civic reports
- political events and event impact
- AI insights
- user sessions
- voting subsystem tables for admin, moderators, voters, polls, votes, and audit logs


## Models And AI Services Used


### Sentiment and Emotion Analysis
- `cardiffnlp/twitter-roberta-base-sentiment-latest`
- `j-hartmann/emotion-english-distilroberta-base`
- `lxyuan/distilbert-base-multilingual-cased-sentiments-student`


These are used through the Hugging Face inference client in the current codebase for sentiment and emotion scoring.


### LLM-Based Insight Generation
- Google Gemini `gemini-1.5-flash` for AI insight generation in the main platform
- Google Gemini `gemini-2.0-flash` in parts of the sentiment and advisor workflows


### Voice Stack
- Deepgram `nova-3` for speech-to-text
- ElevenLabs `eleven_flash_v2_5` for text-to-speech
- Silero VAD for voice activity detection


## External APIs And Services Used


- LiveKit
- Deepgram
- Google Gemini API
- Google Cloud Translation API
- Google Maps JavaScript API
- Google Maps Geocoding API
- Google Maps Vector Map ID / boundary layers
- YouTube Data API
- Apify
- Hugging Face Inference API
- RSS feeds for news ingestion
- Neon PostgreSQL


## Repository Structure


```text
JanDarpan/
+-- agent/                      # Python LiveKit voice agent (UNITA)
+-- database/                   # Schema, migrations, seeds, DB utilities
+-- server/                     # Express API server, token server, services, routes
+-- src/                        # React frontend
+-- scripts/                    # Utility scripts and data generation helpers
+-- package.json                # Root frontend/runtime scripts
`-- README.md                   # Main project guide
```


Important frontend areas:


```text
src/
+-- components/
+-- contexts/
+-- i18n/
+-- pages/
`-- voting/                     # Standalone voting feature module
```


Important backend areas:


```text
server/
+-- routes/
+-- services/
+-- middleware/
+-- scripts/
`-- voting/
```


## Main Routes In The Application


### Core platform routes
- `/home`
- `/event-impact`
- `/heatmaps`
- `/ai-insights`
- `/field-feedback`
- `/sentiment-intelligence`
- `/constituency-dashboard`
- `/ai-advisor`


### Voting routes
- `/polls`
- `/polls/:id`
- `/polls/verify`
- `/polls/me`
- `/moderator/apply`
- `/moderator/login`
- `/moderator/accept-invite`
- `/moderator`
- `/moderator/polls/new`
- `/moderator/polls/:id`
- `/admin/login`
- `/admin`
- `/admin/moderators`
- `/admin/applications`
- `/admin/polls`
- `/admin/audit`


## Main Internal API Groups


These are the API groups currently mounted in `server/api-server.js`.


- `/health`
- `/api/constituencies`
- `/api/sentiment`
- `/api/civic-reports`
- `/api/news`
- `/api/youtube`
- `/api/events`
- `/api/social-media`
- `/api/translate`
- `/api/voting`
- `/api/moderator`
- `/api/admin`
- `/api/livekit/token` via the separate token server on port `3005`


## Where To Create `.env` And `.env.local`


Create both files in the project root, which is the same folder that contains:
- `package.json`
- `start.txt`
- `server/`
- `src/`
- `agent/`


In this repository, that means the env files should sit here:


```text
JanDarpan/.env
JanDarpan/.env.local
```


Important behavior:


- `server/api-server.js` loads `.env.local` first with override enabled, then loads `.env`.
- `server/token-server.js` reads the root `.env.local`.
- `agent/agent.py` reads the root `.env.local`.
- Vite reads root environment files for frontend variables prefixed with `VITE_`.
- `database/run-migration.js` reads `DATABASE_URL` specifically from `.env`, so keep `DATABASE_URL` in `.env` even if you also mirror it in `.env.local`.


Recommended convention:


- Put shared backend config and database connection in `.env`
- Put secrets, local overrides, LiveKit keys, voice keys, and `VITE_` variables in `.env.local`


Do not commit real keys to git.


## Environment File Templates


### 1. `.env`


Use this file for base backend configuration and database setup.


```env
DATABASE_URL=postgresql://user:password@host:5432/database?sslmode=require
API_PORT=3002
NODE_ENV=development
FRONTEND_URL=http://localhost:5173


# Main backend intelligence services
GEMINI_API_KEY=your_gemini_api_key
GOOGLE_TRANSLATE_API_KEY=your_google_translate_api_key
YOUTUBE_API_KEY=your_youtube_data_api_key
APIFY_API_TOKEN=your_apify_token
HUGGING_FACE_API_KEY=your_huggingface_api_key
```


### 2. `.env.local`


Use this file for local secrets, frontend `VITE_` vars, voice-agent secrets, and voting subsystem credentials.


```env
# Live voice session stack
LIVEKIT_URL=wss://your-livekit-url
LIVEKIT_API_KEY=your_livekit_api_key
LIVEKIT_API_SECRET=your_livekit_api_secret


# Voice AI provider keys
DEEPGRAM_API_KEY=your_deepgram_key
GOOGLE_API_KEY=your_google_api_key_for_agent
ELEVEN_API_KEY=your_elevenlabs_api_key
ELEVENLABS_VOICE_ID=your_elevenlabs_voice_id
LIVEAVATAR_API_KEY=your_liveavatar_api_key
LIVEAVATAR_AVATAR_ID=your_liveavatar_avatar_id


# Frontend runtime vars
VITE_LIVEKIT_URL=wss://your-livekit-url
VITE_API_BASE_URL=http://localhost:3002
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_browser_key
VITE_GOOGLE_MAPS_MAP_ID=your_google_vector_map_id
VITE_DEMO_MODE=true


# Voting subsystem
APP_SALT=32_char_random_hex
JWT_SECRET=64_char_random_hex
ADMIN_EMAIL=admin@example.gov.in
ADMIN_PASSWORD_HASH=$2b$12$replace_with_bcrypt_hash
MOCK_AADHAAR_DEMO_MODE=true
```


## Notes About Specific Environment Variables


### Database
- `DATABASE_URL` is required for the API server and migrations.
- Keep it in `.env`.


### Heatmaps
- `VITE_GOOGLE_MAPS_API_KEY` enables real Google Maps rendering.
- `VITE_GOOGLE_MAPS_MAP_ID` enables vector boundary styling and better locality overlays.
- If these are missing, some heatmap views fall back to bundled or sample behavior.


### Translation
- `GOOGLE_TRANSLATE_API_KEY` is preferred for translation.
- The translation service can fall back to `GOOGLE_API_KEY` in some flows.


### Sentiment and Emotion
- `HUGGING_FACE_API_KEY` is used by the current transformer-based sentiment and emotion analysis client.
- Without it, the app falls back more heavily to neutral or template logic depending on the route.


### AI Insights
- `GEMINI_API_KEY` powers the main backend AI insight generation flows.


### UNITA
- `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `DEEPGRAM_API_KEY`, `GOOGLE_API_KEY`, and `ELEVEN_API_KEY` are required for the full voice assistant path.


### Voting
- `APP_SALT` and `JWT_SECRET` are mandatory for the voting subsystem.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` are required to seed and log in the admin user.
- `MOCK_AADHAAR_DEMO_MODE=true` makes demo OTP flows easier during testing.


## Prerequisites


- Node.js `18+`
- npm
- Python `3.11+`
- PostgreSQL database access, ideally Neon
- PowerShell or terminal access


Optional but recommended:
- `psql`
- Google Cloud project with Maps and Translation enabled
- LiveKit credentials
- Deepgram, Gemini, and ElevenLabs access


## How To Initialize The Repo From Scratch


If you already downloaded the project folder, start from the repository root and follow this order.


### Step 1. Install root dependencies


```powershell
npm install
```


### Step 2. Install token server and backend dependencies


```powershell
Set-Location server
npm install
Set-Location ..
```


### Step 3. Set up the Python agent


```powershell
Set-Location agent
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
Set-Location ..
```


If PowerShell blocks activation, run this once:


```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```


### Step 4. Create `.env` and `.env.local`


- Create both files in the project root.
- Copy the templates from the sections above.
- Fill in your actual keys.


### Step 5. Create and initialize the database


Recommended fresh setup path:


1. Create a Neon or PostgreSQL database.
2. Put the connection string into `.env` as `DATABASE_URL`.
3. Run the base schema.
4. Apply the later migrations.
5. Seed constituencies.
6. Seed the voting subsystem demo data if you want the full polling experience.


### Base schema


Use either `psql` or the Neon SQL editor:


```powershell
psql "<YOUR_DATABASE_URL>" -f database/schema.sql
```


### Apply incremental migrations


`database/run-migration.js` reads from `.env`, so make sure `.env` exists first.


```powershell
node database/run-migration.js database/migrations/003_add_news_columns.sql
node database/run-migration.js database/migrations/004_youtube_indexes.sql
node database/run-migration.js database/migrations/005_voting_system.sql
```


### Seed constituencies


```powershell
psql "<YOUR_DATABASE_URL>" -f database/seeds/002_seed_constituencies.sql
```


### Seed voting admin


Generate a bcrypt hash for your admin password:


```powershell
npm run voting:hash-admin -- Admin@12345
```


Paste the generated hash into `.env.local` as `ADMIN_PASSWORD_HASH`, then run:


```powershell
npm run voting:seed:admin
```


### Seed mock Aadhaar registry for demo voting


```powershell
npm run voting:seed:uidai
```


### Seed demo polls


```powershell
npm run voting:seed:demo-polls
```


### One-command voting seed flow


If `ADMIN_PASSWORD_HASH` is already present in `.env.local`, you can run:


```powershell
npm run voting:seed
```


### Step 6. Start the project


### Fastest full web stack startup


This starts:
- frontend on `5173`
- token server on `3005`
- main API server on `3002`


```powershell
npm run dev:full
```


### Optional: start the UNITA Python agent


Open a new terminal:


```powershell
Set-Location agent
.\.venv\Scripts\Activate.ps1
python agent.py dev
```


### Step 7. Open the app


Frontend:


```text
http://localhost:5173
```


Useful local endpoints:


- Frontend: `http://localhost:5173`
- API server: `http://localhost:3002`
- API health check: `http://localhost:3002/health`
- Token server: `http://localhost:3005`


## Day-To-Day Run Commands


### Frontend only


```powershell
npm run dev
```


### Token server only


```powershell
npm run server
```


### Main API server only


```powershell
npm run api
```


### Frontend + token server


```powershell
npm run dev:all
```


### Frontend + token server + API server


```powershell
npm run dev:full
```


### Build frontend


```powershell
npm run build
```


### Type-check frontend


```powershell
npm run typecheck
```


## How The Voting Feature Works


### Roles
- Admin
- Moderator
- Voter


### Admin flow
- logs in with a seeded account
- invites moderators
- approves or rejects moderator applications
- revokes moderators
- removes polls if needed
- reviews audit logs


### Moderator flow
- applies or accepts invite
- logs in
- creates polls with scope, timing, type, and result-visibility rules
- sees demographic breakdowns for their own polls


### Voter flow
- verifies with mock Aadhaar OTP
- gets auto-registered from mock UIDAI if found, or completes profile if not found
- casts a vote
- changes the vote until poll close
- sees receipts and vote history


### Privacy model
- Aadhaar plaintext is never stored
- stored identity is `SHA-256(aadhaar + APP_SALT)`
- results are demographic aggregates, not raw personal identities


## External Feature Dependencies By Module


### Home and intelligence dashboards
- News ingestion
- YouTube ingestion
- Sentiment/emotion inference
- Gemini insight summaries


### Heatmaps
- Google Maps JavaScript API
- Geocoding
- optional vector map boundaries


### AI advisor
- LiveKit
- Deepgram
- Gemini
- ElevenLabs


### Voting
- PostgreSQL
- JWT auth
- bcrypt
- zod validation
- mock Aadhaar verification with Verhoeff checksum


## Key Entry Points


- `server/api-server.js` - main API entry point
- `server/token-server.js` - LiveKit token server
- `agent/agent.py` - UNITA Python agent
- `src/App.tsx` - route registry for the frontend


## Troubleshooting


### The API server says database connection failed
- Check `DATABASE_URL` in `.env`
- Confirm the DB is reachable
- Confirm the schema and seeds were applied


### Migrations do not run
- `database/run-migration.js` looks at `.env`, not only `.env.local`
- Make sure `DATABASE_URL` exists in `.env`


### Frontend loads but maps are blank
- verify `VITE_GOOGLE_MAPS_API_KEY`
- verify Maps JavaScript API and Geocoding API are enabled
- verify billing and browser-key restrictions
- verify `VITE_GOOGLE_MAPS_MAP_ID` if using boundary layers


### UNITA does not start
- confirm the Python virtual environment is activated
- confirm `DEEPGRAM_API_KEY`, `GOOGLE_API_KEY`, `ELEVEN_API_KEY`, and LiveKit credentials are set in `.env.local`


### Voting auth fails on startup
- confirm `APP_SALT` and `JWT_SECRET` are present in `.env.local`
- confirm `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` are set before seeding admin


### Some AI features seem weaker than expected
- confirm `GEMINI_API_KEY`, `HUGGING_FACE_API_KEY`, `YOUTUBE_API_KEY`, and `APIFY_API_TOKEN`
- several modules have fallback behavior when keys are missing, so the app may still run with reduced intelligence quality


## In One Line


JanDarpan is a real-time political intelligence platform that converts fragmented public signals into actionable dashboards, AI insights, geographic analysis, voice interaction, and auditable citizen polling.



