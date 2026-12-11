# CLAUDE.md

You are working on **SchemeTriage**, a Guided Eligibility & Triage App built with Next.js App Router (TypeScript strict, Tailwind CSS v4).

## Mandatory Rules
1. **Strictly obey `AGENTS.md`** — every prompt starts with `I am Person [A/B/C/D]`. Refuse to modify files outside the active role's scope unless explicitly instructed by Person A.
2. **Strictly obey `ARCHITECTURE.md`** — treat it as the living API, data-model, and database contract. Update it whenever endpoints, schemas, or contracts change.
3. **Follow `.agent/skills/ui-ux-pro-max.md` and `.agent/skills/composition-patterns.md`** for all UI, layout, and component composition work.
4. **Zero-Crash & Security First**: Never leak secrets, never skip `zod` validation, never use `dangerouslySetInnerHTML`, and always verify `npm run build` passes cleanly.
