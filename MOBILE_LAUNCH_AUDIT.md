# GymSocial V1 mobile launch audit

## Gym subscriptions are intentionally paused

V1 uses Follow, informational gym plans and enquiries. Preserve subscription code, migrations, tests and data. Do not remove them as dead code or re-enable them as unfinished work. See [the product decision](docs/gym-subscriptions.md).

> Historical snapshot. See the [live QA tracker](MOBILE_QA_TRACKER.md) for newer device results, fixes and open work. Immediate account deletion supersedes the scheduled expiry scenario below.

19 December 2026 · Regular users and gym owners

## Remediation update

The findings below describe the original checkout. Local changes address chat paging and receipts, error states, challenge navigation and reuse of successful gym uploads when publishing fails. The OTP button was already hidden with display none. Its unused code was removed. The account cleanup migration and scheduled worker require rollout. All 57 Jest tests passed, and the Android JavaScript export succeeded. Interactive verification remains pending.

## Release decision

Hold public release. The strongest concern is the unverified removal of uploaded files after account deletion. Run the acceptance tests below in an isolated environment before release.

## Evidence and limits

The current checkout passed 55 Jest tests. Production checks were read-only aggregate and schema queries. Android System UI remained unresponsive before the app rendered. No app screenshot, physical-device performance measurement, screen reader test or signed-build result was obtained. The findings below are source traces and database observations. No account was deleted, message sent, membership altered or payment recorded.

## Findings in priority order

1. **High | Settings → Delete Account → scheduled purge.** delete-account.html line 156 includes uploaded photos and media. The purge in supabase/migrations/20261219000000_delete_account_rpc.sql lines 155–184 deletes auth users. Production had 35 owner-tagged objects, none matching pending deletions, no storage owner foreign key to auth.users, no delete triggers on auth.users or profiles, no storage reference in the purge and no other active database job. An external worker remains possible. Verify or implement removal through Storage, including files uploaded by an administrator on behalf of users. Test reactivation, failed cleanup retries and old public URLs after expiration.
2. **High | Messages → open a long conversation.** src/services/message.service.ts lines 163–181 reads oldest first without paging, then marks all incoming messages read. Above the API row limit this can omit the newest messages while clearing their unread status. Load newest first with stable pagination, reverse for display and acknowledge only delivered IDs. Test with a deliberately small row limit and a message arriving between fetch and acknowledgement.
3. **Medium | Messages → open a thread on an unreliable network.** src/pages/messages/useChatDetailPage.ts lines 58–65 ignores the returned error and replaces history with an empty list. The catch handles thrown errors only. Keep existing history and show Retry. Verify a failed read cannot be mistaken for a new chat.
4. **Medium | Hub → My Gyms.** src/pages/my-gyms/MyGymsPage.tsx lines 24–47 and 217–229 discard getMyGyms errors and can show No Gyms Yet. src/services/gym.service.ts lines 181–191 returns an empty array with the error. Preserve the last result and show Retry. Test a successful Hub load followed by a failed list request.
5. **Medium | Discover → featured challenge.** src/pages/discover/DiscoverPage.tsx lines 149–155 passes challengeId without an override. _widgets/hero-spotlight.tsx line 33 uses /arena/[id] through an unchecked cast. The detail route is /challenge/[id]. Production had zero challenges at inspection. Correct the typed route before featuring one. Verify the card announces a button and challenge name in TalkBack.
6. **Medium | Discover → type a query → submit.** Inline search and the submitted search screen use different result loaders. src/pages/search/SearchResultsPage.tsx lines 51–71 substitutes empty results on service failures and only logs thrown exceptions. Show failures by category, retain successful sections and share query handling where categories overlap. Test with only the people request failing.
7. **Medium | Create a gym → publish with photos.** src/pages/create-gym/useCreateGymPage.ts lines 213–256 uploads local files before saving the listing. A later failure can leave unused uploads and repeat work on retry. Track new uploads per draft and reuse or clean them up. Test a failed listing insert after a successful upload. Never delete a previously published image during rollback.
8. **Low | OTP route.** src/pages/auth/VerifyOtpPage.tsx lines 83–85 has a Verify & Continue button with an empty handler. The code input auto-submits. No active navigation into this route was confirmed. Remove the redundant button or implement retry before enabling the route.

## Remaining device acceptance sequence

1. Sign up, complete onboarding, restart, reset password and sign out. Verify session isolation on a second account.
2. Publish a photo and story, comment, follow, report and block. Check visibility from both accounts and notification destinations.
3. Exchange private images and captions, reopen after the signed URL expires, and verify a third account cannot view the attachment.
4. Plan and log a workout, retry a timed-out save, inspect history, nutrition and progress after relaunch.
5. Search gyms, subscribe, check membership history and cancel. Exercise both failed and successful requests.
6. Create and edit a gym, resume a draft, add linked and unlinked staff, remove a subscriber and inspect the subscriber view.
7. Create a plan, record a manual payment twice under simulated timeout, renew and compare both parties' history. Expect one ledger entry per intended payment. Online checkout and booking are outside V1.
8. Open a seeded challenge and event, join, leave and test the last available spot with two users.
9. Verify account reactivation and expiry using separate disposable users. Test TalkBack, large text, Android Back, denied permissions and offline recovery on a signed build. Review the merged manifest for permissions actually needed.

Trainer self-service is outside V1. Gym staff roles remain in scope. A passing test suite does not certify the remaining journeys.
