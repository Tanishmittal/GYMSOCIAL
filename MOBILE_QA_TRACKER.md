# GymSocial mobile QA tracker

## Gym subscriptions are intentionally paused

V1 uses Follow, informational gym plans and enquiries. Preserve subscription code, migrations, tests and data. Do not remove them as dead code or re-enable them as unfinished work. See [the product decision](docs/gym-subscriptions.md).

Updated 20 December 2026 · Android · Regular user and gym owner

Latest results are T19–T24. Mobile changes are in development. The ID-only realtime migration is live on Supabase. TypeScript, targeted lint and 37 tests passed. Preview and signed-release retests remain open.

**Release decision — Hold for release verification.** The MyFitness catalog repair passed the authenticated Expo Go routine test. Signed build verification remains open.

## 22 December · Expo Go · GymSocial_Test · local Metro 8097

Disposable account prepared via API on the configured production backend. Signed in through the app, created QAPress in Training, restored the draft and added Barbell Bench Press. The first selection attempt left Done (0) and Save correctly rejected an empty routine. Retapping Add until Done (1) allowed saving. Investigate tap reliability separately. After force-stop and cold reopen, D1 showed the exercise and 3 × 10 reps. Created PressGoal at 10 kg targeting 80 kg. Logged Push Day via the routine's Log workout action for 35 minutes, three sets of 40 kg × 10. History showed all sets. Progress showed 40/80 kg and the activity entry. Authenticated reads confirmed ID 0032 on the routine, log and goal, and a change from 10 to 40 kg. Deleted the disposable account using the account deletion RPC. This run did not cover the separate timed workout player or signed build.

## 21 December release reconciliation

- **MyFitness · Catalog repair.** The old UUID conversion rejected 0001 with 22P02. Production migration 20261221000009 now accepts text IDs and connects routine and log rows to exercises. Both legacy routine rows retain names and UUIDs separately, and all 18 logs remain. Production zero-row REST joins for routines, logs and goals returned 200. All 412 IDs passed the read-only conversion and join. Local PGlite tested saving and retrieving all 412, linked and manual logs, retries and access isolation. The mobile goal and player changes are local. On a new build, create and reopen a plan, complete a workout and verify linked goal progress.
- **Production, read-only.** All seven 21 December migrations were recorded through 20261221000007. All 20 literal RPC names identified in src had an executable function for authenticated users. Zero-row REST queries for Home, profiles, events and challenges returned HTTP 200. These checks establish query compatibility only. Follower notification triggers, event capacity trigger and owner event policy were present.
- **Deletion.** Immediate deletion RPC and queue trigger present. Five latest scheduler runs succeeded, queue empty. Idle runs can succeed without invoking Storage. T10 checks stale sessions after external deletion. Neither proves Settings deletion removes a newly uploaded file.
- **Arena.** Expo Go on GymSocial_Test opened both creation forms from the owner menu. Local tests covered role visibility, gym choice and validation. Local database tests covered permissions. No live publication was attempted in this audit.
- **Build.** The latest local Android export succeeded and the preceding Jest run passed 97 tests. Recent EAS Android history showed completed production builds through 28 November for 1.0.0. The 20 December preview and development builds were also 1.0.0. No matching 1.0.1 release build was found in that history.

## Test runs

