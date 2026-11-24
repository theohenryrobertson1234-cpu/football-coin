# Football Coin rewards, tasks and referrals — backend contract

Status: agreed product rules for the Football Coin frontend/backend integration.
Target frontend branch: `football-coin-gold-world-design`.
The backend is the sole authority for FC balances, task completion, claims, referral attribution and referral milestones. Browser storage is never proof of eligibility and must never mint FC.

## Confirmed reward policy

| Reward source | FC reward | Eligibility |
| --- | ---: | --- |
| Join official Telegram channel | 50 FC | Backend verifies current membership through the official bot |
| Join official Telegram group | 100 FC | Backend verifies current membership through the official bot |
| Daily task | 50–250 FC | Amount is defined by the server task catalogue for that task/day |
| Referrals | 500 FC per 10 verified referrals | Each referred player must be a genuine, newly registered player; each 10-referral milestone pays once |

No paid-referral programme or cash/NGN referral reward is included in this policy. Do not display the old locked paid-referral programme as an active reward.

## Security and accounting invariants

1. FC is credited only by the backend in a database transaction that also inserts a unique reward-ledger entry.
2. Every claim endpoint requires authenticated player identity derived from verified Telegram Mini App `initData`; never trust a client-supplied player ID, FC amount, task reward, referral count or membership status.
3. Each reward has a stable unique business key. Enforce uniqueness in the database, not only in application code:
   - community: `(player_id, task_id)` for the one-time channel/group rewards;
   - daily: `(player_id, task_id, period_key)`;
   - referral milestone: `(referrer_player_id, milestone_number)`, where milestone_number is 1 for referrals 1–10, 2 for 11–20, etc.
4. Also enforce a unique idempotency key per player and request. Replaying the same request returns the original receipt and must not credit again.
5. In one transaction: lock/read eligibility, insert the unique claim/ledger row, increment wallet FC, and persist the receipt. If the unique insert conflicts, return the already-claimed state/receipt; never increment the wallet.
6. Do not accept a reward amount from the client. Resolve reward values from server-owned task configuration.
7. Keep an immutable audit trail with player ID, reward type, task/milestone key, FC amount, timestamp, source event and idempotency key.
8. Reject self-referrals, duplicate Telegram accounts, referrals from existing accounts, cycles, and attempts to change an already-bound referrer. Bind a referral at first valid account creation only.
9. Use verified Telegram identity, not browser localStorage, as the player identity. Local storage may cache display data only.
10. Do not make the frontend show a successful claim until the server returns a successful receipt and authoritative wallet snapshot.

## Telegram community task verification

Official destinations already configured in the frontend:
- Channel: `https://t.me/+LrIIwtqBLgo0ZmVk` — reward 50 FC.
- Group: `https://t.me/+6kpAhVH0LlpiNTE0` — reward 100 FC.

The official Telegram bot must be added with suitable admin permissions to both destinations. Verify the joining player's Telegram user ID server-side using Telegram Bot API `getChatMember`. Treat only valid member statuses (member, administrator, creator; and restricted only when `is_member=true`) as eligible. Handle left/kicked/restricted-not-member as ineligible. Do not trust a click on the join link as proof. A player may claim each community task once. The backend should re-check membership at claim time and write the claim + FC ledger entry atomically.

WhatsApp, YouTube and X actions are not included in the paid FC reward set until a reliable, policy-compliant verification integration exists. A visit/click is not verification. Do not add a reward claim button for unverified actions.

## Daily tasks

