import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Gift,
  LockKeyhole,
  Share2,
  ShieldCheck,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { PageTitle } from "@/components/game/ui";

const REFERRAL_CODE_KEY = "football-coin.referral-code.v1";
const REFERRAL_SOURCE_KEY = "football-coin.referral-source.v1";
const PAID_REFERRAL_THRESHOLD = 2_000;
const PAID_REFERRAL_COUNT = 10;
const PAID_REFERRAL_REWARD = 1_000;
const FREE_REFERRAL_COUNT = 10;
const FREE_REFERRAL_REWARD = 500;

function createReferralCode() {
  const bytes = new Uint8Array(5);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (byte) => byte.toString(36).padStart(2, "0"))
    .join("")
    .toUpperCase()
    .slice(0, 8);
}

export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Referral Centre — Football Coin" },
      {
        name: "description",
        content: "Invite friends and explore Football Coin referral programmes.",
      },
    ],
  }),
  component: Referrals,
});

function Referrals() {
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [incomingReferral, setIncomingReferral] = useState(false);

  useEffect(() => {
    try {
      let savedCode = localStorage.getItem(REFERRAL_CODE_KEY);
      if (!savedCode) {
        savedCode = createReferralCode();
        localStorage.setItem(REFERRAL_CODE_KEY, savedCode);
      }
      setCode(savedCode);

      const params = new URLSearchParams(window.location.search);
      const telegramStartParam = (
        window as Window & {
          Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } };
        }
      ).Telegram?.WebApp?.initDataUnsafe?.start_param;
      const startParam = telegramStartParam ?? params.get("tgWebAppStartParam");
      const incoming =
        params.get("ref") ?? (startParam?.startsWith("ref_") ? startParam.slice(4) : null);
      const existingSource = localStorage.getItem(REFERRAL_SOURCE_KEY);
      if (incoming && incoming !== savedCode && !existingSource) {
        localStorage.setItem(REFERRAL_SOURCE_KEY, incoming);
        setIncomingReferral(true);
      } else {
        setIncomingReferral(Boolean(existingSource));
      }
    } catch {
      setShareMessage("Your invite link could not be prepared on this device.");
    }
  }, []);

  const inviteUrl = useMemo(() => {
    if (typeof window === "undefined" || !code) return "";
    const url = new URL(window.location.origin + window.location.pathname);
    url.searchParams.set("ref", code);
    return url.toString();
  }, [code]);

  const shareText =
    "Join me on Football Coin. Tap the ball, build your progress and let's grow together.";

  const shareGame = async () => {
    if (!inviteUrl) return;
    const shareData = { title: "Football Coin", text: shareText, url: inviteUrl };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareMessage("Invite link shared.");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
        setCopied(true);
        setShareMessage("Your personal invite link has been copied.");
      } else {
        setShareMessage("Copying is not supported by this browser.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setShareMessage("We couldn't share the link. Please try again.");
    }
  };

  const copyLink = async () => {
    if (!inviteUrl || !navigator.clipboard?.writeText) {
      setShareMessage("Copying is not supported by this browser.");
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setShareMessage("Your personal invite link has been copied.");
    } catch {
      setShareMessage("We couldn't copy the link. Please try again.");
    }
  };

  return (
    <div className="gold-world space-y-4">
      <PageTitle title="Referral centre" subtitle="Two ways to grow the Football Coin community." />

      {incomingReferral && (
        <div className="surface flex items-start gap-2 rounded-xl p-3 text-xs">
          <Gift className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="text-muted-foreground">
            An invite was detected on this device. Referral credit is confirmed only after your
            account is registered and the server verifies the invitation.
          </p>
        </div>
      )}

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
          Share your personal invite link. Friends who join through it can be attributed to your
          referral once account verification is connected.
        </p>
        <div className="surface relative mt-4 flex items-center justify-between gap-3 rounded-xl p-3">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
              Your referral code
            </p>
            <p className="mt-1 truncate font-display text-xl font-bold tracking-[0.18em] text-gold">
              {code || "PREPARING"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copyLink()}
            disabled={!inviteUrl}
            className="gold-icon flex size-10 shrink-0 items-center justify-center rounded-lg disabled:opacity-50"
            aria-label="Copy referral link"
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
          onClick={() => void shareGame()}
          disabled={!inviteUrl}
          className="gold-button relative mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold uppercase tracking-wider disabled:opacity-50"
        >
          <Share2 className="size-4" /> Share invite link
        </button>
        {shareMessage && (
          <p role="status" className="relative mt-2 text-center text-[10px] text-muted-foreground">
            {shareMessage}
          </p>
        )}
      </section>

      <section className="gold-card space-y-4 rounded-2xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="gold-icon flex size-10 items-center justify-center rounded-xl">
              <Gift className="size-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                Programme 01
              </p>
              <h3 className="text-sm font-bold">Free referrals</h3>
            </div>
          </div>
          <span className="rounded-full border border-primary/30 px-2 py-1 text-[9px] font-bold uppercase text-primary">
            Open to all
          </span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Every player can share an invite link. There is no booster purchase requirement to
          participate in the free community referral programme.
        </p>
        <div className="surface rounded-xl p-3">
          <p className="font-display text-3xl font-black text-gold">
            +{FREE_REFERRAL_REWARD.toLocaleString("en-NG")} FC
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            For every {FREE_REFERRAL_COUNT} verified successful referrals
          </p>
        </div>
        <div className="surface flex items-center gap-3 rounded-xl p-3">
          <ShieldCheck className="size-5 shrink-0 text-primary" />
          <div>
            <p className="text-xs font-semibold">Verified invitations</p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
              Referred accounts will appear here after server-side registration and
              duplicate-account checks are enabled.
            </p>
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground">
          Your reward is 500 FC for every 10 genuine, verified referrals. Referral counting and coin
          crediting will activate when the account and anti-fraud service is connected.
        </p>
      </section>

      <section className="gold-card relative overflow-hidden rounded-2xl p-4">
        <div className="pointer-events-none absolute -right-8 -top-10 size-36 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="relative flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="gold-icon flex size-10 items-center justify-center rounded-xl">
              <Wallet className="size-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                Programme 02
              </p>
              <h3 className="text-sm font-bold">Paid referrals</h3>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 px-2 py-1 text-[9px] font-bold uppercase text-amber-300">
            <LockKeyhole className="size-3" /> Locked
          </span>
        </div>

        <div className="surface relative mt-4 rounded-xl p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Earn for every milestone
          </p>
          <p className="mt-1 font-display text-3xl font-black text-gold">
            ₦{PAID_REFERRAL_REWARD.toLocaleString("en-NG")}
          </p>
          <p className="text-xs text-muted-foreground">
            For every {PAID_REFERRAL_COUNT} verified successful referrals
          </p>
        </div>

        <div className="relative mt-3 flex items-start gap-3">
          <Zap className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <p className="text-xs font-bold">Unlock requirement</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Purchase and successfully activate a booster worth at least ₦
              {PAID_REFERRAL_THRESHOLD.toLocaleString("en-NG")}. The unlock must be confirmed by the
              payment server.
            </p>
          </div>
        </div>

        <div className="relative mt-4 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3">
          <p className="text-xs font-semibold">Paid referrals are not active yet</p>
          <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
            Your eligibility, verified referral milestones and payout balance will appear here after
            booster payment verification, anti-fraud checks and the payout service are connected. No
            cash reward is being counted or promised by this preview.
          </p>
        </div>
      </section>

      <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
        Referral rewards must be based on genuine new accounts, not self-referrals, duplicate
        accounts or automated sign-ups. Cash payouts require verified identity, server records and a
        secure payout process.
      </p>
    </div>
  );
}
