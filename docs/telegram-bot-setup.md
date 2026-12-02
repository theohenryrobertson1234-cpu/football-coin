# Telegram bot setup and authentication recovery

Official game bot: `@FootballCoingamebot`
Mini App URL: `https://tap-goal-coin-club.lovable.app`

## Critical: keep the Supabase bot token in sync

Telegram signs Mini App `initData` using the bot token for the bot that launched the Mini App. The existing Supabase Edge Function `telegram-auth` must validate against the token for `@FootballCoingamebot`.

If this bot was created after the original Supabase integration, update the existing Supabase project's Edge Function secret:

- Secret name: `TELEGRAM_BOT_TOKEN`
- Secret value: the current BotFather token for `@FootballCoingamebot`

In Supabase Dashboard, open the existing project, go to Edge Functions / Secrets (or Project Settings / Edge Function Secrets, depending on dashboard layout), update the secret, and redeploy the existing `telegram-auth` function if the platform requires redeployment for secret changes.

Never put the bot token in GitHub source, browser code, `VITE_*` variables, screenshots, or chat messages. Do not create a new Supabase project. Do not change the function's signature validation or disable it.

## Verify the Mini App

1. Open `https://t.me/FootballCoingamebot` in Telegram.
2. Tap the bot's menu button, `Play Football Coin`.
3. Confirm the welcome screen signs in and loads the existing player wallet.
4. If the app reports `invalid_init_data`, check that `TELEGRAM_BOT_TOKEN` is exactly the current token for this bot and that the request is reaching the existing `telegram-auth` function.

The frontend sends the raw signed `initData` string. It must never authenticate using `initDataUnsafe` or fabricated launch data.

## Configure the chat's /start response

BotFather's menu button and the bot's `/start` message are separate features. To make `/start` send a welcome message with a launch button, the bot needs a running webhook or polling handler. That handler should reply with an inline keyboard button using Telegram's Web App button type and the Mini App URL above. Do not configure a second bot token or replace the existing payment webhook; coordinate this with the backend/bot owner so the game bot handler and payment handling do not overwrite one another.

## Profile photo

Use BotFather's `/setuserpic`, select `@FootballCoingamebot`, and upload the approved Football Coin logo.
