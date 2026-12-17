# 🎸 BandRoom

**Practices, songs, and setlists in one place.**

BandRoom is a web app that helps a band stay organized. Band members keep their song library, setlists, and practice schedule in one shared place instead of scattered across group chats, voice memos, and notes apps.

**Live demo:** https://bandroom-frontend-53569477928.us-central1.run.app/

![CI](https://github.com/MarcusHawj/Bandroom/actions/workflows/ci-cd.yml/badge.svg)

---

## Why I built it

I play drums, guitar, piano, and bass, and I've been in a band. Practice times get planned in group chats where messages get buried, song ideas sit in voice memos on different phones, and setlists end up on paper. BandRoom gives the band one shared place for all of it.

This is a solo project, built for my Modern Technologies course to practice a full software workflow: planning in sprints, feature branches and pull requests, automated tests, containers, and CI/CD.

---

## Features

| Area | What it does | Status |
|---|---|---|
| 🎵 **Songs** | Song library with key, tempo (BPM), notes, and a status of New, Learning, or Performance-ready. Filter by status. Add, edit, and delete songs. | ✅ Done |
| 📝 **Setlists** | Build setlists from the song library and reorder them. | ✅ Done |
| 📅 **Practices** | Schedule practices with date, time, location, and what to work on. | ✅ Done |
| 🗓️ **Availability** | Weekly grid where each member marks when they're free, with suggested practice times. | 🔜 Planned (Sprint 2) |
| 🐳 **Docker** | Frontend and backend each have a Dockerfile; `docker-compose.yml` runs both locally. | ✅ Done |
| ⚙️ **CI** | GitHub Actions runs the tests and builds both Docker images on every push and pull request. | ✅ Done |
| ☁️ **Cloud Run** | Frontend deployed on Google Cloud Run. | ✅ Deployed (frontend) |

> Update this table as features ship so it always matches the live app.

---

## Tech stack

```
Browser ──► Frontend (React + Vite) ──► Backend API (Node.js + Express) ──► Database
                                                                     (Firestore in production,
                                                                      in-memory store locally)
```

- **Frontend:** React 18, Vite, served by nginx in its Docker image
- **Backend:** Node.js, Express REST API with input validation (for example, a song needs a title and a positive BPM)
- **Database:** Google Firestore in production; an in-memory store for local development
- **Testing:** Jest + Supertest (backend), Vitest + React Testing Library (frontend)
- **DevOps:** Docker, Docker Compose, GitHub Actions, Google Cloud Build, Google Cloud Run
- **Planning:** Jira and Confluence (sprints and documentation)

---

## Tests

16 automated tests:

- **11 backend API tests** (Jest + Supertest) in `backend/test/api.test.js`
- **5 frontend component tests** (Vitest + React Testing Library) in `frontend/src/test/`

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

> Check these commands against the `scripts` section of each `package.json` and fix them if they differ.

---

## Run it locally

**With Docker (both services):**

```bash
git clone https://github.com/MarcusHawj/Bandroom.git
cd Bandroom
docker compose up --build
```

Then open the frontend at the port shown in `docker-compose.yml`.

**Without Docker:**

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

Locally the backend uses an in-memory store, so data resets when the server restarts. Set the Firestore credentials (see below) to use the real database.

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
│   └── Dockerfile        (multi-stage, served by nginx)
├── docker-compose.yml
├── cloudbuild-backend.yaml
├── cloudbuild-frontend.yaml
└── .github/workflows/ci-cd.yml
```

---

## CI/CD and deployment

On every push and pull request, the GitHub Actions workflow in `.github/workflows/ci-cd.yml` runs the backend and frontend tests and builds both Docker images.

Deployment to Google Cloud Run runs from `main` once these repository secrets are set: `GCP_SA_KEY` and `GCP_PROJECT_ID`. The Cloud Build configs (`cloudbuild-backend.yaml`, `cloudbuild-frontend.yaml`) build and deploy each service.

> Keep this section accurate: say exactly which service is deployed and how (automatic from the workflow, or manual with Cloud Build).

---

## How I worked

- **Sprints:** Sprint 1 (MVP) is done. CI/CD and further features follow in later sprints.
- **Workflow:** each feature was built on its own branch and merged with a pull request.
- **Docs:** planning and technical decisions are in Jira and Confluence.

---

## Use of AI tools

I used Claude and GitHub Copilot to help write code, tests, and documentation. I reviewed everything they produced, and changes had to pass the automated tests before merging.

---

## Roadmap

- [ ] Member availability grid and best-time suggestions
- [ ] Deploy the backend and connect it to Firestore in production
- [ ] Authentication so each band has its own private space
- [ ] More tests as features are added
