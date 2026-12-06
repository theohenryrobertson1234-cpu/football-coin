import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, Gift, Share2, ShieldCheck, Users, RefreshCw, Wallet } from "lucide-react";
import { PageTitle } from "@/components/game/ui";
import {
  canAccessReferralCentre,
  claimReferralMilestones,
  pick,
  requestReferralCashout,
  selectRows,
  type Row,
} from "@/game/backend";
import { useGame } from "@/game/state";

export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Referral Centre — Football Coin" },
      { name: "description", content: "Invite new players and choose FC or cash referral rewards." },
    ],
  }),
  component: Referrals,
});

function Referrals() {
  const { profile, playerData, refreshWallet, refreshPlayerData } = useGame();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [cashEligible, setCashEligible] = useState(false);
  const [cashouts, setCashouts] = useState<Row[]>([]);
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [cashoutLoading, setCashoutLoading] = useState(false);

  const currentProfile = { ...(playerData.profile ?? {}), ...(profile ?? {}) };
  const referralCode = String(pick(currentProfile, "referral_code") ?? "");
  const playerId = String(pick(currentProfile, "user_id", "id", "player_id") ?? "");
  const qualified = useMemo(
    () => playerData.referrals.filter((row) => {
      const inviter = String(pick(row, "inviter_id") ?? "");
      return Boolean(pick(row, "qualified_at")) && (!playerId || inviter === playerId);
    }),
    [playerData.referrals, playerId],
  );
  const unpaidQualified = qualified.filter((row) => !pick(row, "reward_paid_at"));
  const nextProgress = Math.min(10, unpaidQualified.length);
  const inviteLink = referralCode
    ? `https://t.me/FootballCoingamebot?startapp=ref_${encodeURIComponent(referralCode)}`
    : "";

  const refreshCashouts = useCallback(async () => {
    try {
      const rows = await selectRows<Row>("referral_cashout_requests", { order: "created_at.desc", limit: "20" });
      setCashouts(rows);
    } catch {
      setCashouts([]);
    }
  }, []);

  useEffect(() => {
    let live = true;
    void Promise.all([
      canAccessReferralCentre().then((value) => { if (live) setCashEligible(value === true); }).catch(() => { if (live) setCashEligible(false); }),
      refreshCashouts(),
    ]);
    return () => { live = false; };
  }, [refreshCashouts]);

  const copyLink = async () => {
    if (!inviteLink) {
      setError("Your referral code is still loading. Please try again.");
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true); setNotice("Your personal Telegram invite link has been copied."); setError("");
    } catch {
      setError("Clipboard access is unavailable. You can copy the invite link manually.");
    }
  };

  const shareLink = async () => {
    if (!inviteLink) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Join Football Coin", text: "Join me on Football Coin:", url: inviteLink });
        setNotice("Your personal invite link has been shared."); setError("");
      } else await copyLink();
    } catch (reason) {
      if (!(reason instanceof Error) || reason.name !== "AbortError") setError("Unable to share the invite link right now.");
    }
  };

  const claimFc = async () => {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await claimReferralMilestones();
      await Promise.all([refreshWallet(), refreshPlayerData()]);
      setNotice(result.fcAwarded > 0
        ? `You received ${result.fcAwarded.toLocaleString("en-NG")} FC for ${result.milestonesPaid} referral milestone(s).`
        : "You need 10 more unpaid qualified referrals before this FC reward is ready.");
    } catch {
      setError("We could not claim your FC referral reward. Please try again.");
    } finally { setBusy(false); }
  };

  const requestCash = async () => {
    if (!cashEligible) { setError("An active booster worth at least ₦2,000 is required for the cash option."); return; }
    setCashoutLoading(true); setError(""); setNotice("");
    try {
      const result = await requestReferralCashout(bankName.trim(), accountNumber.trim(), accountName.trim());
      setNotice(`Your ₦1,000 cashout request #${result.milestoneNumber} has been submitted for manual review.`);
      setBankName(""); setAccountNumber(""); setAccountName("");
      await Promise.all([refreshCashouts(), refreshPlayerData()]);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "";
      setError(message.includes("active booster")
        ? "Your qualifying booster is not active right now."
        : message.includes("Ten unpaid")
          ? "You need 10 unpaid qualified referrals before requesting this payout."
          : "We could not submit your cashout request. Check the bank details and try again.");
    } finally { setCashoutLoading(false); }
  };

  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Referral centre" subtitle="Invite genuine new players and choose how to redeem each group of 10." />

      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="gold-icon flex size-14 items-center justify-center rounded-2xl"><Users className="size-7 text-primary" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">Your invite identity</p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">Bring your people in</h2>
          </div>
        </div>
        <p className="relative mt-3 text-xs leading-relaxed text-muted-foreground">Share your personal Telegram Mini App link. New players who launch through it will be attributed to your referral code.</p>
        <div className="surface relative mt-4 rounded-xl p-3">
          <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Your referral link</p>
          <p className="mt-2 break-all text-xs font-semibold text-gold">{inviteLink || "GENERATING YOUR LINK…"}</p>
          <button type="button" onClick={() => void copyLink()} disabled={!inviteLink} className="gold-icon mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-bold disabled:opacity-50">
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />} Copy invite link
          </button>
        </div>
        <button type="button" onClick={() => void shareLink()} disabled={!inviteLink} className="gold-button relative mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold uppercase tracking-wider disabled:opacity-50">
          <Share2 className="size-4" /> Share invite link
        </button>
        {notice && <p role="status" className="relative mt-3 text-center text-xs text-primary">{notice}</p>}
        {error && <p role="alert" className="relative mt-3 text-center text-xs text-destructive">{error}</p>}
      </section>

      <section className="gold-card space-y-4 rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <div className="gold-icon flex size-10 items-center justify-center rounded-xl"><Gift className="size-5 text-primary" /></div>
          <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Reward option 1</p><h3 className="text-sm font-bold">10 referrals = 500 FC</h3></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="surface rounded-xl p-3"><p className="font-display text-3xl font-black text-gold">{qualified.length.toLocaleString("en-NG")}</p><p className="text-[10px] text-muted-foreground">Qualified referrals</p></div>
          <div className="surface rounded-xl p-3"><p className="font-display text-3xl font-black text-gold">{unpaidQualified.length.toLocaleString("en-NG")}</p><p className="text-[10px] text-muted-foreground">Unredeemed referrals</p></div>
        </div>
        <div className="surface rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between text-xs"><span className="font-semibold">Next reward group</span><span className="tabular-nums text-muted-foreground">{nextProgress} / 10</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${nextProgress * 10}%` }} /></div>
        </div>
        <p className="text-[10px] leading-relaxed text-muted-foreground">Choose either 500 FC or the ₦1,000 cash option for each group of 10. The same group cannot be redeemed twice.</p>
        <button type="button" onClick={() => void claimFc()} disabled={busy || unpaidQualified.length < 10} className="gold-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold uppercase tracking-wider disabled:opacity-45">
          <RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} /> {busy ? "Checking…" : "Redeem 500 FC"}
        </button>
      </section>

      <section className="gold-card space-y-4 rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <div className="gold-icon flex size-10 items-center justify-center rounded-xl"><Wallet className="size-5 text-primary" /></div>
          <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Reward option 2</p><h3 className="text-sm font-bold">10 referrals = ₦1,000 cash</h3></div>
        </div>
        <div className="surface rounded-xl p-3">
          <p className="text-xs font-semibold">{cashEligible ? "Qualifying booster is active" : "An active booster of at least ₦2,000 is required"}</p>
          <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">The system checks the booster’s start and expiry time when you request the payout. A previous purchase that has expired does not qualify.</p>
        </div>
        {cashEligible ? (
          <div className="space-y-3">
            <div><label className="mb-1 block text-[10px] font-semibold text-muted-foreground">Bank name</label><input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="e.g. GTBank" className="surface min-h-11 w-full rounded-lg px-3 text-sm outline-none focus:ring-1 focus:ring-primary" /></div>
            <div><label className="mb-1 block text-[10px] font-semibold text-muted-foreground">10-digit account number</label><input inputMode="numeric" maxLength={10} value={accountNumber} onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0,10))} placeholder="0123456789" className="surface min-h-11 w-full rounded-lg px-3 text-sm outline-none focus:ring-1 focus:ring-primary" /></div>
            <div><label className="mb-1 block text-[10px] font-semibold text-muted-foreground">Account holder name</label><input value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="Name on bank account" className="surface min-h-11 w-full rounded-lg px-3 text-sm outline-none focus:ring-1 focus:ring-primary" /></div>
            <button type="button" onClick={() => void requestCash()} disabled={cashoutLoading || unpaidQualified.length < 10 || !bankName.trim() || accountNumber.length !== 10 || accountName.trim().length < 2} className="gold-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold uppercase tracking-wider disabled:opacity-45">
              <Wallet className="size-4" /> {cashoutLoading ? "Submitting…" : "Request ₦1,000 payout"}
            </button>
          </div>
        ) : (
          <p className="rounded-xl border border-primary/20 p-3 text-xs text-muted-foreground">The cash redemption option unlocks only while your qualifying booster is active.</p>
        )}
        <div className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" /><p className="text-[10px] leading-relaxed text-muted-foreground">Payouts are manual during the first release. Requests are reviewed by the Football Coin team; a request is not a completed payment.</p></div>
      </section>

      {cashouts.length > 0 && (
        <section className="gold-card space-y-3 rounded-2xl p-4">
          <h3 className="text-sm font-bold">Your cashout requests</h3>
          {cashouts.map((row) => (
            <div key={String(row.id)} className="surface flex items-center justify-between gap-3 rounded-xl p-3">
              <div><p className="text-xs font-semibold">₦1,000 · Milestone {String(row.milestone_number)}</p><p className="mt-1 text-[10px] text-muted-foreground">{String(row.bank_name)} · ••••{String(row.account_number).slice(-4)}</p></div>
              <span className="rounded-full border border-primary/25 px-2 py-1 text-[9px] font-bold uppercase text-primary">{String(row.status)}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
