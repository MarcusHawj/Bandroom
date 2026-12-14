# 🎸 BandRoom

BandRoom is a web app that helps bands organize their practices, songs, and setlists in one place, so nothing gets lost in group chats and voice memos.

![CI/CD Pipeline](https://github.com/MarcusHawj/bandroom/actions/workflows/ci-cd.yml/badge.svg)

## 🚦 Project Status: MVP (Sprint 1)

| Feature | Status |
|---|---|
| 🎵 Song library: add, edit, delete songs with key, BPM, and notes | ✅ Done |
| ✅ Song status (new / learning / performance-ready) with filtering | ✅ Done (pulled forward from Sprint 2) |
| 📝 Setlist builder: create setlists, add, remove, and reorder songs | ✅ Done |
| 📅 Practice scheduler: date, time, location, notes, sorted list | ✅ Done |
| 🐳 Docker + Docker Compose | ✅ Done |
| 🔁 GitHub Actions CI/CD (tests → Docker build → deploy) | ✅ Done |
| ☁️ Google Cloud Run deployment | 🚧 In progress |
| 🗓️ Member availability grid | ⏳ Sprint 2 |

**Live app:** https://bandroom-frontend-53569477928.us-central1.run.app/

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Backend | Node.js + Express |
| Database | Google Cloud Firestore (production), in-memory store (local dev and tests) |
| Testing | Jest + Supertest (API), Vitest + React Testing Library (UI) |
| Containers | Docker + Docker Compose |
| CI/CD | GitHub Actions |
| Hosting | Google Cloud Run (via Cloud Build) |

## 📁 Project Structure

```
bandroom/
├── backend/
│   ├── src/
│   │   ├── app.js        # Express routes for songs, setlists, practices
│   │   ├── store.js      # Storage layer (memory or Firestore)
│   │   └── server.js     # Entry point
│   ├── test/api.test.js  # API tests
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # Tabs: Songs, Setlists, Practices
│   │   ├── api.js        # API helper (uses VITE_API_URL)
│   │   ├── components/   # Songs, Setlists, Practices
│   │   └── test/         # Component tests
│   └── Dockerfile        # Multi-stage build served by nginx
├── docker-compose.yml
├── cloudbuild-backend.yaml
├── cloudbuild-frontend.yaml
└── .github/workflows/ci-cd.yml
```

## 🚀 Getting Started

### Option 1: Docker (recommended)
Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/MarcusHawj/bandroom.git
cd bandroom
docker compose up --build
```

- App: http://localhost:3000
- API: http://localhost:5000/api/health

Locally, the backend uses an in-memory store, so data resets when the container restarts.

### Option 2: Run without Docker
Requires Node.js 20+.

```bash
# Terminal 1: backend
cd backend
npm install
npm start

# Terminal 2: frontend
cd frontend
npm install
npm run dev
```

### Running tests
```bash
cd backend && npm test    # 11 API tests
cd frontend && npm test   # 5 component tests
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET / POST | `/api/songs` | List or create songs |
| PUT / DELETE | `/api/songs/:id` | Update or delete a song |
| GET / POST | `/api/setlists` | List or create setlists |
| PUT / DELETE | `/api/setlists/:id` | Rename, reorder, or delete a setlist |
| GET / POST | `/api/practices` | List (sorted by date) or create practices |
| DELETE | `/api/practices/:id` | Cancel a practice |

## ☁️ Deployment

Both services deploy to **Google Cloud Run** with Cloud Build:

1. `cloudbuild-backend.yaml` builds the API image and deploys `bandroom-backend` with `STORAGE=firestore`.
2. `cloudbuild-frontend.yaml` builds the React app with the backend URL (`_API_URL` substitution) and deploys `bandroom-frontend`.

The GitHub Actions workflow runs tests and builds both Docker images on every push and pull request. On pushes to `main`, it deploys automatically once the `GCP_SA_KEY` and `GCP_PROJECT_ID` repository secrets are set.

## 🌿 Git Workflow

Each feature was built on its own branch and merged into `main` through a pull request:

- `feature/backend-api`: Express API and API tests
- `feature/frontend-ui`: React UI and component tests
- `feature/docker-deploy`: Dockerfiles, Docker Compose, Cloud Build configs
- `feature/ci-pipeline`: GitHub Actions workflow
- `docs/readme-mvp`: this README

## 🤖 AI Tool Usage

AI tools were used throughout development, and all AI-generated code was reviewed and tested before merging.

| Tool | What it was used for |
|---|---|
| **Claude (Anthropic)** | Generated the Express API, the storage layer (memory and Firestore), React components, CSS, Jest and Vitest tests, Dockerfiles, Cloud Build configs, the GitHub Actions workflow, and this README. Also used to plan the project's epics and user stories and to troubleshoot earlier course assignments (GCP permissions, Cloud Build triggers, CI failures). |
| **GitHub Copilot** | Code suggestions and explanations while reviewing and editing code. |

**How AI was used effectively:**
- Work was broken into the same user stories planned in Jira, and each was built and tested separately.
- Every feature includes automated tests, so AI-generated code had to pass the test suite before merging.
- Lessons from earlier assignments shaped the design. For example, SQLite data was lost on Cloud Run in Assignment 6, so this project uses Firestore for persistent storage.

## 📋 Project Planning
- Jira board: https://csp-team-ci2bg7uo.atlassian.net/jira/software/projects/BAN/pages?atlOrigin=eyJpIjoiODJlNGZkOTFjNDY2NDZiNWFkZDAwYmE3NTE5M2Y3YjkiLCJwIjoiaiJ9
- Confluence docs: https://csp-team-ci2bg7uo.atlassian.net/wiki/spaces/BandRoom/overview
