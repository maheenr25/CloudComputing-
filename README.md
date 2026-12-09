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

The initial Supabase schema is in `supabase/schema.sql`. Apply it only to a new coursework Supabase project. Future migrations should be added separately under `supabase/migrations/`.

