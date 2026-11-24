# SIFU — Learn by debating

A Next.js implementation of the SIFU DP3 Figma prototype. A student uploads course material (.pptx or .pdf), picks a debatable question drawn from it, prepares a position with a Brainstorm agent, defends it against two Debate agents over three rounds, answers Facilitator follow-up questions, and gets feedback linked to evidence.

## Run

```bash
npm install
cp .env.example .env.local   # then paste your OpenRouter key
npm run dev                  # http://localhost:3000
npm test                     # Node's built-in test runner; needs Node 22.18 or later
```

| Variable | Purpose |
|---|---|
| `OPENROUTER_API_KEY` | Required for live agents |
| `OPENROUTER_MODEL` | Any OpenRouter model id (default `anthropic/claude-sonnet-4.5`) |

**Demo mode.** Click "Try the demo debate" or open `/?demo=1`. It replays the exact scripted DP3 scenario (Epicurus vs Aristotle/Confucius) without a key. Clicking the message box prefills the scripted answer, as in the Figma prototype.

## Flow (one route per Figma frame)

| Route | Figma frame |
|---|---|
| `/` | 01 Upload material (also lists recent sessions) |
| `/analyze` | 02 Analyzing material |
| `/topics` | 03 Choose topic (or write your own question) |
| `/brainstorm` | 04 Brainstorm discussion |
| `/position` | 05 Choose position (plus a reason in your own words) |
| `/debate` | 06 Debate, three rounds |
| `/followup` | 07 Follow-up questions |
| `/summary` | 08 Summary, rubric and reflection |

## How the DP3 feedback is addressed

| Feedback | Implementation |
|---|---|
| The course material had no visible role | Slides are parsed and sent to every agent. Agents cite `[Slide n]`, which renders as a chip that opens the slide text in a drawer. Topics, positions and summary items link back to slides. |
| Why would a student choose a debate? | Each topic card shows "Why debate this". The Brainstorm opener explains why defending a position beats re-reading. |
| Live AI, free typing, scoring, history and upload were simulated | Live OpenRouter agents with streamed replies, free text input, a four-criterion rubric, sessions saved in localStorage, and real PPTX/PDF parsing. |
| No clear cue for whose turn comes next | Each speaker keeps one color and letter for the whole debate. A highlighted "Your turn" cue says what to do and who answers next, the round tracker marks the current turn in each round's speaking order, and the input is disabled during agent turns. |
| "End debate" could skip the reflection | Ending early asks for confirmation. After Round 3 the follow-up questions open automatically. |
| Task 1/3 completion criteria | A written reason is required before the debate. The summary has editable "revision" and "concept to revisit" fields. |
| Not every question has 3 sides | The Analyzer decides per topic: 2 positions for two-sided questions (one-on-one debate, A → You each round) or 3 when the material really has three views (two opponents). |
| Debate by chat or voice | Chosen on the position screen. Voice mode uses the browser's Web Speech API: agents speak with distinct voices, and the student talks into the mic. The transcript stays editable before sending. Works in Chrome, Edge and Safari, not Firefox. |
| Works for any course | The Analyzer classifies the material as interpretive or fixed-answer. For fixed-answer subjects it debates trade-offs and competing approaches, never settled facts. |

## Design system

All tokens live at the top of `app/globals.css`; icons are inline SVGs in `components/icons.tsx`.

- **Color means who.** You are blue, opponent A is amber, opponent B is teal, and the guide agents (Brainstorm, Facilitator) are graphite. Each speaker keeps its color on its avatar, name, side chip and message.
- **Highlighter yellow means "needs you now"**: your turn, the current step and the current round. It is not used for anything else.
- **Type.** Atkinson Hyperlegible (regular and bold) for the interface; Source Serif 4 only for debate questions and side names.
- **Surfaces.** Flat white sheets on a light grey page, separated by borders. Only the drawer and dialog cast a shadow.

## Architecture

- `lib/parse/`: PPTX parsing with JSZip (slide order from presentation.xml, plus speaker notes) and PDF parsing with unpdf (one page = one "slide").
- `lib/openrouter.ts`: OpenAI-compatible chat calls (SSE streaming and JSON mode).
- `lib/prompts.ts`: one system prompt per role (Analyzer, Brainstorm, Debate A/B, Facilitator, Assessor).
- `lib/retrieval.ts`: sends the whole deck when it is small; for large decks, picks slides by keyword overlap.
- `lib/controller.ts`: the deterministic turn schedule. The LLM never decides navigation.
  - Two opponents: Round 1 A → B → You, Round 2 A → You → B → You, Round 3 A → B → You.
  - One opponent: Round 1 A → You, Round 2 A → You → A → You, Round 3 A → You.
- `lib/voice.ts`: speech synthesis and recognition for voice mode.
- `lib/session.tsx`: session state, persisted to localStorage.
- `app/api/*`: `parse`, `analyze`, `agent` (streaming), `assess`, `status`.
