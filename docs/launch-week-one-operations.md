# Football Coin — first-release operations

This guide covers the manual processes used for the first release. Keep all payment and Telegram bot secrets out of GitHub and chat messages.

## 1. Enable referral deep links in Telegram

The app now creates links in this format:

`https://t.me/FootballCoingamebot?startapp=ref_REFERRALCODE`

The game reads Telegram's signed `start_param` and passes the referral code to the existing `telegram-auth` function. Referral registration happens only for a new player account.

In **@BotFather** (the owner/admin of @FootballCoingamebot must do this):

1. Open BotFather and run `/mybots`.
2. Select `@FootballCoingamebot`.
3. Open **Bot Settings** and choose **Configure Mini App** / **Enable Mini App** (the wording may vary).
4. Set the Main Mini App URL to `https://tap-goal-coin-club.lovable.app`.
5. Keep the existing Play menu button pointing to the same app.
6. Save, then test a generated referral link with a Telegram account that has never opened the game.

Do not change the payment bot or its webhook. The game bot and payment bot are separate.

## 2. Enable Telegram membership tasks

The current channel and group invite links are private invite links. Telegram's `getChatMember` API needs the actual chat identifier; an invite URL/hash is not a valid `chat_id`.

The bot owner/admin must:

1. Add `@FootballCoingamebot` as an administrator of the official channel.
2. Add `@FootballCoingamebot` as an administrator of the official group.
3. Ensure the bot can inspect members.
4. Send the channel and group public usernames (for example, `@FootballCoinNews`) or numeric chat IDs to the developer.

After those IDs are supplied, add database tasks with `task_type` values `telegram_channel:<CHAT_ID>`. The existing `claim-task` function checks membership through Telegram's `getChatMember` API before paying the reward.

## 3. YouTube and TikTok follow tasks

The app now has one-time tasks for:
- YouTube: https://www.youtube.com/@FootballCoinOfficial
- TikTok: https://www.tiktok.com/@footballcoin5

Players submit their own public account handle. These submissions enter `public.task_claims` with `status='pending'`; no FC is credited until an administrator reviews and approves them. This is a manual review process, not automatic follow detection.

To review submissions in Supabase SQL Editor:

```sql
select
  tc.id as claim_id,
  tc.user_id,
  p.username as game_username,
  t.title as task,
  tc.submission_note as submitted_social_handle,
  tc.created_at
from public.task_claims tc
join public.tasks t on t.id = tc.task_id
left join public.profiles p on p.user_id = tc.user_id
where tc.status = 'pending'
order by tc.created_at asc;
```

Approve a valid submission:

```sql
select public.admin_review_task_claim(
  'CLAIM_UUID_HERE'::uuid,
  true,
  'Verified the public social account'
);
```

Reject an invalid submission:

```sql
select public.admin_review_task_claim(
  'CLAIM_UUID_HERE'::uuid,
  false,
  'Could not confirm the follow'
);
```

The review function is restricted to service-role/admin SQL execution. Players cannot approve their own claims.

## 4. Manual ₦1,000 referral payouts

A cashout request is accepted only when:
- the player has 10 unpaid qualified referrals;
- a booster priced at least ₦2,000 is active at the moment of the request;
- the bank name, 10-digit account number and account holder name are valid.

Each 10-referral group is redeemed once, either as 500 FC or as a ₦1,000 cashout. The server reserves the 10 referrals when the cashout request is created.

View pending payouts:

```sql
select
  id as request_id,
  inviter_id,
  milestone_number,
  amount_kobo / 100 as amount_ngn,
  bank_name,
  account_number,
  account_name,
  created_at
from public.referral_cashout_requests
where status = 'pending'
order by created_at asc;
```

After an authorised team member sends the bank transfer outside the app, record the transfer:

```sql
update public.referral_cashout_requests
set status = 'paid',
    payment_reference = 'YOUR_BANK_TRANSFER_REFERENCE',
    reviewed_at = now(),
    paid_at = now()
where id = 'CASHOUT_REQUEST_UUID_HERE'
  and status = 'pending';
```

Do not mark a request paid before the transfer has actually succeeded. The account details are visible only to the player who submitted them and authorised backend administrators/service-role access.

## 5. Current reward catalogue

- Daily gameplay tasks: 50 FC or 100 FC.
- Weekly gameplay tasks: 100 FC.
- Career objective tasks: 50 FC or 100 FC.
- YouTube and TikTok follow submissions: 50 FC each, after manual approval.
- Telegram channel/group reward tasks are waiting for the bot's admin permissions and the actual chat IDs.

The game server, not the browser, decides gameplay progress and credits FC. Daily/weekly task periods use UTC.
