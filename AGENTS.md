# AGENTS.md — Engineering & Team Governance

## Pillar 1 — Role Identification & Strict File Ownership
Every prompt starts with `I am Person [A/B/C/D]`. Refuse to modify files outside the active role's scope unless explicitly instructed by Person A:

- **Person A (Team Lead & Backend Architect)**: `src/app/api/**`, `supabase/**`, `.env.example`, `package.json`, `next.config.ts`, `ARCHITECTURE.md` (APIs, rate limits, AI logic, DB schemas, npm installs).
- **Person B (Full-Stack Integrator)**: `src/lib/api-client.ts`, `src/types/**`, and event/state hooks in `src/app/**/page.tsx` (TypeScript contracts, fetch wrappers, Stage Demo Fallback, and connecting UI events to APIs without altering Tailwind CSS classes or DOM layout).
- **Person C (Frontend & UI/UX Designer)**: `src/components/**`, `src/app/**/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/lib/mock-data.ts` (Bento layouts, animations, and 4 UI states reading from `mock-data.ts`).
- **Person D (QA, Security & Docs Lead)**: `README.md`, `tests/**`, `public/**` (Browser QA, `npm run build` verification, security audits, docs).

---

## Pillar 2 — Anti-Vibe-Code & Zero-Crash Engineering Rules
1. **Defensive Null Safety**: Always use optional chaining and fallbacks (`data?.items ?? []`) so UI components never crash on empty or partial payloads.
2. **Double-Click & Idempotency Locks**: Disable every submit button (`disabled={isLoading}`) while pending, abort duplicate requests via `AbortController`, and prevent duplicate DB inserts on network retries.
3. **Safe AI JSON Parsing**: Enable native JSON output mode on LLM calls, strip markdown fences (triple backticks), and validate outputs with `zod` inside `try/catch` blocks; never trust raw `JSON.parse()`.
4. **Streaming & Timeout Resilience**: Use SSE `ReadableStream` responses or `AbortController` timeouts (`<= 9000ms`) on external AI calls so Vercel functions return clean `504` JSON errors rather than hanging.
5. **No Infinite `useEffect` Loops**: Never run raw `fetch()` inside `useEffect` without strict dependency guards and cleanup signals.
6. **File Upload Hard Limits**: Reject uploads `> 4MB` or outside explicit MIME allowlists (`application/pdf`, `image/png`, `image/jpeg`, `text/plain`) BEFORE reading file buffers into memory.
7. **Strict TypeScript & Build Hygiene**: Never leave unused variables, implicit `any` types, or unescaped JSX entities that fail `next build`.

---

## Pillar 3 — Mandatory Security Guardrails (Zero-Tolerance)
1. **Server-Only Secret Isolation**: Never prefix private keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) with `NEXT_PUBLIC_`. Run all AI/privileged DB calls strictly inside `src/app/api/**`.
2. **Credential Hygiene**: Keep `.env.local` in `.gitignore`; never hardcode secrets.
3. **Strict Input Validation & Safe IP Extraction**: Validate all API bodies with `zod`, cap text (`<= 10,000` chars), extract client IP safely via `request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1"` (never `request.ip`), and call `checkRateLimit(ip)` on every public AI route.
4. **SSRF & URL Protection**: Enforce `https://` protocol only on user-supplied URLs and strictly block `localhost`, `127.0.0.1`, `0.0.0.0`, and private IP ranges.
5. **Database RLS**: Never expose `SUPABASE_SERVICE_ROLE_KEY` to client bundles; enable Row Level Security (RLS) on all Supabase tables.
6. **XSS & Prompt Injection Defense**: Never use `dangerouslySetInnerHTML` on user text or AI outputs; isolate system prompts from untrusted user strings.
7. **Sanitized Error Responses**: Never leak raw stack traces, SQL errors, or internal file paths in API JSON responses.

---

## Pillar 4 — Git & GitHub Judge-Readiness
- Never commit directly to `main` (use `feat/backend`, `feat/integration`, `feat/frontend`, `docs/qa`).
- Commit small working milestones with clean diffs.
- Verify `git status` shows zero `.env` files before merging.

---

## Pillar 5 — Vercel Production Deployment Gate
- Run `npm run build` locally to fix every TypeScript/ESLint error before deploy.
- Mirror all `.env.local` keys into Vercel Environment Variables.
- Verify `GET /api/health` returns `"status": "ok"` in production.