- The server publishes the active task catalogue and the server-defined period key (for example an ISO date in the server's configured game timezone).
- Each daily task reward must be between 50 and 250 FC inclusive. The exact amount is set by server configuration and returned to the client; never calculate or submit it from the browser.
- Progress must come from server-validated gameplay events, not client-supplied counters or localStorage.
- A task can be claimed once per player/task/period. A new period creates a new claim key.
- The API returns server time, period key, task target, current verified progress, reward FC, eligibility, claimed status and next reset timestamp.
- Weekly/career tasks may remain separate; this reward policy specifically sets the daily task range.

## Referral attribution and milestones

- Generate a stable referral code for each authenticated player on the backend and store it with a unique constraint. The frontend must not generate a referral code with random browser bytes.
- Generate a Telegram Mini App deep link using the configured bot and actual Mini App short name, e.g. `https://t.me/<bot_username>/<mini_app_short_name>?startapp=ref_<code>`. If using the bot's `start` parameter instead, the bot must parse it and hand off attribution to the Mini App securely. Do not ship a guessed short name or a plain website URL as the production invite link.
- On first-time registration, validate the referral code and bind the new player to exactly one referrer. Preserve attribution server-side. Existing accounts cannot be re-attributed.
- Count only distinct, verified, new player accounts. Define and enforce anti-abuse checks (same Telegram ID, duplicate account, self-referral, suspicious repeated device/IP patterns as risk signals rather than sole proof).
- When a referrer reaches 10, 20, 30, ... verified referrals, create milestone 1, 2, 3, ... respectively. Each milestone awards exactly 500 FC once. Do not award 500 FC per referral.
- Return verified referral count, next milestone progress, milestone history, and total referral FC earned to the authenticated referrer.
- Referral count and reward are backend-derived. Never accept a count or milestone amount from the client.

## Suggested API surface

All endpoints require authenticated Telegram Mini App session/verified `initData`, except bot webhook routes which must verify Telegram's webhook secret.

- `GET /v1/rewards/overview`
  - Returns server time, active daily tasks, community task states, reward amounts, claim states, referral code/deep link, verified referral count, next milestone progress and milestone history.
- `POST /v1/rewards/community/claim`
  - Request: `{ taskId: "community-telegram-channel" | "community-telegram-group", idempotencyKey: string }`
  - Server obtains Telegram user ID from session, verifies membership with Bot API, then atomically claims and credits 50 or 100 FC.
- `POST /v1/rewards/daily/claim`
  - Request: `{ taskId: string, periodKey: string, idempotencyKey: string }`
  - Server checks current period and verified progress; reward is read from server task catalogue; atomically claim and credit.
- `GET /v1/referrals/overview`
  - Returns permanent referral code/deep link, verified referral count, next milestone progress, paid milestone history and total FC earned.
- Referral attribution is processed during verified first-time player registration from the validated Telegram start parameter. Never provide a public endpoint that lets a client attach arbitrary existing accounts to a referrer.

Successful claim response should include `{ claimId, ledgerEntryId, rewardType, taskId, periodKey, awardedFc, claimedAt, wallet, serverTime }`. A duplicate request returns the original claim receipt or an explicit already-claimed response with the authoritative wallet; it must not create another ledger entry.

## Frontend requirements

- Display the confirmed amounts above, but label data as pending/unavailable until the backend endpoints are connected.
- Remove device-generated referral codes and local-only referral attribution. The invite link must come from the backend.
- Remove the old paid-referral programme (₦1,000 per 10 referrals / booster unlock) unless a separate future policy is explicitly approved.
- Community join buttons open the destination; a separate Verify/Claim action calls the backend. Show clear states: Join, Verify, Claim, Claimed, or Not a member.
- Daily task progress and claim status are rendered from backend data. Keep local state only for transient presentation; never locally credit FC.
- On network failure, show retry/error state and leave wallet unchanged.
- Do not silently fall back to local rewards if the backend is unavailable.

## Acceptance tests

1. Two simultaneous community claims for the same player/task produce one claim and one FC credit.
2. Replaying the same idempotency key returns the same receipt and no additional credit.
3. A second idempotency key for an already-claimed one-time task still cannot create a second reward.
4. A non-member cannot claim; a valid channel member receives exactly 50 FC; a valid group member receives exactly 100 FC.
5. A daily task outside its active period or below required progress cannot be claimed.
6. A completed daily task pays its configured 50–250 FC amount once per player/task/period.
7. A new daily period allows a new valid claim without duplicating the previous period.
8. Nine verified referrals pay 0 FC; the tenth pays 500 FC; the twentieth pays another 500 FC; replaying or racing milestone processing never pays twice.
9. Existing players cannot bind/change referrers after registration; self-referral is rejected.
10. Browser localStorage edits, modified API payloads and forged client reward amounts cannot change FC balance.
11. Every successful reward has exactly one immutable ledger entry and matching wallet increment.
12. Frontend displays server-returned wallet and claim status after success; no optimistic local FC minting.
