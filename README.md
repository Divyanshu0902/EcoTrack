<div align="center">

<img src="./client/public/logo.svg" alt="EcoTrack Logo" width="56" height="56" />

# ECOTRACK

**E-Waste Intake, Privacy-Safe Tracking & Evidence-Based Chain of Custody**

*Safe preparation → Structured intake → Verifiable handoff → Honest outcome.*

[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=080808)](#tech-stack)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=080808)](#tech-stack)
[![Express](https://img.shields.io/badge/Express-5-080808?style=flat-square&logo=express&logoColor=F5F5EB)](#tech-stack)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white)](#tech-stack)
[![PostgreSQL](https://img.shields.io/badge/Neon-PostgreSQL-00E599?style=flat-square&logo=postgresql&logoColor=080808)](#tech-stack)
[![Vitest](https://img.shields.io/badge/Tests-16%2F16%20Passing-D4FF00?style=flat-square&logo=vitest&logoColor=080808)](#quick-start)

</div>

---

## Architecture

```mermaid
flowchart LR
  B["Browser (React 19 + Vite + Tailwind v4)"] -->|"/api/* (same-origin)"| CF["Cloudflare Pages Function Proxy"]
  CF -->|"HTTPS + Cookie + X-Requested-With"| API["Express 5 REST API (Render Free)"]
  API -->|"Prisma 6 ORM (PgBouncer)"| DB[("Neon PostgreSQL")]
```

---

## Custody Lifecycle

```mermaid
flowchart LR
  S["SUBMITTED"] -->|"PICKUP only"| SC["SCHEDULED"]
  S -->|"DROP_OFF"| C["COLLECTED"]
  SC --> C
  C --> F["AT_FACILITY"]
  F --> R["RECYCLED"]
  F --> RU["REUSED"]
  S -.->|"Reason + Note"| X["CANCELLED / REJECTED"]
  SC -.->|"Reason + Note"| X
```

| Verification Level | Meaning |
| :--- | :--- |
| `SELF_REPORTED` | Citizen submission logged (unverified) |
| `OPERATOR_LOGGED` | Admin updated status (not facility-verified) |
| `FACILITY_CONFIRMED` | Recycler manifest / evidence reference recorded |
| `DEMO_SIMULATED` | Clearly marked demonstration data |

---

## Core Capabilities

| Surface | Highlights |
| :--- | :--- |
| **Disposal Guide** (`/guide`) | Hazard classifications (`LOW` / `MEDIUM` / `HIGH`), data-wipe reminders, preparation checklists, source provenance |
| **Drop-Off Hubs** (`/drop-off`) | Hub directory with operating hours and explicit `DEMO` disclaimers |
| **3-Step Intake** (`/submit`) | `DROP_OFF` & `PICKUP` validation, `HIGH` hazard acknowledgement, instant QR PNG label + private `/track#<token>` link |
| **Zero-PII Tracker** (`/track`) | 192-bit SHA-256 hashed token lookup, webcam & image QR scanning (`html5-qrcode`), public custody timeline |
| **Admin Console** (`/admin`) | `HttpOnly` DB sessions (`connect-pg-simple`), CSRF guard, live KPIs & status chart, audit trail, `<dialog>` transitions |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, React Router 7, Lucide React, `html5-qrcode` |
| **Backend** | Node.js 22, Express 5, Zod 4, Helmet, CORS, `express-rate-limit`, `bcryptjs`, `qrcode` |
| **Auth & Sessions** | `express-session` + `connect-pg-simple` (`user_sessions`), `X-Requested-With` CSRF guard |
| **Database** | PostgreSQL (Neon) + Prisma 6 ORM (`pgbouncer=true` pooled runtime, direct CLI migrations) |
| **Testing** | Vitest 5 + Supertest 7 (`11` unit + `5` live PostgreSQL integration tests) |
| **Hosting Target** | Cloudflare Pages + Pages Functions (`/api/*`) · Render Free · Neon Free (`₹0/month`) |

---

## Security & Privacy Model

- **Split Tracking Credentials:** Human-readable `ECO-YY-XXXX` codes cannot unlock records. Private tracking URLs use a 192-bit CSPRNG token stored **only as a SHA-256 hash** in PostgreSQL and passed in the URL `#fragment` (never sent in HTTP `Referer`).
- **Zero-PII Public DTO:** `/api/track/lookup` allowlists only item, condition, hazard, hub name, status, and sanitized custody events — never names, emails, phones, pickup areas, or internal notes.
- **Session Hardening:** `HttpOnly`, `SameSite=Lax`, `Secure` (prod) cookies with `req.session.regenerate()` on login and DB re-verification on every `/api/admin/*` request.

---

<details>
<summary><strong>Quick Start & Commands (Local Development)</strong></summary>

```bash
# 1. Install dependencies
npm --prefix server install
npm --prefix client install

# 2. Configure local environment variables (never commit .env)
#    server/.env -> DATABASE_URL, DIRECT_URL, SESSION_SECRET, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
#    client/.env -> VITE_API_BASE_URL="/api"

# 3. Run migrations & seed development data
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed

# 4. Start backend (:5000) and frontend (:5173) in separate terminals
npm run dev:server
npm run dev:client
```

### Verification Commands

```bash
npm --prefix server run check   # JS syntax verification across server/
npm --prefix server test        # Vitest unit + live integration suite (16 tests)
npm run build:client            # Vite production bundle (client/dist/)
```

</details>

---

<div align="center">
  <sub>Built with pure JavaScript (ES6+) · <a href="https://github.com/Divyanshu0902/EcoTrack">github.com/Divyanshu0902/EcoTrack</a></sub>
</div>
