# FlexiTask

Expo/React Native service marketplace connected to an Express REST API and Supabase Auth/PostgreSQL.

## Current contents

- npm project configuration at the repository root
- Express REST API foundation in `backend/`
- Expo/React Native frontend screens, navigation and shared theme
- environment templates
- frontend working area in `src/` and initial database schema in `supabase/`

The frontend uses the Supabase public key for authentication and sends the resulting bearer token to the backend API. Keep server credentials in `backend/.env` only.

### Password hashing and password boundary

Password hashing is handled by Supabase Auth. The frontend sends the password only
to `supabase.auth.signUp()` or `supabase.auth.signInWithPassword()`; the Express
API never accepts, stores, logs, or hashes a password itself. The `public.profiles`
table contains account/profile data only and references `auth.users(id)`. This
prevents duplicate or weaker application-level hashing and keeps password hashes
inside Supabase Auth's protected `auth.users` system.

## Basic setup

```bash
npm install
```

Create local environment files from `.env.example` and `backend/.env.example` when implementation begins. Do not commit those local files.

### Frontend configuration

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY`, and `EXPO_PUBLIC_API_URL`. Use `http://localhost:3001` for web, or the computer's LAN IPv4 address on a physical phone.

## Run the backend

Use Node.js 22 or later, as required by the locked Supabase SDK.

```bash
cd backend
npm ci
npm test
npm start
```

The API defaults to port 3001. Set `PORT` in the environment or in `backend/.env` to override it. Send a GET request to `http://localhost:3001/api/health` or `http://localhost:3001/health` to check whether the server is running. Both URLs return HTTP 200 with the status and instance identifier.

The backend validates `PORT`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY` before starting. Production deployments must also set `CORS_ORIGIN`. After deployment, verify the public API with:

```bash
cd backend
DEPLOYMENT_URL=https://api.example.com npm run verify:deployment
```

Set `DEPLOYMENT_ACCESS_TOKEN` as well to verify an authenticated `/api/auth/me` request. Without it, the verifier confirms that the endpoint correctly rejects unauthenticated requests.

### Verify the routes against a test Supabase project

Configure a disposable Supabase project with `supabase/schema.sql`. In the ignored `backend/.env` file, set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY`, then run:

```bash
cd backend
npm run verify:supabase -- --disposable-project
```

The verifier starts Express locally, creates temporary consumer, provider and administrator accounts, and exercises the routes using their real Supabase access tokens. It calls Postcodes.io for location checks. The server-only key is used to set up and delete the fixture accounts. Deleting them removes their test data through the schema’s cascading foreign keys.

### Services and bookings

Authenticated API requests use `Authorization: Bearer <access_token>` and require a matching `public.profiles` row.

| Request | Behavior |
| --- | --- |
| `GET /api/services` or `GET /api/services/:id` | Read services visible to the caller under Supabase row-level security. |
| `POST /api/services` | Providers create a service with `name`, `category`, `description`, numeric `price`, and `duration_minutes`. `availability_text` and `is_active` are optional. |
| `PATCH /api/services/:id` or `PUT /api/services/:id` | Change editable fields as the provider who owns the service or as an administrator. |
| `DELETE /api/services/:id` | Deactivate a service you own while preserving bookings linked to it. |
| `GET /api/bookings` or `GET /api/bookings/:id` | Read bookings visible to you as a booking participant. |
| `POST /api/bookings` | Consumers request an active service with `service_id`, `booking_date` (`YYYY-MM-DD`), `booking_time`, and `booking_end_time` (24-hour time). The booking starts pending. |
| `PATCH /api/bookings/:id` | Change the booking’s `status` according to the caller’s role and the database’s transition rules. |
| `DELETE /api/bookings/:id` | Cancel an eligible pending or accepted booking. |

### Accounts, messaging, simulated payments and nearby search

| Request | Behavior |
| --- | --- |
| `GET /api/auth/me` | Return the identity and role associated with the verified Supabase session. |
| `GET /api/users/:id` or `PATCH /api/users/:id` | Read or update a profile as its owner or as an administrator. Account creation and deletion go through Supabase Auth. |
| `GET /api/admin/summary` and `GET /api/admin/users` | List counts or profiles for administrators. The message count reflects the rows visible to the signed-in administrator under message privacy policies. |
| `GET /api/messages` and `POST /api/messages` | List or send messages for bookings you participate in. The API gets the sender ID from the session. |
| `GET /api/payments` and `POST /api/payments/simulate` | View permitted payment records or simulate payment for an accepted booking as its consumer. |
| `GET /api/location/postcode/:postcode` | Look up a UK postcode through Postcodes.io. This route is public. |
| `GET /api/location/nearby?postcode=SW1A%201AA&radius_km=10` | Search for active services by distance from a UK postcode as a signed-in consumer. |

## Database foundation

The initial Supabase schema is in `supabase/schema.sql`. Apply it only to a new coursework Supabase project.

**Existing coursework database:** apply these migrations in timestamp order, one at a time:

   1. `supabase/migrations/20261204165000_cleanup_legacy_policies.sql`
   2. `supabase/migrations/20261207184500_add_booking_end_time.sql`
   3. `supabase/migrations/20261208100000_harden_booking_and_payment_access.sql`

3. Start the frontend and backend after configuring both environment files.

Future migrations should be added separately under `supabase/migrations/`.

## Docker and deployment

The backend deployment files are under `backend/deploy/`:

- `backend/deploy/docker/Dockerfile` builds a production Node.js image.
- `backend/deploy/docker/docker-compose.yml` runs three API instances behind HTTPS Nginx on `https://localhost`.
- `backend/deploy/kubernetes/` contains a three-replica Deployment, ClusterIP Service, and CPU-based HPA.
- `backend/deploy/kubernetes-gke-https/` provides a GKE HTTPS Ingress overlay.
- `backend/deploy/kubernetes-gke-loadbalancer/` provides a GKE external LoadBalancer overlay.
- `backend/deploy/kubernetes-local-loadbalancer/` provides a local LoadBalancer Service overlay.

The API image provides `npm start` and `GET /health`. Copy `backend/.env.example` to `backend/.env` and add local Supabase values before running Compose. `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and the optional `SUPABASE_SERVICE_ROLE_KEY` are read from environment variables only; never commit `backend/.env` or place credentials in source code. Never expose the service-role key to the frontend.

The Compose services use generated self-signed certificates under `backend/deploy/docker/certs/` (ignored by Git). Nginx routes to the three backend containers over `https://localhost`; accept the local certificate warning during development. Set the Expo frontend API base URL to `https://localhost` from a browser or `https://10.0.2.2` from an Android emulator; do not use the internal `api-1` hostname from a host-run Expo app.

```bash
docker compose -f backend/deploy/docker/docker-compose.yml up --build
```

For Kubernetes, build or publish the image as `flexitask-api:latest`, create the optional `flexitask-api-secrets` Secret for Supabase credentials, then apply the manifests:

```bash
kubectl create namespace flexitask
kubectl apply -k backend/deploy/kubernetes
```

