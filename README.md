# PROJECT DARKYN — NIGHT SHIELD

**NIGHT SHIELD** is a Gotham-inspired personal AI assistant and command centre. It brings chat, browser voice tools, personal memory, web research, task management, reminders, and a local knowledge workspace together in one React application.

> **Integration note:** Some modules use the Express/MongoDB/Ollama backend, while others save data in the current browser. See [Feature guide](#feature-guide) for the distinction and limitations.

## Contents

- [Feature guide](#feature-guide)
- [Architecture](#architecture)
- [Technology](#technology)
- [Requirements](#requirements)
- [Run locally](#run-locally)
- [Configuration](#configuration)
- [Validation](#validation)
- [Security and limitations](#security-and-limitations)
- [Screenshots and visuals](#screenshots-and-visuals)

## Feature guide

### Command-centre interface

- Dark, cinematic NIGHT SHIELD styling with a persistent atmospheric background, animated skyline, and Darkyn visual elements.
- Sidebar navigation across the main workspaces, with responsive layouts and motion effects.
- Overview dashboard for the central command-centre experience.
- Settings for user-interface preferences; settings are saved in browser storage.

### AI Assistant

- Chat with the configured Ollama model through the backend.
- Conversation history and messages are persisted by the backend in MongoDB.
- Search and manage conversation threads from the Assistant workspace.
- Attach files in the chat interface where supported by the current UI/backend flow.
- Use browser voice dictation to fill the editable message box. Dictation does **not** send a message automatically.

### Voice

- Browser speech recognition for dictation, subject to browser and device support.
- Review recognized speech before choosing to send or cancel it.
- Browser speech synthesis for spoken responses, with stop, replay, mute, and unmute controls.
- Microphone access is requested by the browser when voice recognition is started.

### Memory Vault

- Save, search, edit, pin/unpin, and delete personal memory records.
- Backend-backed memory data is stored in MongoDB.
- Memory suggestions can be reviewed and acted on rather than silently becoming saved facts.
- UI-only tags and pin state may be browser-local as noted below.

### Knowledge Base

- Keep document entries and use the Knowledge workspace to ask questions about a selected document.
- Document management and related workspace state are local to the browser. The current UI describes indexing as simulated; this is **not** a production document-ingestion or retrieval pipeline.

### Web Intelligence

- Search the web using the backend's Brave Search integration.
- View provider results and open their source links.
- Request an Ollama-generated synthesis based on provider descriptions and snippets.
- Results remain available with a clear summary error if synthesis is unavailable.
- Research history and saved briefs are stored locally in the browser.

### Task Control

- Create, search, filter, edit, complete, and delete persisted tasks.
- Ask Ollama to interpret a natural-language request into a proposed task.
- Review and explicitly approve or reject task proposals; proposals do not create tasks until approved.
- Schedule one-time, daily, or weekly reminders using an IANA time zone.
- Recurring reminder times account for daylight-saving changes.
- The backend scheduler saves in-app notifications, retries failed deliveries, and recovers overdue reminders after restart.
- Acknowledge notifications in Task Control. Notifications are in-app only; there is no email, SMS, or operating-system push delivery.

### Data location at a glance

| Area | Data location |
| --- | --- |
| Conversations and chat messages | Backend API and MongoDB |
| Memories and memory suggestions | Backend API and MongoDB |
| Tasks, AI task proposals, reminders, and reminder notifications | Backend API and MongoDB |
| Web search provider requests and AI synthesis | Backend API; Brave and Ollama configuration required |
| Settings, knowledge documents, search history, saved research briefs, and UI-only memory tags/pin state | Browser storage |

## Architecture

```mermaid
flowchart LR
    Browser["React + TypeScript frontend"] -->|HTTP /api/v1| API["Express backend"]
    Browser -->|SpeechRecognition / SpeechSynthesis| Speech["Browser speech APIs"]
    Browser -->|local browser storage| Local["Local preferences and workspace data"]
    API --> DB[("MongoDB")]
    API --> Ollama["Ollama"]
    API --> Brave["Brave Search API"]
    API --> Scheduler["Reminder scheduler"]
    Scheduler --> DB
```

The frontend is in [`frontend/`](./frontend/); the Express API is in [`backend/`](./backend/). Backend features require the relevant services to be running and configured.

## Technology

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, Motion, and Lucide.
- **Backend:** Node.js, Express 5, and Mongoose.
- **Persistence:** MongoDB for backend-backed records; browser storage for local-only modules.
- **AI:** Ollama, configured by the backend.
- **Web search:** Brave Search API, called only from the backend.
- **Voice:** Browser Web Speech APIs; support varies by browser, operating system, and available voices.

## Requirements

- Node.js and npm.
- MongoDB reachable by the backend.
- Ollama reachable by the backend for chat and AI-generated task proposals/research summaries.
- A Brave Search API key for live web search.
- A supported browser and microphone permission for voice recognition.

## Run locally

Open separate terminals from the repository root.

### 1. Configure the backend

```powershell
Set-Location .\backend
Copy-Item .env.example .env
```

Edit `backend/.env` and set at least:

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/night-shield
```

The sample environment file also contains the default backend port, frontend CORS origin, Ollama URL/model, and an empty Brave API key. Adjust these values for your setup.

### 2. Install and start the backend

```powershell
Set-Location .\backend
npm install
npm run dev
```

The API defaults to `http://localhost:5000`. Check `http://localhost:5000/api/v1/health` for the health response.

### 3. Install and start the frontend

In another terminal:

```powershell
Set-Location .\frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the URL Vite prints (the project configuration uses `http://127.0.0.1:3001` by default).

## Configuration

### Backend (`backend/.env`)

| Variable | Purpose |
| --- | --- |
| `PORT` | Express listening port; defaults to `5000`. |
| `NODE_ENV` | Runtime environment label. |
| `FRONTEND_URL` | Allowed frontend origin for CORS; default template uses `http://127.0.0.1:3001`. |
| `MONGO_URI` | MongoDB connection string. Add this to `.env`; do not commit credentials. |
| `OLLAMA_BASE_URL` | Ollama server URL; default template uses `http://127.0.0.1:11434`. |
| `OLLAMA_MODEL` | Model name available in Ollama; default template uses `qwen3.5:4b`. |
| `BRAVE_SEARCH_API_KEY` | Optional until using live web search; keep the key on the backend only. |

### Frontend (`frontend/.env`)

`VITE_API_BASE_URL` sets the backend API base URL. The example uses `http://localhost:5000/api/v1`. Restart Vite after changing environment variables.

Never put MongoDB credentials, Ollama credentials, or the Brave key in a `VITE_` variable or frontend source code.

## Validation

Run the TypeScript check and production build from `frontend/`:

```powershell
npm run lint
npm run build
```

Run backend tests from `backend/`:

```powershell
npm test
```

The backend tests use Node's built-in test runner.

## Security and limitations

- **Authentication and per-user authorization are not implemented.** The current API is not user-scoped and should not be exposed as a multi-user production service.
- Store secrets only in backend environment variables; do not commit `.env` files.
- Web research synthesis uses search-provider descriptions/snippets; it does not fetch or scrape the full linked webpages. Verify important claims against the source links.
- Voice recognition is browser-dependent and may use a browser-managed online service. It is not an always-on wake-word system.
- Knowledge document indexing is simulated in the current UI, not a fully implemented document-processing pipeline.
- Reminder delivery is an in-app notification saved by the backend scheduler. Keep the backend running for scheduled processing; use a process manager in deployment.
- The backend needs a working MongoDB connection. AI and web-search features also need their respective services/configuration.

## Screenshots and visuals

No screenshot or image files were present in the repository when this README was created, and no browser page was shared for capture. The architecture diagram above is included as a visual. Add actual app screenshots under a folder such as `docs/screenshots/`, then embed them here with relative Markdown image links.

