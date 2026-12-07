# SIFU — Learn by debating

**Live app:** https://sifu-app-two.vercel.app/ (no login needed; use Chrome, Edge or Safari for voice mode)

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
| `/brainstorm` | 04 Brainstorm: claim, evidence, objection, then a summary |
| `/position` | 05 Choose position and edit the opening drafted from the brainstorm |
| `/debate` | 06 Debate, three rounds |
| `/followup` | 07 Follow-up questions |
| `/quiz` | Quiz on the material (added after DP3) |
| `/summary` | 08 Summary, rubric, quiz result and reflection |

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

## How the DP4 feedback is addressed

| Feedback | Implementation |
|---|---|
| Questions not always central; no priority shown | The analyzer lists the main ideas of the whole deck first, then writes one question per idea. Questions are ranked, labelled and show how many slides they cover. |
| Students don't know when to end the brainstorm | Three visible steps (claim, evidence, objection), then the agent sums up and points to the next page. |
| Writing the opening again is redundant | The brainstorm is drafted into an opening argument. The student edits it and it is posted as their first turn. |
| No way back to an earlier stage | Back links, a clickable progress bar, and a button to return. An ended debate can be reread or resumed. |
| Slide references shown as text | A cited PDF page opens as a picture. PowerPoint slides show their text laid out like a slide. |
| Agents too verbose | At most 45 words per turn, one idea, and the student answers each challenge before the next. |
| Agents challenge everything | Debaters judge each point against the material and say what they accept ("Agrees with you", "Agrees in part"). |

## Quiz

After the follow-up questions and before the feedback, the student takes a five-question multiple-choice quiz on the course material. It sits there for three reasons:

- The debate and the facilitator's follow-up are both conversations about the same arguments, so they stay back to back. In the progress bar the follow-up belongs to the Debate step.
- The quiz checks knowledge (do you know the concepts, including the other sides), while the follow-up checks reasoning (can you defend or qualify your view). Both are useful, so the quiz is added rather than replacing the follow-up.
- A quiz is naturally followed by its results. The feedback page shows the score and each missed question with its slide, and the feedback assessor receives the quiz results.

The Quiz agent writes about two questions on the student's side, two on the opposing sides and one on how they differ or on a concept missed in the debate. Answers are checked one at a time with an explanation and a slide link. The options are shuffled on the server so the correct one is not always in the same place. Students can skip the quiz.

## Design system

All tokens live at the top of `app/globals.css`; icons are inline SVGs in `components/icons.tsx`.

- **Color means who.** You are blue, opponent A is amber, opponent B is teal, and the guide agents (Brainstorm, Facilitator) are graphite. Each speaker keeps its color on its avatar, name, side chip and message.
- **Highlighter yellow means "needs you now"**: your turn, the current step and the current round. It is not used for anything else.
- **Type.** Atkinson Hyperlegible (regular and bold) for the interface; Source Serif 4 only for debate questions and side names.
- **Surfaces.** Flat white sheets on a light grey page, separated by borders. Only the drawer and dialog cast a shadow.

## Architecture

- `lib/parse/`: reads slides in the browser (`read.ts`), so files up to 20 MB work although the host caps uploads at 4.5 MB. PPTX uses JSZip (slide order from presentation.xml, plus speaker notes) and PDF uses unpdf (one page = one "slide"). `/api/parse` is a fallback for small files.
- `lib/files.ts`, `lib/pageImage.ts`: keep the PDF in the student's browser (IndexedDB) and draw cited pages as pictures. Nothing is uploaded.
- `lib/openrouter.ts`: OpenAI-compatible chat calls (SSE streaming and JSON mode).
- `lib/prompts.ts`: one system prompt per role (Analyzer, Brainstorm, Debate A/B, Facilitator, Assessor).
- `lib/retrieval.ts`: sends the whole deck when it is small; for large decks, picks slides by keyword overlap. The analyzer always sees every slide, trimmed to fit.
- `lib/topics.ts`: cleans and ranks the proposed questions. `lib/debate.ts`: the opening draft and the debaters' replies. `lib/flow.ts`: progress and going back.
- `lib/controller.ts`: the deterministic turn schedule. The LLM never decides navigation.
- `lib/quiz.ts`: validates and shuffles the model-written quiz, scores it, and tracks which question is on screen.
  - The student's opening, written on `/position`, is their first turn.
  - Two opponents: Round 1 You, A, B. Round 2 You, A, You, B, You. Round 3 A, B, You.
  - One opponent: Round 1 You, A. Round 2 You, A, You, A, You. Round 3 A, You.
- `lib/voice.ts`: speech synthesis and recognition for voice mode.
- `lib/session.tsx`: session state, persisted to localStorage.
- `app/api/*`: `parse`, `analyze`, `agent` (streaming), `opening`, `quiz`, `assess`, `status`.
