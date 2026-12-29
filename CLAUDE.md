# SignalMap — Agent Operating Rules

**Project:** SignalMap — AI-powered Malaysian talent demand intelligence (Talentbank Tech Hackathon 2026)
**Team:** Dang Wangi | **Lead:** Fakhrul Azim (fakhrulazim.am@gmail.com)
**Live URL:** https://signal-map-silk.vercel.app/
**Repo:** https://github.com/Azimlearning/SignalMap

**Stack (actual — do not guess from training data):**
- Next.js 16.2.9, React 19, TypeScript strict, Tailwind v4 (CSS-based, no tailwind.config.ts)
- shadcn v4 (`@base-ui/react`) — no `asChild` prop; use `buttonVariants()` on `<Link>`
- Recharts ^3.8.1 | Zustand ^5.0.14
- AI: OpenRouter via `openai` SDK, free models only, in rotation with fallback (list in `lib/claude/client.ts`)
- Env vars: `OPENROUTER_API_KEY`, `NEXT_PUBLIC_APP_URL`

---

## Reference Documents — Read Before Any Task

All project docs live in `docs/`. Before starting work, read the relevant files:

| File | Read when |
|---|---|
| [`docs/CONTEXT.md`](docs/CONTEXT.md) | **Always** — full project context, accurate stack, current build status, decisions made |
| [`docs/CHECKLIST.md`](docs/CHECKLIST.md) | Finding your next task; checking what's done |
| [`docs/PRD.md`](docs/PRD.md) | Before building any feature — requirements and acceptance criteria |
| [`docs/AGENT_BRIEFS.md`](docs/AGENT_BRIEFS.md) | Agent-specific scope and task assignments |
| [`docs/AGENT_GUIDE.md`](docs/AGENT_GUIDE.md) | Coding standards, file ownership, API usage rules |
| [`docs/CONCEPT_BRIEF.md`](docs/CONCEPT_BRIEF.md) | Hackathon concept brief background |
| [`docs/SUPER_PROMPT.md`](docs/SUPER_PROMPT.md) | How to onboard a new parallel agent session |

**`docs/CONTEXT.md` is the single source of truth.** It overrides anything in this file or other docs if they conflict.

---

## Hard Invariants — Never Break

1. **TypeScript strict** — no `any` types, ever
2. **Shared types only from `@/lib/types`** — never duplicate type definitions
3. **AI via `askForJson` from `@/lib/claude/client`** — OpenRouter-backed, not Anthropic direct
4. **API keys only in `.env.local` → `lib/config.ts`** — never hardcode, never commit
5. **Agents never touch each other's files** — coordinate via `docs/CHECKLIST.md` only
6. **API routes are thin** — business logic lives in `lib/`, not in `app/api/`
7. **`response_format: { type: 'json_object' }`** on all AI calls; read response via `completion.choices[0]?.message?.content`
8. **Web APIs in API routes** — use `Request`/`Response`, not `NextResponse`
