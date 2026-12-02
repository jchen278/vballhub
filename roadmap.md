# **vballHub Project Roadmap & Todos**

## **Technical execution plan and full-stack implementation tracker**

# **Phase 1: Cloud Accounts & Local Setup (Right Now)**

- [x] **Provision Free Cloud Services:**  
  * **PostgreSQL:** Create a project on Neon (or Supabase) and copy your `DATABASE_URL`.  
  * **Auth0:** Create a Regular Web Application, set up an admin role in RBAC, and copy your domain, client ID, and client secret.  
  * **Google AI Studio:** Copy your free `GEMINI_API_KEY`.  
- [x] **Configure Local Environment Files:** Save your Next.js/Auth0/DB variables in `apps/web/.env.local` and `GEMINI_API_KEY` in `services/ingest/.env` (both ignored by `.gitignore`).  
- [x] **Add Gemini CLI MCPs:** Run `gemini mcp add --transport http context7 https://mcp.context7.com/mcp` for live framework docs (and optionally add the Neon/Supabase MCP once your DB URL is ready).

# **Phase 2: Database & Next.js Foundation (apps/web)**

- [x] **Scaffold Next.js:** Run `npx create-next-app@latest . --typescript --tailwind --app` inside `apps/web` and install `shadcn/ui` \+ `Lucide` icons.  
- [x] **Define Database Schema:** Set up Prisma (or Drizzle) with your core tables (`Venue`, `Event`, `EventDivision`, `Submission`) and enums:  
  * `event_type`: tournament, league, drop\_in  
  * `surface`: indoor, beach, grass  
  * `registration_status`: upcoming, open, waitlist, sold\_out  
  * `submission_status`: pending, published, expired  
- [x] **Seed Vancouver Venues:** Write a seed script populating the 15–20 major Metro Vancouver gyms and beach courts (Kits Beach, Spanish Banks, UBC, Richmond Oval, Bonsor, etc.) with verified coordinates.  
- [x] **Wire Up Auth0 RBAC:** Port your Auth0 login/logout routes and RB

**Phase 3: Core Admin & Public MVP Features**

- [x] AC middleware from SpreadTheLoaf to lock down `/admin` routes.  
- [ ] **Build Admin Review Queue (/admin):** Create a manual "Create Event" form and a review dashboard where you can approve, edit, or reject pending submissions and toggle registration statuses.  
- [ ] **Build Public Discovery UI (/):**  
  * Implement shared filter state (Event Type, Surface, Format, Skill Level, Registration Status, Date).  
  * Build the three synchronized views: List View, Calendar Grid (handling multi-week leagues cleanly), and Leaflet \+ OpenStreetMap venue pin map.  
- [ ] **Add One-Click .ics Export:** Create an API route generating `America/Vancouver` timezone-aware `.ics` calendar files for individual events.  
- [ ] **Build Public Organizer Submission Form (/submit):** Create a mobile-friendly form with a searchable venue dropdown (+ "Other" fallback) that inserts new entries into Postgres with `status = 'pending'`.

# **Phase 4: Python FastAPI Poster Extractor (services/ingest)**

- [ ] **Bootstrap FastAPI:** Set up a Python 3.12+ `.venv` in `services/ingest` with `fastapi`, `uvicorn`, `pydantic`, `google-genai`, and `pillow`.  
- [ ] **Build /extract/poster Endpoint:** Pass uploaded poster images \+ optional caption text to Gemini multimodal Structured Outputs, returning validated Pydantic JSON (`display_label`, `skill_score`, and nullable `price`/`end_time`/`registration_deadline`).  
- [ ] **Connect to Admin UI:** Allow dropping a tournament poster screenshot directly into `/admin` (or `/submit`) to auto-fill the event form before you click Approve.

# **Phase 5: DevOps, Testing & Launch**

- [ ] **Dockerize & Add Tests:** Write a `Dockerfile` for `services/ingest`, a root `docker-compose.yml`, unit tests (`Vitest` for `.ics`/`Zod`, `pytest` for FastAPI), and a `.github/workflows/ci.yml` pipeline.  
- [ ] **Deploy MVP:** Deploy `apps/web` to Vercel and `services/ingest` to Render (or AWS App Runner), seed 10–15 real upcoming Vancouver tournaments/leagues, and share the link with local players.

# **Phase 6: Post-MVP Resume Upgrades (v1.1+)**

- [ ] **AWS S3 Poster Storage:** Store uploaded poster images in an S3 bucket instead of temporary links.  
- [ ] **PostGIS & Redis:** Enable PostGIS for "within X km" distance filtering and Upstash Redis for rate-limiting `/submit` and caching public feeds.  
- [ ] **Automated Scrapers & Alerts:** Add scheduled Playwright/scraper jobs for organizer sites and Discord webhook alerts for newly approved events.

