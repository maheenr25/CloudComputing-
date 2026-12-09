# FlexiTask

Basic coursework starter repository.

## Current contents

- npm project configuration at the repository root
- separate backend npm manifest in `backend/`
- Expo configuration files for future frontend setup
- environment templates
- empty `src/`, `backend/`, and `supabase/` working areas

The previous application implementation has intentionally been removed so team members can build the project from a clean starting point.

## Basic setup

```bash
npm install
```

Create local environment files from `.env.example` and `backend/.env.example` when implementation begins. Do not commit those local files.

## Database foundation

The initial Supabase schema is in `supabase/schema.sql`. Apply it only to a new coursework Supabase project. Future migrations should be added separately under `supabase/migrations/`.

