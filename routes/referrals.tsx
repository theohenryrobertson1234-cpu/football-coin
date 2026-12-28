import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Share2, ShieldCheck, Users, RefreshCw, Wallet, Clock3 } from "lucide-react";
import { Meter, PageTitle } from "@/components/game/ui";
import { Button } from "@/components/ui/button";
import { pick, requestReferralCashout, selectRows, type Row } from "@/game/backend";
import { useGame } from "@/game/state";
import { referralProgress } from "@/game/presentation";

export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Referral Centre — Football Coin" },
      { name: "description", content: "Invite friends and earn ₦1,000 for every 10 qualified referrals." },
      { property: "og:title", content: "Referral Centre — Football Coin" },
      { property: "og:description", content: "Share your invite link and earn ₦1,000 for every 10 qualified referrals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Referrals,
});

function Referrals() {
  const { profile, playerData, authenticated, authLoading, playerDataLoading, playerDataErrors, refreshPlayerData } = useGame();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const statusRequestLock = useRef(false);
  const [notice, setNotice] = useState("");
  const [cashouts, setCashouts] = useState<Row[]>([]);
  const [checking, setChecking] = useState(false);
  const [statusError, setStatusError] = useState(false);
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");

  const currentProfile = { ...(playerData.profile ?? {}), ...(profile ?? {}) };
  const referralCode = String(pick(currentProfile, "referral_code") ?? "");
  const playerId = String(pick(currentProfile, "user_id", "id", "player_id") ?? "");
  const progress = referralProgress(playerData.referrals, playerId);
  const inviteLink = referralCode
    ? `https://t.me/FootballCoingamebot?startapp=ref_${encodeURIComponent(referralCode)}`
    : "";
  const pendingCash = cashouts.some((row) =>
    ["pending", "processing", "approved"].includes(String(row["status"]).toLowerCase()),
  );

  const refreshStatus = useCallback(async () => {
    if (!authenticated || statusRequestLock.current) return;
    statusRequestLock.current = true;
    setChecking(true);
    try {
      const rows = await selectRows<Row>("referral_cashout_requests", {
        order: "created_at.desc",
        limit: "100",
      });
      setCashouts(rows);
      setStatusError(false);
    } catch {
      setStatusError(true);
    } finally {
      statusRequestLock.current = false;
      setChecking(false);
    }
  }, [authenticated]);

  useEffect(() => {
    void refreshStatus();
    const refreshVisible = () => {
      if (document.visibilityState === "visible") void refreshStatus();
    };
    document.addEventListener("visibilitychange", refreshVisible);
    const timer = window.setInterval(refreshVisible, 60000);
    return () => {
      document.removeEventListener("visibilitychange", refreshVisible);
      window.clearInterval(timer);
    };
  }, [refreshStatus]);

  const copy = async () => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setNotice("Your invite link has been copied.");
    } catch {
      setNotice("Select and copy the invite link above.");
    }
  };

  const share = async () => {
    if (!inviteLink) return;
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${encodeURIComponent("Join me on Football Coin")}`;
    if (window.Telegram?.WebApp?.openTelegramLink) {
      window.Telegram.WebApp.openTelegramLink(shareUrl);
      return;
    }
    try {
      if (navigator.share) await navigator.share({ title: "Football Coin", url: inviteLink });
      else await copy();
    } catch {
      // The invite link remains available to copy if sharing is cancelled.
    }
  };

  const readyGroups = progress.groups;
  const unavailable =
    !authenticated ||
    playerDataLoading ||
    checking ||
    statusError ||
    playerDataErrors.includes("referrals") ||
    pendingCash ||
    readyGroups < 1;

  const redeem = async () => {
    if (lock.current || unavailable) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      const receipt = await requestReferralCashout(
        bankName.trim(),
        accountNumber.trim(),
        accountName.trim(),
      );
      setNotice(
        `Your ₦${receipt.amountNgn.toLocaleString("en-NG")} reward request for milestone ${receipt.milestoneNumber} has been submitted. It is pending manual review and is not yet paid.`,
      );
      setBankName("");
      setAccountNumber("");
      setAccountName("");
      await Promise.all([refreshPlayerData(), refreshStatus()]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "We couldn't submit your reward request. Please try again.");
      await Promise.all([refreshPlayerData(), refreshStatus()]);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="gold-world space-y-5">
      <PageTitle title="Referral centre" subtitle="Invite your team. Earn real rewards." />

      <section data-tour="referrals-link" className="space-y-3 border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <span className="gold-icon flex size-11 items-center justify-center rounded-lg"><Users className="size-5" /></span>
          <h2 className="font-display text-2xl font-bold uppercase">Your invite link</h2>
        </div>
        {!authenticated && (
          <p role="status" className="text-xs text-primary">
            {authLoading ? "Loading your personal invite link…" : "Open Football Coin inside Telegram to load your invite link."}
          </p>
        )}
        <p className="break-all select-text rounded-lg border border-border bg-background/50 p-3 text-xs font-semibold text-primary">
          {inviteLink || (playerDataLoading ? "Loading your personal invite link…" : "Your personal link will appear here when your Telegram profile is ready.")}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="min-h-11" onClick={() => void copy()} disabled={!inviteLink}>
            {copied ? <Check /> : <Copy />} Copy link
          </Button>
          <Button className="gold-button min-h-11" onClick={() => void share()} disabled={!inviteLink}>
            <Share2 /> Share link
          </Button>
        </div>
        {notice && <p role="status" className="text-xs leading-relaxed text-primary">{notice}</p>}
      </section>

      <section data-tour="referrals-progress" className="space-y-4" aria-label="Referral progress">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold uppercase">Your progress</h2>
          <Button variant="ghost" size="icon" aria-label="Refresh referral records" disabled={!authenticated || busy || checking || playerDataLoading} onClick={() => void Promise.all([refreshPlayerData(), refreshStatus()])}>
            <RefreshCw className={checking ? "animate-spin" : ""} />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><p className="font-display text-4xl font-bold text-gold">{playerDataLoading ? "—" : progress.qualified}</p><p className="text-xs text-muted-foreground">Qualified referrals</p></div>
          <div><p className="font-display text-4xl font-bold text-gold">{playerDataLoading ? "—" : readyGroups}</p><p className="text-xs text-muted-foreground">Rewards ready</p></div>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-xs"><span>Next reward</span><span>{progress.progress} / 10</span></div>
          <Meter value={progress.progress / 10} label="Progress to your next ₦1,000 reward" />
        </div>
        <article className="gold-card rounded-2xl border border-primary/25 p-4">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary">Referral reward</p>
          <p className="mt-2 font-display text-4xl font-bold text-gold">₦1,000</p>
          <p className="mt-1 text-sm font-semibold">For every 10 qualified referrals</p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Every completed group of 10 eligible referrals earns one ₦1,000 reward. No booster purchase is required. Payout requests are reviewed by the team.</p>
        </article>
      </section>

      <section data-tour="referrals-request" className="space-y-4 border-y border-border py-5">
        <div className="flex items-center gap-2"><Wallet className="size-5 text-primary" /><h2 className="font-display text-xl font-bold uppercase">Request your reward</h2></div>
        {pendingCash && (
          <p role="status" className="flex gap-2 text-xs text-primary">
            <Clock3 className="size-4 shrink-0" /> Your previous reward request is awaiting review.
          </p>
        )}
        <div className="space-y-3">
          <div><label htmlFor="bank-name" className="mb-1 block text-xs">Bank name</label><input id="bank-name" value={bankName} onChange={(e) => setBankName(e.target.value)} disabled={busy} className="surface min-h-11 w-full rounded-lg px-3 text-sm" autoComplete="off" /></div>
          <div><label htmlFor="account-number" className="mb-1 block text-xs">10-digit account number</label><input id="account-number" inputMode="numeric" maxLength={10} value={accountNumber} onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))} disabled={busy} className="surface min-h-11 w-full rounded-lg px-3 text-sm" autoComplete="off" /></div>
          <div><label htmlFor="account-name" className="mb-1 block text-xs">Account holder name</label><input id="account-name" value={accountName} onChange={(e) => setAccountName(e.target.value)} disabled={busy} className="surface min-h-11 w-full rounded-lg px-3 text-sm" autoComplete="name" /></div>
        </div>
        <Button className="gold-button min-h-12 w-full whitespace-normal" onClick={() => void redeem()} disabled={busy || unavailable || !bankName.trim() || accountNumber.length !== 10 || accountName.trim().length < 2}>
          {busy ? <RefreshCw className="animate-spin" /> : <Wallet />}
          {busy ? "Submitting…" : "Request ₦1,000 reward"}
        </Button>
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground"><ShieldCheck className="size-4 shrink-0 text-primary" /> Rewards are submitted for manual review. A request is not a completed payment.</p>
        {statusError && <p role="alert" className="text-xs text-destructive">Reward status is temporarily unavailable. Please refresh and try again.</p>}
        {!playerDataLoading && readyGroups < 1 && <p className="text-xs text-muted-foreground">Complete 10 qualified referrals to unlock your next ₦1,000 reward.</p>}
      </section>

      <section data-tour="referrals-history" className="space-y-3">
        <h2 className="font-display text-xl font-bold uppercase">Reward history</h2>
        {checking ? <p role="status" className="text-xs text-muted-foreground">Loading reward history…</p> :
          cashouts.length === 0 ? <p className="text-xs text-muted-foreground">{statusError ? "Reward history is temporarily unavailable." : authenticated ? "Your reward requests will appear here." : "Open Football Coin in Telegram to view your reward history."}</p> :
          cashouts.map((row, index) => (
            <article key={String(row["id"] ?? index)} className="gold-card rounded-lg p-3">
              <div className="flex justify-between gap-2"><p className="text-xs font-bold">Referral reward · Group {String(row["milestone_number"] ?? "—")}</p><span className="text-xs font-bold uppercase text-primary">{String(row["status"] ?? "Pending")}</span></div>
              <p className="mt-1 font-display text-xl font-bold text-gold">₦1,000</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{String(row["bank_name"] ?? "Bank")} · ••••{String(row["account_number"] ?? "").slice(-4)}</p>
              {String(row["status"]).toLowerCase() === "pending" && <p className="mt-2 text-xs text-primary">Awaiting review · not yet paid</p>}
            </article>
          ))}
      </section>
    </div>
  );
}
