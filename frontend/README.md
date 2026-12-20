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

# Run the local-only development server (http://localhost:3001)
npm run dev

# Type check
npm run lint

# Build for production
npm run build
```

## Environment Configuration

No environment variables or backend are required to run the frontend. The services use local prototype data and browser storage.

For a future backend integration, copy `.env.example` to `.env` and set `VITE_API_BASE_URL`. No API keys, database credentials, or secrets belong in frontend environment variables.

The Vite development server listens only on `127.0.0.1:3001`; port 3000 is reserved by the Windows Pgbouncer service on the inspected development machine. Vite reports an error rather than silently switching ports if port 3001 is occupied.

Voice commands can be tested offline with the built-in simulated prompts. Live microphone recognition uses the browser's SpeechRecognition implementation, which may rely on a browser-managed online service; speech synthesis is provided by the browser.

## Architecture Notes

- **Current Phase (Frontend-Only)**: All modules (`chatService`, `voiceService`, `memoryService`, `documentService`, `searchService`, `taskService`, `settingsService`) operate locally with `localStorage` persistence and simulated intelligence responses.
- **Planned Backend Phase (MERN + AI)**: A dedicated Node.js + Express.js + MongoDB backend will expose REST/streaming endpoints matching the existing `src/services/*` boundaries via `src/services/apiClient.ts`, keeping AI provider keys and database access strictly server-side.
