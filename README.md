# FlexiTask

Basic coursework starter repository.

## Current contents

- npm project configuration at the repository root
- Express REST API foundation in `backend/`
- Expo configuration files for future frontend setup
- environment templates
- frontend working area in `src/` and initial database schema in `supabase/`

The previous application implementation has intentionally been removed so team members can build the project from a clean starting point.

## Basic setup

```bash
npm install
```

Create local environment files from `.env.example` and `backend/.env.example` when implementation begins. Do not commit those local files.

## Run the backend

```bash
cd backend
npm ci
npm test
npm start
```

The API defaults to port 3001. Set `PORT` in the environment or in `backend/.env` to override it. Send a GET request to `http://localhost:3001/api/health` or `http://localhost:3001/health` to check whether the server is running. Both URLs return HTTP 200 with the status and instance identifier.

## Database foundation

The initial Supabase schema is in `supabase/schema.sql`. Apply it only to a new coursework Supabase project. Future migrations should be added separately under `supabase/migrations/`.

## Docker and deployment

The backend deployment files are under `backend/deploy/`:

- `backend/deploy/docker/Dockerfile` builds a production Node.js image.
- `backend/deploy/docker/docker-compose.yml` runs three API instances behind Nginx on `http://localhost:8080`.
- `backend/deploy/kubernetes/` contains a three-replica Deployment, ClusterIP Service, and CPU-based HPA.

The API image expects the backend package to provide `npm start` and `GET /health`. Copy `backend/.env.example` to `backend/.env` and add local secrets before running Compose.

```bash
docker compose -f backend/deploy/docker/docker-compose.yml up --build
```

For Kubernetes, build or publish the image as `flexitask-api:latest`, create the optional `flexitask-api-secrets` Secret for Supabase credentials, then apply the manifests:

```bash
kubectl create namespace flexitask
kubectl apply -k backend/deploy/kubernetes
```

