# UI/UX Pro Max Skill

## 1. Reference-Driven Ingestion
- When Person C pastes a Magic UI, v0, Aceternity, or React Bits link/CLI/code, treat it as the visual source of truth.
- Place components cleanly in `src/components/`.
- Sync dark/light polarity in `src/app/layout.tsx` and `src/app/globals.css`.
- Register custom Tailwind v4 `@keyframes` inside `@theme` in `src/app/globals.css`.
- If no reference is pasted, default cleanly to shadcn/ui semantic tokens with one high-contrast primary accent.

## 2. Strict 60-30-10 Color & Contrast
- **60%**: Dominant canvas with chosen texture.
- **30%**: Elevated Bento surfaces with crisp `1px–2px` borders.
- **10%**: Single focal accent.
- Minimum `14px` (`text-sm`) readable body text.

## 3. Desktop Workstation Ergonomics (`md:` / `lg:`)
- 12-column split workspace (`lg:col-span-5` inputs left, `lg:col-span-7` outputs right inside `max-w-7xl` above the fold).
- Compact desktop control density (`md:min-h-9 md:text-sm`).
- `Ctrl/Cmd + Enter` submit & `Esc` reset shortcuts with `<kbd>` badges.
- Crisp pointer hover transitions.

## 4. Mobile-First Ergonomics (`< 768px`)
- Minimum `44px x 44px` (`min-h-11 min-w-11`) touch targets with `gap-2` spacing.
- `text-base md:text-sm` (16px mobile) inputs to prevent browser auto-zoom.
- `min-h-dvh` viewport height.
- `ResponsiveContainer` on charts.
- `min-w-0` + `break-words` to prevent horizontal scrolling down to `375px`.

## 5. Zero Broken Links & 4 Mandatory UI States
- Open directly into the core utility (`<= 8-word` headline) with zero dead `#` nav links or non-functional buttons.
- Display `font-mono` live execution telemetry (latency/confidence).
- Use `recharts` ONLY for genuine numerical metrics.
- Implement all 4 mandatory UI states:
  1. **Empty state**: 3 clickable demo chips from `src/lib/mock-data.ts`.
  2. **Loading state**: Layout-matched Skeleton loading with step pills (no bare spinners).
  3. **Populated state**: One-click copy + `sonner` toast.
  4. **Error state**: Non-blocking `sonner` Error toast with retry trigger plus automatic offline/network-drop fallback support.