| Run | Environment and scope |
| --- | --- |
| A | [Original launch audit](MOBILE_LAUNCH_AUDIT.md), 19 Dec. Historical source review and limited service checks. Separate Expo Go navigation used synthetic data. Exclude fixture results from live passes. |
| B | 20 Dec. Two Android emulators, installed preview APK, live backend, disposable owner and member. Exact running OTA on each device was not recorded. Some screens differed from the current source. |
| C | 20 Dec. [Android preview update 196a13a5](https://expo.dev/accounts/psocials-team/projects/GymSocial/updates/196a13a5-4406-403f-bcbf-25a8704b5adb), runtime 1.0.0. Both phones downloaded the update and restarted. Targeted retests with a fresh pair of accounts. No production OTA. |

**Run D · 21 Dec · GymSocial_Test · Expo Go 58.0.6** — Local Android Metro bundle on port 8097, runtime 1.0.1, configured Supabase backend. A restored session reached the community rules gate. Role unconfirmed. No agreement submitted during startup verification. This checks launch only.

For B and C, accounts, profiles, gyms and plans were prepared through authenticated APIs. Sign-in used the app. Direct app links opened some screens, so these checks do not establish discoverability. Test gyms and accounts were deleted and subsequent sign-ins failed as expected. Uploaded object cleanup was not independently checked during these runs.

**Run D follow-up · 21 Dec** — After the signup change, Expo Go opened Home with the agreement still pending. Opened Community Guidelines from the banner, tapped Close and switched to Following gyms. The empty state displayed Find gyms and the banner remained available. No consent submitted. A canceled fetch and a return to Android launcher occurred during earlier attempts. Direct reopening succeeded. Fresh signup, Settings and publishing remain unverified on device.

## Executed checks

| ID | Run | Journey | Result and evidence |
| --- | --- | --- | --- |
| T01 | B, C | Sign in and view role-specific screens | Pass. Separate sessions on two phones. Owner saw Edit Gym Profile, member saw Follow and Subscribe in B. |
| T02 | B | Follow gym and request a plan | Pass via Plans. Owner received both in-app alerts. Member saw Pending in My Memberships. Header failed, see F01. |
| T03 | B | Approve in Community | Pass. Member received an alert and saw Active, validity dates and $100 due. See U01 for navigation friction. |
| T04 | B | Record partial cash payment | Pass. Missing method prompted validation. Owner recorded $25 on a $100 test plan. Both saw $75 due and one $25 entry. No money moved. |
| T05 | B | Member attempts to record payment | Pass via authenticated API. Write rejected and ledger unchanged for both accounts. |
| T06 | B | Leave through My Memberships | Pass. Member saw Cancelled and Re-apply. Owner query confirmed cancellation and retained payment. See U04. |
| T07 | B | Send text and photo between open chats | Pass. Quick message arrived without refresh. Library selection, cropping and sending worked. Recipient screenshot showed the image. Both messages were marked read in the backend. |
| T08 | B, C | Block and send from an already open chat | B blocked through UI. Server rejected the send. Unblocking and subsequent send passed via API. C set up the block via API and verified the corrected message in the APK. |
| T09 | C | Subscribe from header and withdraw request | Pass. Plans opened, no invented perks appeared, selection showed Pending and Cancel request prompted confirmation. Owner query returned cancelled. |
| T10 | B, C | Delete accounts externally, restart both apps | Failed in B. Passed in C with both previously stale sessions and again after deleting the fresh pair. Both showed Welcome. |
| T11 | C | Automated checks | 14 mobile regression tests passed, including valid missing profile, network failure and deleted account. TypeScript and targeted lint passed. |
| T12 | Development, 20 Dec | Fast Refresh on two Android emulators | Pass. GymSocial_Test and Medium_Phone_Second both displayed a temporary landing page edit and the restored text without restarting. Signed out throughout. |
| T13 | Development, 20 Dec | Withdraw, open old owner alert, reapply and approve | Pass after retry. Empty queue showed no approval action. New alert opened Manage subscribers with requester, plan, Decline and Approve visible without scrolling. Approval persisted as active. Current alerts identify the gym only, so multiple pending requests must be reviewed by name. |
| T14 | Development, 20 Dec | Owner shortcut and member role isolation | Pass. Owner opened subscriber management from gym profile. Same management link opened the public gym view as a member. Member saw Subscribed after reopening. |
| T15 | Development, 20 Dec | Header unsubscribe and owner filter | Pass. Cancellation persisted. History retained the row without Unpaid. Zero unpaid matched the empty filter. Removed test gym and both test accounts. Sign-in rejected for both. |
| T16 | Local, 20 Dec | Membership, plan validation, plan features and mobile regression suites | 33 tests passed across four suites. |
| T17 | Development, 20 Dec | Owner payment shortcut and partial payment | From an API-prepared active $100 plan, tapped Record payment directly from the subscriber row. $125 showed a validation warning. No method produced no ledger entry. $25 cash left $75. |
| T18 | Development, 20 Dec | Full balance and member history | Use full balance filled $75. Recorded cash. Both screens showed paid. Owner shortcut disappeared. Member history showed exactly $25 and $75. Opening history refreshed the underlying card to $0 due and $100 paid. Automatic refresh added later in T22. Test gym and accounts deleted. Lint, TypeScript and 33 targeted tests passed. |
| T19 | Development, 20 Dec | Simplified roster | Tapped More filters → Cancelled and saw one historical row. Unpaid summary filtered to zero. Active, Expiring and Unpaid double as filter buttons. |
| T20 | Development, 20 Dec | Decline, reapply, approve, pause, resume | Both phones updated without manual refresh. The first request was API-created. Second approval on an INR plan moved the open member card from Pending to Active. |
| T21 | Development, 20 Dec | Manual expiry, renewal and removal | Repeated expiry and renewal. Expiry no longer shows days left. Owner and member saw the new term and prior balances. Removal changed the member card to Cancelled and delivered a subscription-ended notification. Natural expiry tested using a simulated clock only. |
| T22 | Development and live Supabase, 20 Dec | Automatic payments | Verified initial and subsequent ID-only signals. Both open histories and balances refreshed on a test term payment. An unrelated authenticated account read zero matching signals. A 30-second foreground check covers missed events. |
| T23 | Development, 20 Dec | Offline recovery | Disabling network on the member emulator initially produced a timeout that needed an app restart. Added read cancellation. Repeated network loss showed Try Again and restoring connectivity refreshed the card automatically. Offline writes and retry after uncertain commit still need separate tests. |
| T24 | Development, 20 Dec | Indian rupees and USD | Created a ₹1,000 plan in the owner editor. Recorded a ₹250 manual UPI entry. Both phones showed ₹750 due. USD records retained their currency. No transaction was initiated. Deleted both test gyms and all three disposable identities. |
| T25 | Android Expo Go, 20 Dec | Photo optimization | A 579,806-byte graphic produced a 45,118-byte post, 10,894-byte grid preview and 2,118-byte avatar preview. Loaded the 480px preview, full 1376px post and signed self-chat photo from live storage. Requested object removal and deleted the disposable account. Verify recipient rendering, offline retry and camera quality on a new native build. |

### Realtime rollout

The initial PostgreSQL publication listed three columns, but the authenticated member test received more payment fields. Rolled that publication back. The replacement [migration](supabase/migrations/20261220000001_membership_payment_realtime.sql) publishes a separate table with only payment ID, gym ID and user ID. Verified the actual event keys and confirmed the ledger is outside the publication. Applied directly through the SQL CLI. The migration is safe to rerun during normal deployment.

## Defects and retests

| ID | Observed issue | Change and status |
| --- | --- | --- |
| F01 | Header Subscribe passed the tap event as a plan and displayed an error. | Fixed in preview. T09 passed. Still verify active unsubscribe from the header and a gym without plans. |
| F02 | Blocked send blamed the connection. | Fixed in preview. T08 displayed “Messaging is unavailable for this conversation.” |
| F03 | Deleted sessions opened profile setup. | Fixed in preview. Missing profiles trigger an identity check. Confirmed stale sessions sign out locally. T10 and T11 passed. |
| F04 | B showed benefits the owner never entered. | Existing source correction verified in C via T09. Blank benefits stayed empty. |

## UX changes and follow-up

Priorities reflect user impact. These are recommendations. Validate them before expanding scope.

| ID | Priority | Finding | Acceptance check |
| --- | --- | --- | --- |
| U01 | High | Request notification opened Overview. | Development pass T13 for live queue. Targeting an individual requires a request identifier in future alerts. Retest on preview. |
| U02 | High | Owner management was buried in Community. | Development pass T14. Owner shortcut reuses subscriber controls. Staff remain in Community. Review the crowded gym header and six tabs before a wider redesign. |
| U03 | Medium | Select & Subscribe implies immediate access. | Request subscription tested in T13. My Memberships now uses Unsubscribe and Cancel request. |
| U04 | Medium | Cancelled membership still displayed $75 due. Whether this is collectible was not established. | Confirm gym policy. Distinguish historical balance from an amount currently owed without deleting payment history. |
| U05 | Medium | Recording cash took several steps through subscriber management. | Direct payment shortcut, current balance, full amount option and member history verified in T17–T18. Retest multiple terms, offline retry and large text on preview. |
| U06 | Medium | Cancelled rows showed Unpaid despite a zero count. | Development pass T15. Current unpaid list and count both use active or paused subscriptions. No historical balances changed. |
| U07 | High | Owner loading stalled and member saw stale Pending during a run with an Android DNS failure. | Development recovery and live sync verified in T20–T23. Repeat on a signed build and a physical device. |
| E01 | Review | Membership actions span the gym header, Plans and My Memberships. Plan data has multiple representations. | Compare state handling and price, period and benefits across screens. Consolidate only where rules diverge or duplicate logic causes defects. |

## Remaining acceptance checks

- [ ] **Release build** — Install through Play internal testing on physical Android hardware. Check cold start, update, permissions, Back, TalkBack, large text and offline recovery.
- [ ] **Authentication** — Complete in-app signup, onboarding, password recovery, sign-out and account switching. Verify Settings deletion, denied access after deletion and storage cleanup separately.
- [ ] **Notifications** — Check background and terminated-app delivery, denied permissions, unread counts and tap destinations.
- [ ] **Gym owner** — Create and edit a gym and plans in-app, resume a draft, manage linked and unlinked staff and check the owner card.
- [ ] **Follower** — Find a gym through Discover, follow it, check Settings and the unified feed, open a plan enquiry and unfollow. Verify in-app updates stop.
- [ ] **Chat and social** — Unblock through Settings, send captions, reopen expired links, verify third-party denial, publish posts and stories, comment and report.
- [ ] **MyFitness** — Review setup and workout logging, retry interrupted saves and verify history, nutrition and goals after restart.
- [ ] **Arena** — Publish a challenge and owner event from Arena, join from another account and test the last available place with two users.

Trainer self-service, online checkout, booking, subscriptions and manual billing are outside the current V1 audit. Preserve historical subscription evidence and disabled implementation.

## Maintenance

### Two-emulator development workflow

1. Start `GymSocial_Test` and `Medium_Phone_Second`. The [EAS development build](https://expo.dev/accounts/psocials-team/projects/GymSocial/builds/aa36a0e8-b6c0-42a1-aa72-799a0b159641) uses the separate package `com.gymsocial.app.dev`. Preview remains installed on `Medium_Phone` and `Medium_Phone_Second`.
2. From the repository root, run `npm run dev:pair`. The command forwards port 8081 on both emulators to Metro on localhost. Leave that terminal running during development.
3. Use disposable accounts. The current development configuration connects to the same backend as preview. Use email sign-in for paired testing. The OAuth callback still targets the regular app scheme.
4. Save JS or TS edits for Fast Refresh. Rebuild the development client after native changes. Repeat important journeys on the preview APK and signed release before claiming release coverage.

For each run, add date, build or update ID, device, role and data source. Record expected and observed behavior, link sanitized evidence when available and reference the issue ID. Keep local fixes, published updates and verified retests separate. Reopen a finding if it recurs. Never record credentials or private user data here.
