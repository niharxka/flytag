@AGENTS.md

## Current constraints
- Until Phase 6, the app runs in Expo Go (SDK 58) on a physical phone. No Xcode, no Android Studio.
  Do not add libraries that need a custom native build. If a task needs one, stop and tell me.
- Never run `npx expo run:ios`, `npx expo run:android`, `npm run ios`, `npm run android`,
  or `npm audit fix --force`. Native builds happen in the cloud with `eas build` starting in Phase 6.
- The web build (Vercel) and the phone apps ship from this one codebase and stay live side by
  side; people use whichever they prefer. `*.web.tsx` files cover browser-only differences.
- These constraints override anything in AGENTS.md.

# FlyTag

UCSD students share rides to and from SAN airport. React Native (Expo) app for iOS + Android, Supabase backend.
Spec lives in `docs/spec/` split by topic. Start at `docs/spec/README.md` and read only the files the task needs (never all of them). Database map: `docs/SCHEMA.md`. Brand tokens: `docs/design/tokens.json`. Component anatomy, the six reference screens and the plane: `docs/design/brand-system.md` (from the Brand System artifact). Icons: `assets/icons/*.svg`.



## Stack
- Expo (dev builds from Phase 6 on; Expo Go until then — see Current constraints), Expo Router, TypeScript strict, NativeWind, Reanimated
- TanStack Query (server state), Zustand (UI state only), react-hook-form + zod, date-fns-tz
- Supabase: Postgres + RLS, Auth (Google sign-in for UCSD accounts; email OTP in dev only; @ucsd.edu enforced by a hook), Realtime, Storage, Edge Functions (Deno), pg_cron
- Push: expo-notifications → Expo Push API from the `push` Edge Function

## Commands
- `npx expo start --dev-client` — run app against a dev build
- `npm run typecheck` · `npm run lint` · `npm test`
- `npm run db:start` (supabase start) · `npm run db:reset` (reapply migrations + seed) · `npm run db:test` (pgTAP)
- `npm run db:types` — regenerate `src/lib/database.types.ts` after ANY migration
- `npm run tokens` — regenerate `src/theme/tokens.ts` + `global.css` from tokens.json
- Today `package.json` has `start`, `lint`, `typecheck`, `test`, `tokens`, `icons` (assets/icons → `src/ui/icons.generated.ts`), `format`. `db:start`/`db:stop`/`db:reset`/`db:test`/`db:types` run the local Supabase stack (Docker). OTP emails land in Mailpit at http://127.0.0.1:54324. The phone reaches the stack via the Mac's Wi-Fi IP in `.env`. Until Phase 6 use `npx expo start` (Expo Go), not `--dev-client`.

## Architecture rules
- `src/app/` is routes only: compose feature components, read params, nothing else. Keep files short.
- Each feature is a flat folder `src/features/<feature>/` with fixed files: `<feature>.api.ts` (all Supabase calls + query keys), `<feature>.hooks.ts`, `<feature>.schemas.ts`, `<feature>.logic.ts` (+ `.test.ts`), components, `index.ts`. Don't add subfolders until a feature has ~12 files.
- Other code imports a feature only through its `index.ts`. Data flows screen → hook → api → Supabase.
- `src/ui/` is presentational: no Supabase, no TanStack Query, no feature imports.
- Supabase calls only in `*.api.ts`. One client: `src/lib/supabase.ts`. snake_case rows become camelCase in the api file.
- Multi-row writes go through RPCs (`create_ride`, `join_ride`, `leave_ride`, …), never chained client inserts.
- Map RPC error codes to user copy in `src/lib/errors.ts`.

## Database rules
- Schema changes only via new files in `supabase/migrations/` — never edit an applied migration.
- One concept per migration: table + indexes + RLS policies + `comment on` statements in one file, with a header comment (what, why, spec §).
- Policies get plain-English names; RPC bodies get numbered step comments.
- Every new table: pgTAP tests (one allowed, one denied case) in `supabase/tests/`, and update `docs/SCHEMA.md` in the same change.
- Private fields (phone) stay in `profile_private`; expose only through `get_rider_contact`.
- Never put the service-role key in app code or `EXPO_PUBLIC_*` vars.
- Store `timestamptz` (UTC); display in `America/Los_Angeles` via `src/lib/dates.ts`.

