# Football Coin 2.0 Rebuild

## Safety boundaries
- This branch is isolated as `football-coin-2.0`; the existing production branch and deployed app are not modified.
- Keep the existing Supabase project, auth users, profiles, wallets, ledger, inventory, referrals, and payment records.
- Do not change database schema, RLS policies, deployed Edge Functions, RPC contracts, or balances during the application rebuild.
- Never place service-role keys, Telegram bot tokens, payment secrets, or webhook secrets in browser code.
- All economy mutations remain server-authoritative and go through existing RPC/Edge Function contracts.
- No deployment or Lovable-agent actions are part of this rebuild.

## Repository findings
- The project is a React 19 + TypeScript + Vite/TanStack Start application.
- `AGENTS.md` identifies root-level `routes/`, `game/`, and `components/` as canonical. The duplicate `src/` tree must not be treated as the active app without verification.
- `GameProvider` currently combines authentication, wallet hydration, player-data reads, tap batching, missions, and UI state in `game/state.tsx`.
- `game/backend.ts` currently owns Telegram launch-data handling, Supabase session storage/refresh, authenticated requests, RPCs, and Edge Function wrappers.
- The home route depends on `GameProvider` and currently renders an authentication loading/retry state.
- Existing app surfaces include home, boosters, tasks, referrals, profile, onboarding, missions, and payment return. The current navigation exposes home, boosters, tasks, referrals, and profile.
- Existing booster checkout uses Telegram Stars and Paystack wrappers. These server contracts must be preserved.
- The stadium background is currently CSS-only; no external video URL should be introduced without a verified asset.

## Rebuild principles
1. Separate Telegram launch/authentication, Supabase session handling, player/wallet repositories, gameplay rules, and UI state.
2. Give every startup stage an explicit state and bounded timeout: SDK readiness, signed initData acquisition, auth exchange/session validation, wallet hydration, and optional player-data hydration.
3. Treat a valid authenticated session and a successfully loaded wallet as distinct facts. Optional profile/catalogue/activity failures must not masquerade as wallet/authentication failures.
4. Preserve idempotency for tap batches and all server-owned rewards/purchases.
5. Never fabricate a balance, profile, inventory item, booster benefit, task completion, or payment success in the client.
6. Keep the UI responsive on mobile Telegram WebViews and avoid blocking the entire app on optional data.
7. Add tests around launch-data parsing, session validation/refresh, startup state transitions, wallet mapping, and idempotent tap retry before wiring the new foundation into the app.

## Delivery sequence
- Phase 1: Map existing UI and backend contracts; identify the exact Supabase fields/RPC/Edge Function payloads used by the current app.
- Phase 2: Build isolated, testable v2 modules for Telegram launch, auth/session, wallet/player repositories, and startup orchestration. **Initial implementation is committed:** typed startup contracts, session-recovery policy, wallet payload validation, and parallel optional player-data hydration.
- Phase 3: The new startup coordinator is now wired into `GameProvider`. A saved session is retained for network, timeout, RLS, and server failures; only confirmed authentication rejection triggers Telegram re-authentication. Optional profile/catalogue/activity/mission failures no longer block wallet readiness.
- Phase 4: Continue rebuilding route/UI surfaces without changing the visual identity or server contracts.
- Phase 5: Verify typecheck, unit tests, production build, Telegram launch flow, wallet hydration, tap sync, and read-only player data.
- Phase 6: Review the diff and hand the branch to the user for Lovable preview/publishing. The old app remains available until the user explicitly chooses to switch.

## Explicitly out of scope without separate approval
- Supabase migrations, RLS changes, Edge Function rewrites, RPC changes, production data edits, deleting the old application, changing game economics, and deployment.


## Verified schema alignment (read-only audit)

The existing Supabase public schema was inspected without changing it. The v2 player repository now reads only verified existing tables for profile, activity, daily stats, purchases, booster inventory, active boosters, booster catalogue/benefits and referrals. The daily stats table is ordered by `daily_key` (not a nonexistent `created_at` column). Activity hydration maps the deployed `amount_fc`, `amount_xp` and `amount_ep` columns. The deployed `player_game_stats` fields include `daily_taps`, `weekly_taps`, `current_streak`, `best_streak` and `last_active_day_key`; profiles include `total_taps`.

This audit is read-only. No schema, policies, RPCs, Edge Functions, wallet records, player records or balances were changed.

## Current verification status

