# ARCHITECTURE.md — Living API & Database Contract

**App Name**: SchemePulse  
**Category**: Guided Eligibility & Triage Engine (Decision-Tree Screener)

## 1. Product Scope (Locked 3-Screen Flow)
1. **Home / Screener Start (`/`)**:
   - Top Bar: SchemePulse logo + 1-tap Language Switcher (`English` / `ಕನ್ನಡ` / `हिंदी`).
   - Center Hero Card: Headline ("Find Government Schemes You Qualify For in 30 Seconds"), State/Region dropdown (defaulting to `Karnataka` / `All India`), and 3 large tactile Gender tiles (`Female`, `Male`, `Other`).
   - Bottom Strip: Active schemes counter + "No Login Required" trust badge.
   - Action: Tapping a Gender tile saves `{ region, gender, language }` to state/URL params and auto-advances immediately to `/check`.
2. **Eligibility Profiler (`/check`)**:
   - Top Bar: 3-step visual progress bar (`1. Age` → `2. Life Stage` → `3. Income`) + Back button.
   - Step 1 (Age): Numeric age stepper/slider + quick-select age brackets.
   - Step 2 (Adaptive Branching): Dynamically renders only relevant follow-ups based on `{ gender, age }` (e.g., if `Female` & `20+`, shows Marital Status & Student Status toggles; if `Student` or `<20`, shows Education Level pills).
   - Step 3 (Household Income): Annual family income bracket cards (`< ₹1L`, `₹1L–₹2.5L`, `₹2.5L–₹5L`, `₹5L+`).
   - Action: Clicking "Find My Schemes" sends `{ region, gender, age, conditionalAttributes, annualIncome }` to `POST /api/schemes/match` and navigates to `/results`.
3. **Matched Schemes & WhatsApp Alert Dashboard (`/results`)**:
   - Top Summary Strip: Total matched schemes count, total estimated annual benefit (`₹`), and "Edit Profile" button.
   - Urgency Filter Tabs: `All Eligible`, `Closing Soon (< 15 Days)`, and `Saved Alerts`.
   - Action Card Grid: Scheme Name + Authority badge (`Central` / `State`), Benefit amount + color-coded Final Date Countdown badge (`Red < 7 days`, `Amber < 30 days`), expandable "Required Documents" checklist, primary "Apply Official" link, and "Get WhatsApp Alert" button.
   - Action: Clicking "Get WhatsApp Alert" opens a lightweight inline modal for a 10-digit `+91` WhatsApp number, hits `POST /api/alerts/whatsapp`, displays an instant WhatsApp reminder preview card, and updates the card state to `WhatsApp Alert Active ✓`.

## 2. API Endpoints

### `GET /api/health`
- **Purpose**: Production readiness & environment health check (never leaks secrets).
- **Response (`200 OK`)**:
```json
{
  "status": "ok",
  "timestamp": "2026-12-11T05:50:00.000Z",
  "readiness": {
    "aiKeyPresent": false,
    "supabasePresent": false
  }
}
```

### `POST /api/schemes/match`
- **Purpose**: Matches citizen profile `{ region, gender, age, conditionalAttributes, annualIncome }` against the curated scheme dataset and ranks results by deadline urgency.
- **Rate Limit**: `checkRateLimit(ip, 15, 60_000)`.
- **Validation**: Strict `zod` schema on request body.
- **Response**: `ApiResponse<{ schemes: MatchedScheme[]; totalAnnualBenefit: number }>`

### `POST /api/alerts/whatsapp`
- **Purpose**: Registers a 1-tap WhatsApp deadline alert for a 10-digit `+91` number and returns a structured reminder preview.
- **Rate Limit**: `checkRateLimit(ip, 15, 60_000)`.
- **Validation**: Strict `zod` schema (`phone` 10-digit Indian mobile, `schemeId`).
- **Response**: `ApiResponse<{ alertId: string; previewMessage: string; scheduledFor: string }>`

### Standard Response Envelope (`src/types/api.ts`)
```ts
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
```

## 3. Data & Storage
- **Curated Dataset**: 15–20 real Central and State (Karnataka / All India) welfare schemes, scholarships, and subsidies with explicit eligibility rules, required documents, benefit values, and application deadlines.
- **Rate Limiting**: `src/lib/rate-limit.ts` (`checkRateLimit(ip, limit = 15, windowMs = 60_000)`) protects all public API routes.
- **Supabase (Optional/Server-Only)**: All privileged DB calls run strictly inside `src/app/api/**` using `SUPABASE_SERVICE_ROLE_KEY` with Row Level Security (RLS) enabled on all tables.
