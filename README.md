# GymSocial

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

## Account media cleanup rollout

1. Run `node scripts/check-account-media.cjs` with the PGlite setup from `scripts/check-user-safety.cjs`. This test uses local mock storage.
2. Apply `20261219000001_account_media_cleanup.sql` in staging first. The existing account purge remains responsible for the grace period. The new trigger queues owned files when the auth row is actually removed, including sender-owned legacy chat migrations. Earlier account deletions are outside its scope.
3. Configure the GitHub Actions repository variable `SUPABASE_URL` and the encrypted secret `SUPABASE_SERVICE_ROLE_KEY` for the same project. Use the legacy service-role JWT only in the trusted runner. Never put it in Expo client variables. Protect the default branch and workflow edits.
4. The default-branch workflow runs hourly or manually. Each run handles up to 100 queued files. Monitor failed runs and the age and size of `private.account_media_cleanup`. The next run clears confirmed removals and retries outstanding ones.
5. Verify with disposable accounts before production rollout. Reactivate one during the grace period and expire another. Confirm the expired account's public URLs stop serving files, private files disappear, other owners keep theirs and a second run clears completed queue entries. Repeat the deployment and configuration for production only after these checks pass.
