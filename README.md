# FlexiTask

Service booking app with Supabase authentication and an Express API.

## Current contents

- npm project configuration at the repository root
- Express REST API foundation in `backend/`
- Expo frontend in `src/`
- Supabase authentication/session persistence and role-aware navigation
- Express API with Bearer-token verification in `backend/`
- database schema and signup profile trigger in `supabase/`

Authentication supports consumer/provider signup, login, logout, persisted sessions, admin/provider/consumer roles, protected frontend screens, and backend token verification.

## Basic setup

```bash
npm install
```

Create local environment files from `.env.example` and `backend/.env.example` when implementation begins. Do not commit those local files.

The frontend requires `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY`, and `EXPO_PUBLIC_API_URL`. The backend requires `SUPABASE_URL` and `SUPABASE_ANON_KEY`; set `SUPABASE_SERVICE_ROLE_KEY` on the server to resolve canonical roles from `profiles`.

## Run the backend

```bash
cd backend
npm ci
npm test
npm start
```

The API defaults to port 3001. Set `PORT` in the environment or in `backend/.env` to override it. Send a GET request to `http://localhost:3001/api/health` or `http://localhost:3001/health` to check whether the server is running. Both URLs return HTTP 200 with the status and instance identifier.

### Services and bookings

Copy `backend/.env.example` to `backend/.env` and set `SUPABASE_URL` and `SUPABASE_ANON_KEY` to the project URL and its public anon or publishable key. Use the project that contains the tables from `supabase/schema.sql`. Requests to the routes below require an `Authorization: Bearer <access_token>` header from a signed-in user. The user needs a matching `public.profiles` row to create services or bookings.

| Request | Behavior |
| --- | --- |
| `GET /api/services` or `GET /api/services/:id` | Read services visible to the caller under Supabase row-level security. |
| `POST /api/services` | Create a service with `title` and numeric `price`. Optionally send `description` and `active`. |
| `PATCH /api/services/:id` | Change any of those fields on a service you own. |
| `DELETE /api/services/:id` | Deactivate a service you own while preserving bookings linked to it. |
| `GET /api/bookings` or `GET /api/bookings/:id` | Read bookings visible to you as a booking participant. |
| `POST /api/bookings` | Request an active service using `service_id` and an optional `scheduled_for` timestamp such as `2027-01-15T13:00:00Z`. The database defaults the status to `pending`. |

Maheen’s current booking policies allow reads and inserts. Booking status changes and cancellations require an update policy and are outside these routes.

## Database foundation

The Supabase schema is in `supabase/schema.sql`. It creates a `profiles` row automatically when a new auth user signs up. Apply it only to a new coursework Supabase project, or migrate existing projects by adding the `profiles.email` column and trigger separately.

## Docker and deployment

The backend deployment files are under `backend/deploy/`:

- `backend/deploy/docker/Dockerfile` builds a production Node.js image.
- `backend/deploy/docker/docker-compose.yml` runs three API instances behind Nginx on `http://localhost:8080`.
- `backend/deploy/kubernetes/` contains a three-replica Deployment, ClusterIP Service, and CPU-based HPA.

The API image provides `npm start` and `GET /health`. Copy `backend/.env.example` to `backend/.env` and add local Supabase values before running Compose. `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and the optional `SUPABASE_SERVICE_ROLE_KEY` are read from environment variables only; never commit `backend/.env` or place credentials in source code. Never expose the service-role key to the frontend.

The Compose services share the `flexitask-network` network. Nginx routes to the three backend containers internally, while the host can access the API through `http://localhost:8080`. The Expo frontend can call `http://localhost:8080` from a browser, or `http://10.0.2.2:8080` from an Android emulator. Set the frontend API base URL to that address; do not use the internal `api-1` hostname from a host-run Expo app.

```bash
docker compose -f backend/deploy/docker/docker-compose.yml up --build
```

For Kubernetes, build or publish the image as `flexitask-api:latest`, create the optional `flexitask-api-secrets` Secret for Supabase credentials, then apply the manifests:

```bash
kubectl create namespace flexitask
kubectl apply -k backend/deploy/kubernetes
```

