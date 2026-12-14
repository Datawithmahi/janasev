# Janaseva AI

Janaseva AI is a multilingual prototype for discovering government welfare schemes in Karnataka and India. It combines an explainable eligibility engine, Gemini-powered citizen assistance, family benefit mapping, CSC case management, and scheme governance workflows.

## Features

- Multilingual interface and assistance in Kannada, English, Hindi, and Telugu
- Scheme catalog with search, domain filters, saved schemes, and official source links
- Rule-based eligibility evaluation with transparent reasons and required documents
- Family-level benefit mapping
- Voice input, speech output, text translation, and grounded AI chat
- CSC case tracking and escalation
- Scheme verification, freshness scans, campaign tools, and audit logs
- Local JSON persistence for profiles, schemes, cases, campaigns, and audit entries

## Tech Stack

- React 19 and TypeScript
- Vite 8
- Tailwind CSS 4
- Express
- Google Gemini API
- Lucide React and Motion

## Prerequisites

- Node.js 22 or later
- A Google Gemini API key

## Local Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/Datawithmahi/janasev.git
   cd janasev
   ```

2. Install dependencies:

   ```bash
   npm ci
   ```

3. Create a local environment file:

   ```bash
   cp .env.example .env
   ```

4. Set `GEMINI_API_KEY` in `.env`:

   ```dotenv
   GEMINI_API_KEY="your_gemini_api_key"
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:3000`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Express and Vite development server |
| `npm run build` | Create a production build in `dist/` |
| `npm start` | Serve the production build |
| `npm run lint` | Run TypeScript type checking |
| `npm run preview` | Preview the Vite build |
| `npm run clean` | Remove generated build and server files |

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | For AI features | API key used for chat, translation, transcription, and speech synthesis |
| `PORT` | No | HTTP server port; defaults to `3000` |
| `APP_URL` | No | Public application URL, if self-referential links are required |

AI endpoints return a server error if `GEMINI_API_KEY` is not configured. Scheme lookup and rule-based eligibility features can still use local seed data without Gemini.

## API Highlights

- `GET /api/health` - Health check
- `GET /api/profile` - Citizen profile and saved schemes
- `GET /api/schemes` - Scheme catalog and eligibility evaluations
- `POST /api/schemes/:id/eligibility` - Evaluate a citizen against a scheme
- `GET /api/family` - Family members and family benefit report
- `POST /api/ai/chat` - Gemini-grounded citizen assistance
- `POST /api/ai/voice` - Audio transcription and assistant pipeline
- `POST /api/ai/tts` - Text-to-speech synthesis
- `POST /api/ai/translate` - Text translation
- `GET /api/cases` - CSC service cases
- `GET /api/admin/audit` - Governance audit log

## Data Persistence

Application state is stored locally in `data/janaseva-store.json`. The file is created automatically from seed data on the first relevant request. If the file is missing or invalid, the server falls back to the seed store.

## Deployment

A Render deployment configuration is included in `render.yaml`. It uses Node.js 22, runs `npm ci && npm run build`, starts with `npm start`, and exposes `/api/health` as the health-check endpoint.

When deploying, set `GEMINI_API_KEY` in the hosting provider's environment settings.

## Important Disclaimer

Janaseva AI provides preliminary guidance only. Eligibility decisions, benefit amounts, and scheme sanctions are determined by the responsible government departments. Citizens should verify details through official portals or an authorized CSC operator.
