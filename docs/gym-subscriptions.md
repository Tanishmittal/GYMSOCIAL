# Gym subscriptions are intentionally paused

**Product decision for V1.** GymSocial uses Follow as the only relationship a visitor can start with a gym. The subscription implementation is deliberately retained. Do not delete it as dead code, expose it as a bug fix, or finish it as an incomplete feature. A future release needs an explicit product decision to bring it back.

## Active experience

- Gym profiles keep Follow, follower counts, public plans and passes, staff, reviews, facilities, contact details and posts. Plan prices and perks are informational. Enquire opens an unsent chat draft for the gym owner when possible.
- Follow uses `gym_followers`. Home combines personal and gym posts in one feed, prioritizing followed gyms within each page. Settings opens the followed gym list. A gym update is a post published with the gym identity. Create challenges and gym events only from Arena. The gym Posts tab lists upcoming events and lets owners edit them.
- The follower alerts migration adds in-app notifications for gym posts and future event announcements or schedule changes. No device push is implied.
- Following never creates a paid plan, grants private roster access, or indicates that the person is a customer. Do not migrate historical subscriptions into follows. Keep follower, staff and public pricing code active.

## Preserved implementation

The switch is `GYM_SUBSCRIPTIONS_ENABLED` in `src/domains/gym/subscriptions.ts`. It is deliberately false. Keep these pieces together.

- `app/my-memberships.tsx` redirects legacy links. `src/pages/my-memberships/` retains the personal membership screen. Old gym management links open the regular gym profile.
- `src/widgets/gym-profile/` retains request, roster, owner dashboard, term and manual payment flows. `src/hooks/use-membership-sync.ts` skips its network listeners and timer during the hold. Creator Hub skips membership totals.
- `src/services/gym.service.ts`, membership types, utilities, tests, SQL migrations and historical QA remain useful. The notification service excludes old subscription notices from both the list and unread count.
- Preserve `gym_members`, membership details, terms, payment history, private notes, signals, account deletion and their access policies. The switch controls this app's UI and background work. It does not revoke backend permissions for other clients. Do not drop tables, rewrite migration history, clear balances or convert payment records as part of this hold.

## Before a future return

Obtain explicit scope approval. Review the current schema and deployed policies, historical balances, privacy disclosures and compatibility of old clients. Revisit Profile and Settings navigation, owner controls, plan enquiries and onboarding copy. A flag change alone is insufficient. Retest both roles, private roster access, changed plan prices, cancellation, currency changes, renewals, uncertain payment commits, expiry, deletion and notifications. The historical payment flow records payments received elsewhere and does not transfer money.

Keep the V1 tests that enforce this boundary until an approved change updates the product decision. Run `node scripts/check-launch-regressions.cjs` for the retained billing code and `node scripts/check-gym-following.cjs` for the active notification path.
