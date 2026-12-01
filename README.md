<h1 align="center">Flowify Backend</h1>

## How to Run

### 1. Prerequisites
- **Node.js**
- **npm**
- **MongoDB** (local instance or MongoDB Atlas URI)
- API keys for **Google Gemini** and **Firecrawl**

### 2. Install Dependencies

```bash
cd backend
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in `backend/` based on `.env.example`:

```env
NODE_ENV=DEVELOPMENT
PORT=8000
MONGODB_URL=mongodb://127.0.0.1:27017/flowify
GEMINI_API_KEY=your_gemini_api_key
FIRECRAWL_API_KEY=your_firecrawl_api_key
```

> All five variables are validated at startup via `src/config/env.validation.ts`. If any variable is missing or invalid, the process exits immediately.

### 4. Start the Server

- **Development (watch mode with `tsx`):**
  ```bash
  npm run dev
  ```
  Server starts on `http://localhost:8000` (or the configured `PORT`).

- **Production build & start:**
  ```bash
  npm run build
  npm start
  ```

### 5. Other Scripts

| Script | Command | Description |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | Runs `tsc --noEmit` to check TypeScript types. |
| Build | `npm run build` | Compiles TypeScript into `dist/`. |
| Format | `npm run format` | Formats files with Prettier (`prettier . --write`). |

---


## Tech Stack

- **Runtime & Language:** Node.js (ESM), TypeScript
- **Web Framework:** Express 5 (`cors`, `cookie-parser`)
- **Database:** MongoDB with Mongoose
- **AI / LLM:** `@google/genai` (`ai.interactions.create` with `gemini-3.5-flash-lite`)
- **Web Search & Scraping:** `firecrawl`
- **Validation:** Zod

---

## How It Works

### 1. User Resolution & Persistence
- **`POST /api/users`** checks for an `httpOnly` `visitorId` cookie. If found and present in MongoDB, it returns that user; otherwise, it generates a UUID, creates a `User` document, and sets the `visitorId` cookie.
- When a user sends a chat message via **`POST /api/chat`**:
  - If `sessionId` is omitted, a new `ChatSession` is created (titled with the first 60 characters of the message) and emitted immediately as an SSE `session` event.
  - Both the incoming `user` message and the final `assistant` message (including collected `metadata.sources`) are stored in the `Chat` collection.

### 2. Agentic Tool-Calling Pipeline (`src/ai/pipeline.ts`)
Incoming chat messages go through a streaming multi-round tool-calling loop powered by the Gemini Interactions API (`gemini-3.5-flash-lite`, capped at `MAX_TOOL_ROUNDS = 10`):

```text
POST /api/chat
   │
   ▼
Create/Resolve ChatSession & Save User Message
   │
   ▼
runPipeline(message, userId)
   │
   ├── Round 0: ai.interactions.create({ model, system_instruction, tools, input: message, stream: true })
   │       │
   │       ├─► Emits text deltas directly if no tools are requested ──► Done
   │       │
   │       └─► Detects `function_call` steps & accumulates `arguments_delta`
   │               │
   │               ▼
   │           Execute tools in parallel:
   │             • web_search(query)             → Firecrawl web search (limit 10)
   │             • web_scrap(url)                → Firecrawl page scrape (markdown + metadata)
   │             • get_past_conversation(date)   → Query user's Chat docs for YYYY-MM-DD (UTC)
   │               │
   │               ▼
   │           Round N: ai.interactions.create({ previous_interaction_id, input: functionResults, stream: true })
   │               │
   │               └── Repeats until no `function_call` steps remain
   ▼
Stream SSE `delta` events & save Assistant Message
```

### 3. Available Tools (`src/ai/tools/`)
| Tool | Implementation | Description |
| --- | --- | --- |
| `web_search` | [`toolWebSearch`](src/ai/tools/webSearch.ts) | Searches the web via Firecrawl (`limit: 10`, `sources: ["web"]`) and pushes source citations to the SSE stream. |
| `web_scrap` | [`toolWebScrap`](src/ai/tools/webSearch.ts) | Scrapes a specific URL via Firecrawl in `markdown` format and returns markdown + metadata. |
| `get_past_conversation` | [`toolGetPastConversation`](src/ai/tools/pastConversations.ts) | Queries MongoDB `ChatModel` for all user messages on a given `YYYY-MM-DD` UTC date. |

### 4. Data Models (`src/models/`)
- **`User`** (`user.ts`): `visitorId` (unique, indexed), timestamps.
- **`ChatSession`** (`chatSession.ts`): `userId` (ref `User`, indexed), `title`, timestamps.
- **`Chat`** (`chat.ts`): `sessionId` (ref `ChatSession`, indexed), `userId` (ref `User`, indexed), `role` (`"user" | "assistant"`), `content`, `metadata`, timestamps.

---

## Project Structure

```text
backend/
├── src/
│   ├── ai/
│   │   ├── pipeline.ts               # Streaming Interactions API tool-calling loop
│   │   ├── prompts/
│   │   │   └── system.ts             # System instructions & web-research workflow
│   │   └── tools/
│   │       ├── definitions.ts        # Function declarations passed to Gemini
│   │       ├── webSearch.ts          # Firecrawl search & scrape tools
│   │       └── pastConversations.ts  # Date-based DB conversation lookup
│   ├── config/
│   │   ├── db.ts                     # MongoDB connection setup
│   │   ├── env.ts                    # Loads .env and exports validated config
│   │   └── env.validation.ts         # Zod schema for environment variables
│   ├── controllers/
│   │   ├── chat.ts                   # SSE chat streaming & DB persistence
│   │   ├── chatValidators.ts         # Zod validation for chat request body
│   │   ├── sessions.ts               # Fetch sessions by user & messages by session
│   │   └── users.ts                  # Cookie-based visitor resolution
│   ├── middleware/
│   │   └── errorHandler.ts           # Global Express error handler
│   ├── models/
│   │   ├── chat.ts
│   │   ├── chatSession.ts
│   │   └── user.ts
│   ├── routes/
│   │   ├── index.ts                  # Mounts /status, /users, /sessions, /chat under /api
│   │   ├── chat.ts
│   │   ├── sessions.ts
│   │   └── users.ts
│   ├── utils/
│   │   └── AppError.ts               # Custom application error class
│   ├── app.ts                        # Express app setup (CORS, cookies, JSON, routes)
│   └── server.ts                     # Entry point: connects MongoDB & starts server
├── .env.example
├── package.json
└── tsconfig.json
```

---

## API Endpoints

All routes are mounted under `/api`. Allowed CORS origins in `src/app.ts` are `http://localhost:3000`, `3001`, `5173`, and `5174` (with `credentials: true`).

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/status` | Health check returning `{ status: "ok", environment }`. |
| `POST` | `/api/users` | Resolves existing visitor from `visitorId` cookie or creates a new `User`. |
| `GET` | `/api/sessions/:userId` | Lists all `ChatSession` records for a user (newest first). |
| `GET` | `/api/sessions/:sessionId/messages` | Returns all `Chat` messages for a session sorted chronologically. |
| `POST` | `/api/chat` | Validates `{ message, userId, sessionId? }` and streams Server-Sent Events. |

### `POST /api/chat` SSE Events
- `session` — `{ sessionId, title }` (emitted when a new session is created)
- `tool` — `{ name }` (emitted when the model invokes a tool)
- `sources` — `{ sources }` (emitted when `web_search` returns results)
- `delta` — `{ text }` (streamed response chunks)
- `done` — emitted when streaming finishes
- `error` — `{ message }` (emitted if an error occurs)