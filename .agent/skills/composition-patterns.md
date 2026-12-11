# Composition Patterns Skill

## 1. Modular Component Architecture
- Keep every component under **200 lines**; extract focused subcomponents or helpers when a file grows beyond that threshold.
- Prefer composition over prop-drilling: pass children or slot props where appropriate.

## 2. Strict Server vs. Client Separation
- Keep `src/app/layout.tsx` and route `page.tsx` shells as **Server Components** whenever possible.
- Add `"use client"` **only** on interactive leaf nodes (forms, steppers, toggles, toast triggers, keyboard shortcut listeners).

## 3. Safe Data Fetching & Effects
- Never run raw `fetch()` loops inside `useEffect` without strict dependency guards and `AbortController` cleanup signals.
- Always guard against double-clicks (`disabled={isLoading}`) and abort superseded requests.
- Use optional chaining and safe fallbacks (`data?.items ?? []`) so partial or empty payloads never crash the UI.