- Confirmed source-level table and column names against the connected project's information schema.
- Confirmed the v2 startup hydrator uses the deployed daily stats sort key.
- Confirmed startup state maps persisted tap/streak values and activity currency amounts.
- Automated typecheck, unit tests and production build remain **not run** in this environment. Run `npm run typecheck`, `npm test` and `npm run build` before preview/deployment.


## Screen/data integration update

The manual player-data refresh path in `game/state.tsx` now calls the same v2 read-only player repository as startup. This removes the previous parallel list of table names and query rules, preventing startup and later refreshes from hydrating different datasets. Activity history now exposes a refresh action using that shared repository. Activity detail mapping reads the deployed `source_key` field. The existing root route, AppShell, five-tab navigation and visual shell remain canonical; no wholesale UI redesign has been introduced.


## Gameplay-state hardening update

- Mission refresh now preserves the last verified mission list if the missions RPC temporarily fails.
- Manual player-data refresh updates missions through the shared player repository.
- Manual refresh preserves last verified profile, inventory, active boosters, activity, daily stats, purchases, catalogue, benefits and referrals when an optional read fails; a successful empty activity read correctly clears the displayed history.
- Activity row conversion has been extracted to `game/v2/activity-mapper.ts` and covered by focused Vitest cases for the deployed FC/XP/EP amount fields, source keys, generic currency rows, zero-value filtering and the 50-entry display limit.
- The state provider now consumes the isolated activity mapper. Tap batching and server-authoritative reward contracts remain unchanged.

Verification remains pending: this environment has not run npm install, typecheck, Vitest or the production build. No production deployment or Supabase mutation has been performed.


## Tap synchronization hardening update

- Added a dedicated in-memory tap queue that owns queued taps and the single in-flight batch.
- The queue caps each request at the existing 500-tap server limit, preserves taps arriving during an active request, and retains the same idempotency key until acknowledgement.
- Acknowledgement checks the exact in-flight key, preventing a stale response from clearing a newer batch.
- Tap receipts now pass the same wallet-shape validation used by wallet hydration before the client acknowledges the batch. A malformed receipt therefore leaves the batch available for a safe idempotent retry.
- Added Vitest coverage for retry identity, taps arriving during a request, the 500-tap cap and stale acknowledgements.

No gameplay values, reward calculations, server payloads, database objects, payment contracts or deployed services were changed. Verification remains pending because package installation and test/build execution are unavailable in this session.


## Energy lifecycle verification update

- Added regression coverage for elapsed-time catch-up after Telegram WebView timer throttling.
- Added checks for partial regeneration interval preservation, capacity capping, and the full-energy countdown.
- Tests use isolated energy configurations and do not alter the deployed energy rules. The active Rookie configuration remains 500 capacity, one energy per four seconds, and one energy per tap.
- Existing energy reconciliation continues to use wall-clock timestamps and lifecycle events (focus, pageshow and visibility changes), rather than trusting interval callback counts.

Automated tests have been added but still require execution in a Node environment with dependencies installed.


## Route reliability update — tasks and boosters

- Task catalogue, task claims and mission-claim history now load independently with settled results. A failure in the optional mission-claim history read no longer hides an otherwise available task catalogue or claim status.
- The task page keeps displaying successfully loaded tasks when another read fails and shows its existing retry warning instead of presenting a misleading empty catalogue.
- Booster checkout now displays a clear failure message when a secure checkout URL is missing/invalid or the checkout request fails; it does not report a failed checkout as a successful purchase.
- Existing task claim, reward, manual-review, Telegram verification and payment server contracts remain unchanged.

Verification remains pending: automated typecheck, tests and production build have not been run in this environment.


## Referral route reliability update

- Added an in-flight guard to referral cashout-status refreshes so timer, visibility-change and manual refresh triggers cannot start overlapping reads.
- Existing referral qualification, ₦1,000-per-10 reward presentation, cashout request payload and manual-review process are unchanged.
- No bank details are persisted by this UI change; payout handling remains on the existing server-authoritative path.

Verification remains pending: automated typecheck, tests and production build have not been run in this environment.


## Profile and reward-route hardening update

