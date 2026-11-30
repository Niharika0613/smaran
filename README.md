# Smaran (स्मरण) — Explainable Memory-Care Platform

Non-pharmacological reminiscence therapy for dementia & Alzheimer's.
Era-filtered real music + archival family photos + iso-principle acoustic
deceleration for sundowning. Caregiver-proxy consent model. Explainable,
deterministic clinical decision support + optional AI assist.

## Stack
Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui (New York) ·
Prisma + SQLite · Zustand · TanStack Query · Recharts · Framer Motion ·
z-ai-web-dev-sdk (AI assist: LLM physician-note draft, VLM photo caption +
medical-report parse, TTS story read-aloud, image generation).

## Run locally

```bash
bun install                 # install dependencies
bun run db:push             # sync the Prisma schema to the SQLite db
bun run db:generate         # generate the Prisma client
bun run prisma/seed.ts      # seed 3 demo patients + 29 real classic songs
bun run dev                 # start on http://localhost:3000
```

The repo already includes a seeded `db/custom.db` (3 patients, 29 real songs,
resolved song previews), so it works out of the box after `bun install`.

## The app

One unified shell with role switching:
- **Landing** — public hero, the science, 1-click demo logins.
- **Caregiver dashboard** — operational home (today's session, mood, recent
  listening, add-memory, AI-assist, register patient).
- **Doctor dashboard** — clinical home (diagnosis/stage/onset/meds, MMSE
  trajectory with stage thresholds, vitals trend, notes, monthly PDF report).
- **Patient Lounge** — cinematic listening room: real song audio (30s legal
  iTunes previews), spinning turntable, album-art memories, mood orb,
  iso-principle deceleration visual, one-tap controls.

## Key API routes
- `GET /api/patients`, `POST /api/patients` (intake create)
- `GET /api/patients/[id]`, `GET /api/patients/[id]/tracks?targetBpm=`
- `GET /api/tracks/[id]/preview` (resolves + caches a legal iTunes preview)
- `POST /api/sessions/feedback` (implicit adaptive ranking: skip -1 / replay+complete +2 / zoom +3)
- `POST /api/ai/physician-note` (LLM draft) · `POST /api/ai/photo-caption` (VLM)
  · `POST /api/ai/medical-parse` (VLM report extraction) · `POST /api/ai/story-tts`
  · `POST /api/ai/archival-image`
- `GET /api/reports/monthly-pdf?patientId=` (printable clinical summary)

## Scripts
- `bun run dev` — dev server (port 3000)
- `bun run lint` — ESLint
- `bun run db:push` / `db:generate` / `db:migrate`
- `bun run prisma/seed.ts` — seed demo data

## Notes
- Audio: real song metadata + 30-second legal iTunes previews (no copyrighted
  recordings are shipped). The iso-principle is the visual deceleration +
  cross-song sequencing.
- Privacy-by-design: all data stays on the deployment server (SQLite). No
  third-party cloud.
- Medical disclaimer: Smaran is an assistive, non-pharmacological supportive
  platform — **not** a clinical diagnostic system or medical treatment.
