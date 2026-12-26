# GymSocial

## Gym subscriptions are intentionally paused

V1 uses Follow, informational gym plans and enquiries. Preserve subscription code, migrations, tests and data. Do not remove them as dead code or re-enable them as unfinished work. See [the product decision](docs/gym-subscriptions.md).

GymSocial is an Expo and React Native mobile app for workouts, gym communities and messaging. Routes live in `app/` and application code lives in `src/`.

## Run locally

Install dependencies with `npm ci`. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in an untracked `.env` for your development database. The EAS profiles currently share a Supabase project, so check the target before testing writes.

Run `npm run android` to build and launch on an Android device or emulator. Use `npm start` to start Metro for an installed development build.

## Check changes

```sh
npx tsc --noEmit
npm run lint -- --max-warnings 0
npm test -- --runInBand
npx expo export --platform android
```

The export checks JavaScript and assets. Test a signed Android build separately before publishing.

## Database and release files

- Use `supabase/migrations/` for schema changes. The historical snapshots and manual patches in `docs/legacy-sql/` are for reference only.
- The checks in `scripts/` use disposable local databases. Each script lists its setup command.
- Keep Android branding in `app.json` and `src/assets/images/`. EAS excludes the generated native directories.
- Play Store materials live in `store-assets/` and `PLAY_STORE_METADATA.md`. The root HTML files serve the public site, privacy policy and account deletion instructions.

## Account media cleanup

- Apply the account media queue and instant deletion migrations in order. Deploy the Supabase Edge Function with `npx supabase functions deploy account-media-cleanup --no-verify-jwt`. It checks a single-use ticket through a service-only RPC before reading the queue. The service key stays in the Edge runtime.
- Apply `20261219000003_schedule_media_cleanup.sql` after checking that its function URL matches the deployment project. The pg_cron job runs every minute, invokes the worker only when work exists and issues tickets valid for two minutes. Each invocation processes up to 100 objects. The following pass clears completed queue entries.
- Monitor `cron.job_run_details`, function responses and the size of `private.account_media_cleanup`. A successful database dispatch alone does not establish successful file removal.
- Run `node scripts/check-account-media.cjs` and `node scripts/check-instant-deletion.cjs` with the disposable PGlite setup from `scripts/check-user-safety.cjs`. For a live test use a disposable account and a harmless image, verify the public URL before deletion and confirm both file and queue entry disappear afterward.
