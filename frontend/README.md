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

Set the backend's MongoDB and Ollama configuration in its own `.env` file. Live microphone recognition uses the browser's SpeechRecognition implementation, which may rely on a browser-managed online service; recognized text and quick voice prompts use the same backend chat endpoint, and speech synthesis remains browser-based.

## Architecture Notes

- **Backend-integrated**: Conversations, chat messages, memories, and memory suggestions use the Express + MongoDB API through `src/services/apiClient.ts`.
- **Local-only modules**: Settings, tasks, documents, web research samples, and UI-only memory tags/pin state remain in browser storage because the backend does not expose corresponding endpoints or fields.
