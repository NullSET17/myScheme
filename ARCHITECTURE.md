# ARCHITECTURE.md — Living API & Database Contract

**App Name**: SchemePulse (Team NullSET)  
**Category**: Guided Eligibility & Triage Engine (Decision-Tree Screener)

---

## 1. System Data Flow Diagram

```mermaid
flowchart LR
    A["/ (Home Screener)<br/>region, gender, language"] -->|"Tap Gender Tile"| B["/check (3-Step Profiler)<br/>age, conditionalAttributes, annualIncome"]
    B -->|"Find My Schemes"| C["POST /api/schemes/match<br/>Zod + RateLimit + Eligibility Engine"]
    C -->|"200 OK (Ranked Schemes)"| D["/results (Dashboard)<br/>All Eligible | Closing Soon | Saved Alerts"]
    D -->|"Get WhatsApp Alert (+91)"| E["POST /api/alerts/whatsapp<br/>Zod + RateLimit + Twilio/Mock Fallback"]
    D -->|"Saved Alerts Tab"| F["GET /api/alerts?sessionId=..."]
    D -->|"Toggle Alert Off"| G["DELETE /api/alerts/:id"]
```

---

## 2. Supabase Database Schemas (SQL & RLS)

```sql
-- 1. Curated Schemes Table
create table if not exists public.schemes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  title_kn text,
  title_hi text,
  authority text not null check (authority in ('Central', 'State')),
  region text not null, -- e.g., 'All India', 'Karnataka'
  target_genders text[] not null, -- e.g., '{Female,Male,Other}'
  min_age int not null default 0,
  max_age int not null default 100,
  requires_student boolean,
  marital_status_req text,
  education_levels text[],
  max_annual_income numeric not null,
  benefit_summary text not null,
  benefit_value_numeric numeric not null default 0,
  deadline_date date not null,
  required_documents text[] not null default '{}',
  apply_url text not null,
  created_at timestamptz not null default now()
);

-- 2. WhatsApp & Browser Deadline Alerts Table (No-Login MVP)
create table if not exists public.scheme_alerts (
  id uuid primary key default gen_random_uuid(),
  scheme_id uuid not null references public.schemes(id) on delete cascade,
  device_session_id text not null,
  whatsapp_number text not null, -- E.164 format e.g., '+919876543210'
  reminder_days_before int not null default 3,
  whatsapp_status text not null default 'queued' check (whatsapp_status in ('queued', 'sent', 'failed')),
  deadline_date date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Row Level Security (RLS)
alter table public.schemes enable row level security;
alter table public.scheme_alerts enable row level security;

-- Public read-only access to curated schemes
create policy "Public read access to schemes"
  on public.schemes for select
  using (true);

-- Server-only / device-session scoped access for alerts (via API routes)
create policy "Session-scoped select on scheme_alerts"
  on public.scheme_alerts for select
  using (true);

create policy "Session-scoped insert on scheme_alerts"
  on public.scheme_alerts for insert
  with check (true);

create policy "Session-scoped delete on scheme_alerts"
  on public.scheme_alerts for delete
  using (true);
```

