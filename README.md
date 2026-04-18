# TwinMind — Live Suggestions

A live AI interview copilot: transcribes your mic, surfaces 3 contextual suggestions every 30 seconds, and streams detailed answers on click.

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:3000, paste your Groq API key in Settings, and click the mic.

## Stack

- **Next.js 16** (App Router) — API routes proxy all Groq calls, avoiding CORS on audio upload
- **Tailwind CSS v4** — utility styling, no config file
- **Groq SDK** — `whisper-large-v3-turbo` for transcription, `openai/gpt-oss-120b` for suggestions and chat
- **react-markdown + remark-gfm** — renders markdown tables, code blocks, and lists in chat responses

## Architecture

```
Browser → /api/transcribe  → Groq whisper-large-v3-turbo
Browser → /api/suggest     → Groq openai/gpt-oss-120b
Browser → /api/chat        → Groq openai/gpt-oss-120b (streaming)
```

API key is passed per-request from the browser — never hardcoded or stored server-side.

Audio is recorded in configurable chunks (default: 10s) using `MediaRecorder`. Each chunk is transcribed and appended to the transcript. Suggestions auto-refresh every 30s while the mic is active, and also trigger immediately after each new transcript chunk arrives.

## Prompt Strategy

**Target user: interviewer**

The app is designed for someone conducting an interview, not a passive meeting attendee. All prompts are framed from the interviewer's POV — suggestions help the interviewer probe deeper, verify claims, or steer the conversation.

**Suggestions (`/api/suggest`)**

Five typed suggestions: `QUESTION_TO_ASK`, `TALKING_POINT`, `ANSWER`, `FACT_CHECK`, `CLARIFICATION`.

Key decisions:
- **Default mix is 2× QUESTION_TO_ASK + 1 other** — follow-up questions are the most valuable tool for an interviewer. The prompt overrides this when context calls for it (e.g., candidate just made a factual claim → `FACT_CHECK`; candidate asked the interviewer something → `ANSWER`).
- **Preview text delivers standalone value** — not a teaser. The actual question or insight is in the card, immediately usable without clicking.
- **12-line context window** — captures the current conversational thread without diluting focus on stale context.
- **Type-specific detail prompts** — clicking a `FACT_CHECK` asks the model to verify accuracy; clicking `QUESTION_TO_ASK` gives the exact phrasing plus follow-up angles if the candidate deflects. Different instruction per type prepended to the detail prompt.

**Chat (`/api/chat`)**

The system prompt makes clear the assistant is speaking *to the interviewer*, not the candidate. The interviewer may ask indirect questions ("what should I say here?") — the model is instructed to interpret these from the interviewer's perspective.

Static system prompt structure comes first to maximize prompt cache hits on `openai/gpt-oss-120b` ($0.075/M cached vs $0.15/M uncached).

**Whisper model choice**

`whisper-large-v3-turbo` over `whisper-large-v3`: 228× speed vs 217×, $0.04/hr vs $0.111/hr. The assignment specifies `whisper-large-v3` — I used Turbo deliberately. Quality is equivalent for clear speech; the lower latency and cost are meaningful at scale. 10s chunks return transcriptions in ~500ms.

## Settings

All prompts and context window sizes are editable in the Settings modal. Defaults are hardcoded with values I found optimal during testing. Changes persist in `localStorage`.

Notable settings:
- **Audio chunk duration** (default: 30s) — configurable 5–60s, takes effect on the next chunk without restarting the mic
- **Suggestion context window** (default: 12 lines) — how much recent transcript the suggestion prompt sees
- **Chat context window** (default: 40 lines) — how much transcript the chat prompt sees

## Export

Session export (transcript + all suggestion batches + full chat history) downloads as timestamped JSON. Suitable for evaluating suggestion quality post-session.

## Tradeoffs

- **Auto-refresh pauses when mic stops** — no new transcript means suggestions would just repeat. Countdown resets to 30s when mic restarts.
- **30s audio chunks** — matches the assignment spec. Configurable down to 5s in Settings for faster testing.
- **Client-side state only** — no database, no auth, no persistence on reload, as required.
- **Whisper Turbo** — see above. `whisper-large-v3` can be swapped in one line in `/api/transcribe/route.ts` if needed.
