import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Check, Copy, Gift, Share2, ShieldCheck, Users, RefreshCw } from "lucide-react";
import { PageTitle } from "@/components/game/ui";
import { claimReferralMilestones, pick } from "@/game/backend";
import { useGame } from "@/game/state";

export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Referral Centre — Football Coin" },
      {
        name: "description",
        content: "Invite genuine new players and earn verified referral milestones.",
      },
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
  const currentProfile = { ...(playerData.profile ?? {}), ...(profile ?? {}) };
  const referralCode = String(pick(currentProfile, "referral_code") ?? "");
  const playerId = String(pick(currentProfile, "id", "user_id", "player_id") ?? "");
  const qualified = useMemo(
    () =>
      playerData.referrals.filter((row) => {
        const inviter = String(pick(row, "inviter_id") ?? "");
        return Boolean(pick(row, "qualified_at")) && (!playerId || inviter === playerId);
      }),
    [playerData.referrals, playerId],
  );

  const nextProgress = qualified.length % 10;

  const copyCode = async () => {
    if (!referralCode) {
      setError("Your referral code has not been returned by the player profile yet.");
      return;
    }
    try {
      await navigator.clipboard.writeText(referralCode);
      setCopied(true);
      setNotice("Your server-issued referral code has been copied.");
      setError("");
    } catch {
      setError("Clipboard access is unavailable on this device. You can copy the code manually.");
    }
  };

  const shareCode = async () => {
    if (!referralCode) return;
    const text = `Join me on Football Coin. Use my referral code: ${referralCode}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Football Coin referral", text });
        setNotice("Referral code shared.");
      } else {
        await copyCode();
      }
    } catch (reason) {
      if (!(reason instanceof Error) || reason.name !== "AbortError") {
        setError("Unable to share the referral code right now.");
      }
    }
  };

  const claimMilestones = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await claimReferralMilestones();
      await Promise.all([refreshWallet(), refreshPlayerData()]);
      setNotice(
        result.fcAwarded > 0
          ? `Server confirmed ${result.fcAwarded.toLocaleString("en-NG")} FC across ${result.milestonesPaid} referral milestone(s).`
          : result.capReached
            ? "The referral earning cap has been reached."
            : "No unpaid 10-player referral milestone is ready yet.",
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Referral milestone check failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="gold-world space-y-4">
      <PageTitle
        title="Referral centre"
        subtitle="Invite genuine new players. Every milestone is verified by the server."
      />

      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="gold-icon flex size-14 items-center justify-center rounded-2xl">
            <Users className="size-7 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
              Your invite identity
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold uppercase">Bring your people in</h2>
          </div>
        </div>
        <p className="relative mt-3 text-xs leading-relaxed text-muted-foreground">
          This code is issued by your authenticated player profile. Referral attribution and
          qualification are recorded by the Football Coin backend.
        </p>
        <div className="surface relative mt-4 flex items-center justify-between gap-3 rounded-xl p-3">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
              Server-issued referral code
            </p>
            <p className="mt-1 truncate font-display text-xl font-bold tracking-[0.18em] text-gold">
              {referralCode || "LOADING…"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copyCode()}
            disabled={!referralCode}
            className="gold-icon flex size-10 shrink-0 items-center justify-center rounded-lg disabled:opacity-50"
            aria-label="Copy referral code"
          >
            {copied ? (
              <Check className="size-4 text-primary" />
            ) : (
              <Copy className="size-4 text-primary" />
            )}
          </button>
        </div>
        <button
          type="button"
          onClick={() => void shareCode()}
          disabled={!referralCode}
          className="gold-button relative mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold uppercase tracking-wider disabled:opacity-50"
        >
          <Share2 className="size-4" /> Share referral code
        </button>
        <p className="relative mt-2 text-[10px] leading-relaxed text-muted-foreground">
          A verified Telegram Mini App invite link will be enabled when the official game bot and
          Mini App short name are confirmed. This screen will not invent a link that could lose
          referral attribution.
        </p>
        {notice && (
          <p role="status" className="relative mt-3 text-center text-xs text-primary">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="relative mt-3 text-center text-xs text-destructive">
            {error}
          </p>
        )}
      </section>

      <section className="gold-card space-y-4 rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <div className="gold-icon flex size-10 items-center justify-center rounded-xl">
            <Gift className="size-5 text-primary" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
              Verified referral rewards
            </p>
            <h3 className="text-sm font-bold">500 FC per 10 qualified referrals</h3>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-3xl font-black text-gold">
              {qualified.length.toLocaleString("en-NG")}
            </p>
            <p className="text-[10px] text-muted-foreground">Qualified referrals</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-3xl font-black text-gold">
              {Math.floor(qualified.length / 10)}
            </p>
            <p className="text-[10px] text-muted-foreground">Completed milestones</p>
          </div>
        </div>
        <div className="surface rounded-xl p-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold">Next milestone</span>
            <span className="tabular-nums text-muted-foreground">{nextProgress} / 10</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${nextProgress * 10}%` }}
            />
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            Only distinct, genuine new players with backend-verified qualification count. The server
            enforces one payment per 10-player milestone and the lifetime earning cap.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void claimMilestones()}
          disabled={busy}
          className="gold-button flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold uppercase tracking-wider disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} />{" "}
          {busy ? "Checking with server…" : "Check and claim milestones"}
        </button>
      </section>
      <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
        No cash commission or paid-referral programme is offered. All FC rewards remain in-game and
        are credited only by the verified backend.
      </p>
    </div>
  );
}