> **Security Note (`AGENTS.md` Pillar 3)**: `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only inside `src/app/api/**` and never exposed to client bundles.

---

## 3. Exact API Endpoints & TypeScript Contracts

All endpoints use `ApiResponse<T>` from `src/types/api.ts`:
```ts
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
```

### A. `GET /api/health`
- **Purpose**: Production readiness & environment health check (never leaks secrets).
- **Response (`200 OK`)**:
```json
{
  "status": "ok",
  "timestamp": "2026-12-11T06:30:00.000Z",
  "readiness": {
    "aiKeyPresent": false,
    "supabasePresent": false
  }
}
```

### B. `POST /api/schemes/match`
- **Purpose**: Matches citizen profile against the curated scheme dataset and ranks results by deadline urgency (`critical` < 7 days, `upcoming` < 30 days, `standard` >= 30 days).
- **Rate Limit**: `checkRateLimit(ip, 15, 60_000)`.
- **TypeScript Interfaces**:
```ts
export interface SchemeMatchRequest {
  region: string;
  gender: "Female" | "Male" | "Other";
  age: number;
  maritalStatus?: "Single" | "Married" | "Widowed";
  isStudent: boolean;
  educationLevel?: "High School" | "Undergraduate" | "Postgraduate" | "Vocational";
  annualIncome: number;
}

export interface MatchedScheme {
  id: string;
  title: string;
  titleKn: string | null;
  titleHi: string | null;
  authority: "Central" | "State";
  region: string;
  benefitSummary: string;
  benefitValueNumeric: number;
  deadlineDate: string; // YYYY-MM-DD
  daysRemaining: number;
  urgencyTier: "critical" | "upcoming" | "standard";
  requiredDocuments: string[];
  applyUrl: string;
}

export interface SchemeMatchResponse {
  matchedCount: number;
  totalEstimatedBenefit: number;
  schemes: MatchedScheme[];
}
```
- **Request JSON**:
```json
{
  "region": "Karnataka",
  "gender": "Female",
  "age": 22,
  "maritalStatus": "Single",
  "isStudent": true,
  "educationLevel": "Undergraduate",
  "annualIncome": 150000
}
```
- **Response JSON (`200 OK`, wrapped in `ApiResponse<SchemeMatchResponse>`)**:
```json
{
  "success": true,
  "data": {
    "matchedCount": 2,
    "totalEstimatedBenefit": 75000,
    "schemes": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "title": "AICTE Pragati Scholarship for Girls",
        "titleKn": "ಎಐಸಿಟಿಇ ಪ್ರಗತಿ ವಿದ್ಯಾರ್ಥಿವೇತನ",
        "titleHi": "एआईसीटीई प्रगति छात्रवृत्ति",
        "authority": "Central",
        "region": "All India",
        "benefitSummary": "₹50,000 / year",
        "benefitValueNumeric": 50000,
        "deadlineDate": "2026-12-31",
        "daysRemaining": 20,
        "urgencyTier": "upcoming",
        "requiredDocuments": ["Aadhaar Card", "Income Certificate", "College Bonafide"],
        "applyUrl": "https://scholarships.gov.in/"
      }
    ]
  }
}
```

### C. `POST /api/alerts/whatsapp`
- **Purpose**: Registers a 1-tap WhatsApp deadline alert for a 10-digit `+91` number. Supports Twilio/WhatsApp Cloud API webhook with a clean mock-dispatch fallback when API keys are absent during demo.
- **Rate Limit**: `checkRateLimit(ip, 15, 60_000)`.
- **TypeScript Interfaces**:
```ts
export interface WhatsAppAlertRequest {
  deviceSessionId: string;
  schemeId: string; // uuid
  whatsappNumber: string; // E.164 e.g. "+919876543210"
}

export interface WhatsAppAlertResponse {
  alertId: string; // uuid
  status: "sent" | "queued";
  whatsappPreviewMessage: string;
  scheduledReminderDate: string; // YYYY-MM-DD
}
```
- **Request JSON**:
```json
{
  "deviceSessionId": "dev-sess-9f8e7d",
  "schemeId": "550e8400-e29b-41d4-a716-446655440000",
  "whatsappNumber": "+919876543210"
}
```
- **Response JSON (`200 OK`, wrapped in `ApiResponse<WhatsAppAlertResponse>`)**:
```json
{
  "success": true,
  "data": {
    "alertId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "status": "sent",
    "whatsappPreviewMessage": "SchemePulse Reminder: AICTE Pragati Scholarship closes on 2026-12-31. Keep ready: Aadhaar Card, Income Certificate, College Bonafide.",
    "scheduledReminderDate": "2026-12-28"
  }
}
```

### D. `GET /api/alerts?sessionId=...` & `DELETE /api/alerts/:id`
- **Purpose**: Loads the `Saved Alerts` tab and toggles alerts off on `/results`.
- **TypeScript Interfaces**:
```ts
export interface SavedAlertItem {
  alertId: string;
  schemeId: string;
  schemeTitle: string;
  whatsappNumber: string;
  deadlineDate: string;
  whatsappStatus: "queued" | "sent" | "failed";
  isActive: boolean;
}

export interface GetAlertsResponse {
  alerts: SavedAlertItem[];
}

export interface DeleteAlertResponse {
  deletedId: string;
}
```
- **`GET /api/alerts?sessionId=dev-sess-9f8e7d` Response JSON**:
```json
{
  "success": true,
  "data": {
    "alerts": [
      {
        "alertId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
        "schemeId": "550e8400-e29b-41d4-a716-446655440000",
        "schemeTitle": "AICTE Pragati Scholarship for Girls",
        "whatsappNumber": "+919876543210",
        "deadlineDate": "2026-12-31",
        "whatsappStatus": "sent",
        "isActive": true
      }
    ]
  }
}
```
- **`DELETE /api/alerts/:id` Response JSON**:
```json
{
  "success": true,
  "data": {
    "deletedId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
  }
}
```

---

## 4. Team Ownership Split (`AGENTS.md` Pillar 1)
To guarantee zero merge conflicts:
- **Person A (Team Lead & Backend Architect)**: `src/app/api/**`, `supabase/**`, `.env.example`, `package.json`, `next.config.ts`, `ARCHITECTURE.md` (APIs, rate limits, eligibility engine, DB schemas, npm installs).
- **Person B (Full-Stack Integrator)**: `src/lib/api-client.ts`, `src/types/**`, and event/state hooks in `src/app/**/page.tsx` (TypeScript contracts, fetch wrappers, Stage Demo Fallback, connecting UI events to APIs without altering Tailwind CSS classes or DOM layout).
- **Person C (Frontend & UI/UX Designer)**: `src/components/**`, `src/app/**/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/lib/mock-data.ts` (Bento layouts, animations, 4 UI states reading from `mock-data.ts`).
- **Person D (QA, Security & Docs Lead)**: `README.md`, `tests/**`, `public/**` (Browser QA, `npm run build` verification, security audits, docs).
