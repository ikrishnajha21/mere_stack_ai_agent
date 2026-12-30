# PROJECT DARKYN — NIGHT SHIELD

A futuristic personal AI voice assistant and intelligence command centre built with React, TypeScript, Tailwind CSS, and Motion.

## Tech Stack

- **React 19** + **TypeScript**
- **Vite** (dev server & production bundler)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Motion** (`motion/react`) for UI & orb transitions
- **Lucide React** for iconography
- **Web Speech API & Web Audio API** for browser voice recognition/synthesis and procedural atmospheric audio

## Project Structure

```text
├── .env.example                 # Frontend environment variable template
├── index.html                   # HTML entry point & metadata
├── package.json                 # Frontend scripts & dependencies
├── tsconfig.json                # TypeScript compiler configuration
├── vite.config.ts               # Vite + Tailwind v4 configuration
└── src/
    ├── components/
    │   ├── assistant/           # Chat message bubble UI
    │   ├── atmosphere/          # Persistent storm canvas, skyline, cowl & Web Audio deck
    │   ├── layout/              # Persistent atmosphere wrapper, Sidebar, Topbar
    │   ├── shared/              # DarkynOrb, MarkdownRenderer, NightShieldUI primitives
    │   └── views/               # Overview, Assistant, Voice, Memory, Knowledge, Web, Tasks, Settings
    ├── hooks/                   # Browser voice recognition & speech synthesis hook
    ├── services/                # Modular client services + apiClient for future backend
    ├── utils/                   # Procedural Web Audio engine & shared Motion presets
    ├── App.tsx                  # Root shell & Landing/Workspace state coordination
    ├── index.css                # Night Shield design tokens & atmospheric styles
    ├── main.tsx                 # React DOM entry point
    └── types.ts                 # Shared domain TypeScript interfaces
```

## Getting Started

```bash
# Install dependencies
npm install

# Configure the backend URL (PowerShell)
Copy-Item .env.example .env

# Run the frontend (http://127.0.0.1:3001)
npm run dev

# Type check
npm run lint

# Build for production
npm run build
```

## Environment Configuration

Set `VITE_API_BASE_URL` to the Express API base URL. The provided `.env.example` targets `http://localhost:5000/api/v1`. Vite must be restarted after changing `.env`.

No API keys, database credentials, or secrets belong in frontend environment variables. The backend must allow the frontend origin (`http://127.0.0.1:3001`) through its `FRONTEND_URL` CORS setting.

The Vite development server listens only on `127.0.0.1:3001`; port 3000 is reserved by the Windows Pgbouncer service on the inspected development machine. Vite reports an error rather than silently switching ports if port 3001 is occupied.

Run the backend from the repository root in a separate terminal:

```powershell
Set-Location .\backend
npm run dev
```

Run the backend's isolated search and reminder-scheduling tests with `npm test` from the `backend` directory.

Set the backend's MongoDB and Ollama configuration in its own `.env` file. Live microphone recognition uses the browser's SpeechRecognition implementation, which may rely on a browser-managed online service. The browser requests microphone access before listening. In the Voice view, recognized speech must be reviewed and explicitly sent or cancelled; in Assistant, it is placed in the editable message box rather than sent automatically. Both paths use the same backend chat endpoint as typed messages. Speech output uses the browser's available SpeechSynthesis voices and can be stopped, replayed, muted, or unmuted.

SpeechRecognition and SpeechSynthesis support depends on the browser, device, and available system voices. Microphone access generally requires a secure context (HTTPS or localhost). Wake-word detection and continuous conversation are not implemented; the browser APIs used here do not provide a dependable, always-on wake-word feature.

## Architecture Notes

- **Backend-integrated**: Conversations, chat messages, memories, memory suggestions, and live web research use the Express API. Conversations and memories are stored in MongoDB; web search uses the configured backend search provider and Ollama for synthesis.
- **Local-only modules**: Settings, documents, search history, saved research briefs, and UI-only memory tags/pin state remain in browser storage. Tasks, AI task proposals, and reminders use the backend API and MongoDB.

### Live web research configuration

The backend uses the Brave Search API. Copy `backend/.env.example` to `backend/.env` and set `BRAVE_SEARCH_API_KEY` there; never put the provider key in a `VITE_` variable or frontend source. Restart the backend after changing its environment. The frontend calls `POST /api/v1/search` with `{ "query": "..." }`. The endpoint returns provider search results and an Ollama-generated summary when available. If Ollama is unavailable, the source results are still returned with a clear summary error.

Search results contain provider titles, URLs, descriptions, and a provider-reported page date when available. The AI summary is generated from those descriptions; it does not fetch or scrape full webpages. Follow source links to verify claims and consult the original pages for context.

### Tasks and reminders

Tasks are stored through `/api/v1/tasks`; AI-generated tasks remain proposals until explicitly approved in Task Control. Reminders are stored through `/api/v1/reminders`. The backend scheduler polls due reminders while MongoDB is connected and saves each delivery as a notification. After a restart, overdue one-time reminders are delivered once; recurring reminders deliver one overdue occurrence and then advance to the next future occurrence in their saved IANA time zone. Failed deliveries retry with a delay and become visibly failed after five attempts. Task Control polls for saved notifications every 30 seconds while open; notifications remain in MongoDB until acknowledged, so missed deliveries appear when the view is opened again. These are in-app notifications, not OS push or email. The scheduler requires the backend process to remain running; use a process manager for deployment.
