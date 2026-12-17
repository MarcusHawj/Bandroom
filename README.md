# 🎸 BandRoom

**Practices, songs, and setlists in one place.**

BandRoom is a web app that helps a band stay organized. Band members keep their song library, setlists, practice schedule, and availability in one shared place instead of scattered across group chats, voice memos, and notes apps. Each member marks when they're free, and BandRoom finds a practice time that works for everyone.

**Live demo:** https://bandroom-frontend-53569477928.us-central1.run.app/

![CI](https://github.com/MarcusHawj/Bandroom/actions/workflows/ci-cd.yml/badge.svg)

---

## Why I built it

I play drums, guitar, piano, and bass, and I've been in a band. Practice times get planned in group chats where messages get buried, song ideas sit in voice memos on different phones, and setlists end up on paper. Just finding a time when *everyone* can practice can take dozens of messages. BandRoom gives the band one shared place for all of it.

This is a solo project, built for my Modern Technologies course to practice a full software workflow: planning in sprints, feature branches and pull requests, automated tests, containers, and CI/CD.

---

## Features

| Area | What it does | Sprint |
|---|---|---|
| 🎵 **Songs** | Song library with key, tempo (BPM), notes, and a status of New, Learning, or Performance-ready. Search by title or notes, filter by status, and see a progress bar of how many songs are performance-ready. Add, edit, and delete songs. | 1, polished in 3 |
| 📝 **Setlists** | Build numbered setlists from the song library, then add, remove, and reorder songs. Each setlist shows its song count and warns when it includes songs that aren't performance-ready. | 1, polished in 3 |
| 📅 **Practices** | Schedule practices with date, time, location, and what to work on. Upcoming practices are sorted by date, and past ones are hidden. | 1 |
| 🗓️ **Availability** | Each member marks when they're free on a weekly grid (2-hour blocks, 10am–10pm). A heat map shows how many members are free in each block, BandRoom lists the times when everyone is free (or all but one), and **Schedule practice** books the next matching date in one click. | 3 |
| 🐳 **Docker** | Frontend and backend each have a Dockerfile, and `docker-compose.yml` runs both locally. | 1 |
| ⚙️ **CI/CD** | GitHub Actions runs all tests and builds both Docker images on every push and pull request. On pushes to `main`, it deploys automatically to Google Cloud Run if everything passes. | 2 |
| ☁️ **Cloud Run** | Frontend and backend both run on Google Cloud Run, with data stored in Firestore. | 2 |

Deleting a song, setlist, practice, or member asks for confirmation first.

---

## Tech stack

```
Browser ──► Frontend (React + Vite) ──► Backend API (Node.js + Express) ──► Database
            Cloud Run (nginx)            Cloud Run                         (Firestore in production,
                                                                            in-memory store locally)
```

- **Frontend:** React 18, Vite, served by nginx in its Docker image
- **Backend:** Node.js, Express REST API with input validation (for example, a song needs a title and a positive BPM, and availability slots must be real days and times)
- **Database:** Google Firestore in production; an in-memory store for local development and tests
- **Testing:** Jest + Supertest (backend), Vitest + React Testing Library (frontend)
- **DevOps:** Docker, Docker Compose, GitHub Actions, Google Cloud Build, Google Cloud Run
- **Planning:** Jira and Confluence (sprints and documentation)

### How the availability finder works

Each member's free times are saved as a list of slots like `Mon-18` (Monday 6–8pm). The backend counts how many members chose each slot. If the count equals the number of members, everyone is free. If it's one less, all but one are free. The frontend uses the same counts to color the heat map, and **Schedule practice** creates a practice on the next calendar date that falls on that day.

---

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET / POST | `/api/songs` | List or create songs |
| PUT / DELETE | `/api/songs/:id` | Update or delete a song |
| GET / POST | `/api/setlists` | List or create setlists |
| PUT / DELETE | `/api/setlists/:id` | Rename, reorder, or delete a setlist |
| GET / POST | `/api/practices` | List (sorted by date) or create practices |
| DELETE | `/api/practices/:id` | Cancel a practice |
| GET / POST | `/api/members` | List or add band members |
| PUT / DELETE | `/api/members/:id` | Update a member's availability or remove them |
| GET | `/api/availability/best` | Times when everyone (or all but one) is free, plus per-slot counts |

---

## Tests

26 automated tests:

- **16 backend API tests** (Jest + Supertest) in `backend/test/api.test.js`, covering songs, setlists, practices, members, and the best-time calculation
- **10 frontend component tests** (Vitest + React Testing Library) in `frontend/src/test/`, covering the tabs, song search and filters, the readiness progress bar, and the Availability tab

Run them:

```bash
# backend
cd backend
npm install
npm test

# frontend
cd frontend
npm install
npm test
```

---

## Run it locally

**With Docker (both services):**

```bash
git clone https://github.com/MarcusHawj/Bandroom.git
cd Bandroom
docker compose up --build
```

Then open the app at http://localhost:3000. The API runs at http://localhost:5000.

**Without Docker** (Node.js 20+):

```bash
# terminal 1 - backend
cd backend
npm install
npm start

# terminal 2 - frontend
cd frontend
npm install
npm run dev
```

Locally the backend uses an in-memory store, so data resets when the server restarts. In production it uses Firestore.

---

## Project structure

```
Bandroom/
├── backend/
│   ├── src/ (app.js, store.js, server.js)
│   ├── test/api.test.js
│   └── Dockerfile
├── frontend/
│   ├── src/ (App.jsx, api.js, components/, test/)
│   │         components: Songs, Setlists, Practices, Availability
│   └── Dockerfile        (multi-stage, served by nginx)
├── docker-compose.yml
├── cloudbuild-backend.yaml
├── cloudbuild-frontend.yaml
└── .github/workflows/ci-cd.yml
```

---

## CI/CD and deployment

The GitHub Actions workflow in `.github/workflows/ci-cd.yml` runs on every push and pull request to `main`:

1. **test-backend:** runs the Jest API tests
2. **test-frontend:** runs the Vitest component tests
3. **build-images:** builds both Docker images (only if both test jobs pass)
4. **deploy:** on pushes to `main` only, signs in to Google Cloud with a service account stored as a GitHub secret, deploys the backend with Cloud Build (`cloudbuild-backend.yaml`), looks up the backend's URL, and deploys the frontend with that URL built in (`cloudbuild-frontend.yaml`)

If any test fails, the build and deploy steps are skipped, so broken code never reaches the live app.

---

## How I worked

- **Sprints:** planned and tracked in Jira.
  - **Sprint 1 (MVP):** songs, setlists, practices, and Docker ✅
  - **Sprint 2 (CI/CD):** automated tests, GitHub Actions pipeline, and automatic deployment to Cloud Run ✅
  - **Sprint 3 (Features):** availability finder, song search, readiness progress, and UI polish ✅
- **Workflow:** each feature was built on its own branch (for example `feature/backend-api`, `feature/ci-pipeline`, `feature/availability`) and merged with a pull request after the CI checks passed.
- **Docs:** planning, sprint reviews, and technical decisions are in Jira and Confluence.

### Retrospective

- **What went well:** Writing tests alongside each feature meant CI caught problems before deploy, and feature branches kept `main` deployable the whole time.
- **What was challenging:** Deployment setup (Google Cloud permissions, Firestore, and GitHub secrets) took longer than writing features. The frontend needs the backend's URL at build time, so the backend has to deploy first.
- **What I'd do next:** add user accounts so each band has its own private space, and calendar export for scheduled practices.

---

## Use of AI tools

I used Claude and GitHub Copilot to help write code, tests, and documentation. Claude generated most of the API, React components, tests, Docker and Cloud Build configs, and the GitHub Actions workflow, and helped me troubleshoot Google Cloud setup. I reviewed everything they produced, and changes had to pass the automated tests before merging.

---

## Roadmap

- [ ] Authentication so each band has its own private space
- [ ] Calendar export (Google Calendar / .ics) for scheduled practices
- [ ] Song audio demos stored in Cloud Storage