## Design system rules
- Tokens only: no hex literals or magic numbers that exist as tokens. Don't edit generated files.
- Palette is cool (mist, sky, atmos, charcoal). `flare` red is for the Plane component only. No pink or warm accents.
- Pill is the default shape. Primary button at most once per screen. Touch targets ≥ 48.
- Copy: sentence case, verb-first buttons ("Join ride"), dates `Tue 3/18 · 11:00 AM`, seats `3 of 4 seats open` (seats left, not taken; `Full` at 0). No emoji in UI.
- Every interactive element gets `accessibilityLabel`/`accessibilityRole`; respect reduced motion.
- New `ui/` components go in the `/dev/ui` gallery with all variants, in Mist and Charcoal.
- Less emphasis, not more: uppercase `label` eyebrows sparingly, no decorative numbering (Menu rows
  have none), no title that repeats what the tab bar or a control already says. Chats, Alerts and
  Profile have no title header. No "* Required" line on forms: the asterisks are enough.
- Empty states on tab screens are centred vertically in the space above the floating tab bar.
- Destructive or leaving actions (Sign out) use Button `variant="danger"`. Button takes `style`
  for layout, not `className` (className is silently ignored).
- On Profile and Edit profile, where you live is called "Location", not "Home".
- Motion: use `src/ui/motion.ts` (`EASE_OUT`, `fadeIn`, `fadeOut`, `reflow`). Content that appears
  or disappears mid-screen fades; the views below it get `layout={reflow}` so they slide, not jump.
  Exits faster than entrances. Nothing animates on high-frequency actions (switching direction
  swaps the list instantly). Reduce Motion keeps fades and drops movement. Style Reanimated
  `Animated.View` with `style`, not `className`. Using a new Reanimated API in code under test means
  adding it to `jest.reanimated-mock.js`.

## Workflow
- Use plan mode for migrations, RLS, auth, and anything touching more than one feature.
- Order: migration → pgTAP tests → `db:types` → api/hooks → UI.
- Before saying a task is done: `npm run typecheck && npm run lint && npm test` (+ `npm run db:test` if SQL changed).
- Small commits, conventional messages (`feat(rides): add join_ride rpc`).
- If the spec is ambiguous or marked [DECIDE], ask instead of guessing.
- Look at UI changes at phone size (390×844) before shipping them: screenshot the local web build
  in headless Chrome, signed in as a local test account. Code review alone misses clipped text
  and uneven buttons.
- When the owner wants to try a change before it goes live, build it on a branch and run it on
  localhost (`npx expo start --web`); merge to master only after they say so.
- Local stack: Docker Desktop must be running (`open -a Docker`, then `npm run db:start`). Sign in
  locally with "Use an email code (dev)"; codes land in Mailpit (http://127.0.0.1:54324).
- Push migrations to the live database (`supabase db push --linked`, dry run first) before the
  app code that needs them. Rename reference rows in place (same id) so users keep their picks.
- CI's `supabase/setup-cli` step sometimes fails with "rate limit exceeded": that's GitHub, not
  the code. Re-run the failed job.

## Multiple schools (coming after UCSD)
- One app for every school: one codebase, one database, one store listing. Each student only ever
  sees their own school's data (rides, chats, profiles), enforced in RLS. No cross-school rides.
- Don't add new UCSD-specific hard-coding (`@ucsd.edu`, college lists, SAN, `America/Los_Angeles`,
  "UCSD" in copy). Put school-specific values in data or one config spot. Plan: spec §1.3.

## Learning mode (the owner must understand every line)
- Explain the approach in plain language before writing any migration, RPC, new library, or new pattern; wait for approval.
- Comments explain why, not what. No clever abstractions: no generic repository layers, hook factories or HOCs. Duplicate twice before abstracting.
- When the Learning output style is on, leave `TODO(human)` for the load-bearing piece (the lock in an RPC, the first api→hook chain, a timeline rule) rather than writing it.
- After finishing a task, give a short "how this works" summary: files touched, data flow, and one thing worth remembering.
