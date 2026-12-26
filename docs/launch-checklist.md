# Football Coin — frontend launch checklist

Target branch: `football-coin-gold-world-design`

## Frontend integration included

- Telegram Mini App SDK is loaded before app authentication.
- Telegram `initData` is sent to the existing `telegram-auth` function; the returned Supabase session is stored and refreshed for authenticated requests.
- The wallet and progression display are populated from `get_my_wallet_snapshot`.
- Tap batches are submitted to `sync-taps` with idempotency keys. FC and XP are never minted in browser state.
- `record_play_heartbeat` is called separately every 30 seconds while the Mini App is visible; the UI displays the server's remaining daily play time.
- Booster purchases call the exact deployed function `purchae--item`, open the returned Telegram Stars invoice, and do not activate inventory from the client.
- Auto-mining collection calls `claim-auto-mining`.
- Telegram community task claims use `claim-task`; membership is decided by the backend.
- Referral code and referral records are read from RLS-protected player data; milestone claims call `claim_referral_milestones`.
- Squad catalogue and ownership are read from `squad_upgrade_catalog` and `user_squad_upgrades`; purchases use `purchae--item`.
- Player profile, booster inventory, purchases, activity, daily stats and play-time records are read through RLS-protected queries.

## Deployment configuration

The frontend has safe defaults for the existing Supabase project URL and the public publishable key supplied for Football Coin. A hosting environment may override them with:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Only the public publishable key belongs in frontend configuration. Never set a service-role key, database password, Telegram bot token or webhook secret as a `VITE_*` variable.

The hosting provider must build the Vite/TanStack Start project using the repository's existing Bun lockfile and deployment target. After deploying, set the resulting HTTPS URL as the Telegram Mini App URL in the official game bot configuration.

## Backend / Telegram checks before public launch

- Confirm the existing Supabase project is the target and that all named RPCs, tables and Edge Functions are deployed.
- Keep `telegram-auth` JWT verification disabled as configured by the backend owner; it validates Telegram signed `initData` itself.
- The Supabase Edge Function secret `TELEGRAM_BOT_TOKEN` must be the current token belonging to the official game bot `@FootballCoingamebot`. If the bot was newly created or its token regenerated, update this secret in the existing Supabase project's Edge Function secrets and redeploy/restart `telegram-auth`. Never put this token in frontend `VITE_*` variables or commit it to GitHub.
- Configure the bot's `/start` response separately using a bot webhook or polling handler. BotFather's menu button does not automatically create a custom start message. The handler should send a Web App launch button pointing to the published app URL.
- Keep JWT verification enabled for `purchae--item` and `submit-entry`.
- Confirm the Telegram payment webhook is active and fulfils purchases only after Telegram confirms the Stars payment.
- Add the official bot with suitable membership-check permissions to the official Telegram channel and group before enabling the 50 FC / 100 FC community claims.
- Confirm the exact official game bot username and Mini App short name. The referral screen intentionally does not invent a deep link until those values are known.

## Features intentionally withheld

- Daily / weekly task cards remain hidden because the supplied contract does not identify the readable task catalogue table or its response shape. The frontend does not display demo objectives or locally award FC.
- Match prediction and tournament submission contracts are present in the API gateway, but no match / tournament catalogue read source or screen schema was supplied. No fake fixtures or entries are generated.
- EP mission claims remain unavailable because no authoritative mission catalogue / claim contract was supplied.
- No cash withdrawal, token conversion, off-platform payout or unverified social-follow rewards are implemented.

## Release verification

Before announcing the public launch:

1. Run the repository validation workflow and require lint, build, typecheck and tests to pass.
2. Open the deployed HTTPS URL inside the Telegram Mini App, not only in a normal browser.
3. Verify first-time Telegram authentication and returning-player session refresh.
4. Confirm wallet values match the existing player record.
5. Test a tap batch and verify the returned ledger entry and wallet snapshot.
6. Confirm heartbeat stops when the Mini App is hidden.
7. Test a Telegram community claim as both a member and a non-member.
8. Test a Stars purchase in a controlled test flow and confirm the booster appears only after webhook fulfilment.
9. Test one squad upgrade, one referral milestone check and the five-hour play-time limit.
10. Test on the target Android device and verify the deployed background, navigation and touch responsiveness.

A green GitHub workflow validates source/build/tests; it does not replace the Telegram, Supabase, payment-webhook or physical-device acceptance checks above.
