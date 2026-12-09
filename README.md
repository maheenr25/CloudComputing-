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

## Database foundation

The Supabase schema is in `supabase/schema.sql`. It creates a `profiles` row automatically when a new auth user signs up. Apply it only to a new coursework Supabase project, or migrate existing projects by adding the `profiles.email` column and trigger separately.