- Profile now distinguishes authentication/player-data loading from a loaded player profile. It no longer presents the initial zero balances, default level, or starter collection as if they were confirmed player data while startup is still in progress or authentication is unavailable.
- Corrected the placeholder Telegram-player name filter so whitespace and separator variants are recognised properly.
- Paystack return verification now uses a synchronous in-flight lock, preventing rapid repeated clicks or render timing from issuing duplicate verification requests.
- Achievement reward claims now use an in-flight guard and disable other claim buttons until the active claim finishes, preventing overlapping claim submissions from the screen.
- All server-side verification and claim operations remain authoritative. No payment, reward, progression, or database contract was changed.

Verification remains pending: automated typecheck, unit tests and production build have not been run in this environment.


## Home and retired squad-route hardening

- The home auto-mining collect action now has a synchronous in-flight guard, preventing rapid repeated taps from starting overlapping claims.
- Failed auto-mining collection now displays a clear retry message instead of silently swallowing the failure; no reward is presented as collected unless the server confirms it.
- The legacy `/squad` route now redirects to the home screen. Squad upgrades are not exposed as an active feature, matching the decision to keep squads out of the current game release. The route remains a harmless redirect so stale Telegram deep links do not land on an unsupported screen.
- No economy values, balances, payment flows, database objects, or server contracts were changed.

Verification remains pending: run `npm run typecheck`, `npm test` and `npm run build` in the project environment before preview/deployment.


## Task-claim concurrency hardening

- Task reward submissions now use a synchronous in-flight guard, so rapid taps cannot submit the same claim twice and a second task cannot start while another claim is being processed.
- Task claim controls remain disabled until Telegram authentication is available, avoiding predictable unauthenticated claim failures.
- Existing task IDs, claim payloads, reward amounts, manual-review handling and server-side verification are unchanged.

Verification remains pending: run `npm run typecheck`, `npm test` and `npm run build` in the project environment before preview/deployment.


## Continuous integration verification update

- Enabled the validation workflow for pushes and pull requests targeting `football-coin-2.0`.
- First GitHub Actions run confirmed dependency installation and TypeScript checking pass.
- The first test run exposed three stale assertions: the timeout test expected the aborted fetch error rather than the explicit bounded-timeout error, and two initialization tests still mocked the pre-v2 authentication path and expected pre-v2 diagnostic labels.
- Updated those tests to assert the current timeout contract and the v2 startup coordinator's wallet/optional-player-data diagnostics. Production build remains gated on the test suite passing.


## Full automated verification — 28 December 2026

The latest application-code commit, `75c28eb67bd00632dd6a7e62e5811f59c5a336ad`, passed the GitHub Actions validation workflow (run 52253740254):

- Dependency installation: passed.
- TypeScript check: passed.
- Vitest: **14 test files, 81 tests passed; 0 failed**.
- TanStack Start HTML entry check: passed.
- Nitro asset-metadata guard: passed.
- Production Vite build: passed.

The build emits non-fatal dependency warnings about ignored `use client` module directives in bundled third-party packages; the build completes successfully.

The startup retry now resets readiness while a new authentication/wallet attempt is in progress. The home balance displays a neutral placeholder rather than an unverified zero when Telegram authentication or wallet hydration has not succeeded.

## Remaining release verification

Automated checks do not replace live Telegram and payment-provider verification. Before public launch, use the Telegram Mini App preview with a real test account to confirm signed initData authentication, saved-session restoration, real wallet hydration, tap batching/retry and energy regeneration. Verify Telegram Stars and Paystack in their respective test flows, including server-confirmed booster fulfilment and the payment-return page. Also inspect tasks, missions, referrals and cashout status on a mobile Telegram WebView.

No production deployment, Supabase mutation, database/RLS change, Edge Function change, or production payment has been performed by this rebuild work.


## Runtime startup recovery and persistent diagnostics

- Fixed a confirmed recovery gap: Supabase may reject an expired or rotated refresh token with HTTP 400. The prior policy only recognised HTTP 401 for message-based token/session rejection, which could leave a stale saved session blocking Telegram re-authentication.
- The session policy now recognises explicit invalid, expired, missing, revoked, or already-used refresh-token/session errors on HTTP 400 or 401. Unrelated HTTP 400 errors, network failures, timeouts, RLS denials and server errors do not invalidate a saved session.
- Added regression tests for Supabase refresh-token 400 responses and for unrelated 400 errors.
- Moved the initialization diagnostics panel outside the route-keyed page container so it remains mounted and visible across Welcome, Home, Boosters, Tasks, Referrals and Profile navigation.
- No Supabase schema, RLS, Edge Functions, RPC contracts, balances, payment flows, game rules or production data were changed. No Lovable action or deployment was performed.
