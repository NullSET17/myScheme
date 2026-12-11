# ARCHITECTURE.md — Living API & Database Contract

## 1. Product Scope (3-Screen Flow)
1. **Home / Screener Start (`/`)**: Region/State selector, Language toggle, and 3 large tactile Gender tiles (`Female`, `Male`, `Other`). Tapping a tile saves `{ region, gender }` and advances to `/check`.
2. **Eligibility Profiler (`/check`)**: 3-step progressive card stepper:
   - Step 1 (Age): Age selector/slider.
   - Step 2 (Smart Branching): Conditional follow-ups based on prior inputs (e.g., if `Female` & `20+`, asks Marital Status & Student Status; if `Student`, asks Education Level).
   - Step 3 (Income): Household annual income bracket selector.
   - Action: "Find My Schemes" matches the profile against the scheme dataset and routes to `/results`.
3. **Matched Schemes Dashboard (`/results`)**: Top summary strip (total matched schemes + "Edit Profile" button), filter tabs (`All Eligible`, `Closing Soon`, `Saved Alerts`), and a scannable card grid showing benefit value, color-coded Final Application Date, required document checklist, direct Apply link, and Deadline Alert toggle.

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

### Standard Response Envelope (`src/types/api.ts`)
```ts
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
```

## 3. Data & Storage
- **Curated Dataset**: 15–20 real central and state welfare schemes, scholarships, and subsidies with explicit eligibility rules, required documents, benefit values, and application deadlines.
- **Rate Limiting**: `src/lib/rate-limit.ts` (`checkRateLimit(ip, limit = 15, windowMs = 60_000)`) protects all public AI/API routes.
- **Supabase (Optional/Server-Only)**: All privileged DB calls run strictly inside `src/app/api/**` using `SUPABASE_SERVICE_ROLE_KEY` with Row Level Security (RLS) enabled on all tables.
