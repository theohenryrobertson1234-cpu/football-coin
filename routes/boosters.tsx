import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Activity,
  BatteryCharging,
  CheckCircle2,
  ChevronRight,
  Coins,
  Gauge,
  Info,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { PageTitle } from "@/components/game/ui";
import { useGame } from "@/game/state";
import { openInvoice, pick, purchaseBooster, type Row } from "@/game/backend";
import { BOOSTER_PRICING, BOOSTER_RANKS as RANKS, BOOSTER_SUBLEVELS } from "@/game/config";

const EFFECTS = [
  {
    title: "Tap Power",
    icon: Zap,
    unit: "FC per tap",
    description:
      "Earn more Football Coin from each successful ball tap while the booster is active.",
  },
  {
    title: "Energy Capacity",
    icon: BatteryCharging,
    unit: "Maximum energy",
    description:
      "Increase your energy reserve so you can complete longer sessions before recharging.",
  },
  {
    title: "Energy Regeneration",
    icon: Gauge,
    unit: "Recharge speed",
    description: "Recover energy faster and return to tapping sooner.",
  },
  {
    title: "XP Gain",
    icon: TrendingUp,
    unit: "Progression XP",
    description: "Build your player level faster through eligible progression actions.",
  },
  {
    title: "Auto-mining",
    icon: Coins,
    unit: "Passive FC",
    description: "Build passive FC earnings between sessions and return to a stronger balance.",
  },
] as const;

const naira = (amount: number) =>
  "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 0 });

export const Route = createFileRoute("/boosters")({
  head: () => ({
    meta: [
      { title: "Power Lab — Football Coin" },
      { name: "description", content: "Explore and activate Football Coin booster tiers." },
    ],
  }),
  component: Boosters,
});

function Boosters() {
  const [rankIndex, setRankIndex] = useState(0);
  const [level, setLevel] = useState(1);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [showPaymentGuide, setShowPaymentGuide] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const { playerData, authenticated, refreshPlayerData, refreshWallet } = useGame();
  const rank = RANKS[rankIndex]!;
  const price = BOOSTER_PRICING[rankIndex]!;
  const selected = useMemo(
    () => rank.name + " " + BOOSTER_SUBLEVELS[level - 1],
    [rank.name, level],
  );
  const catalogItem = playerData.boosterCatalog.find((row: Row) => {
    const values = [
      "rank_id",
      "rank",
      "name",
      "title",
      "booster_rank",
      "display_name",
      "sublevel",
      "level",
      "tier",
      "booster_level",
    ]
      .map((key) => String(row[key] ?? "").toLowerCase())
      .join(" ");
    const tokens = values.split(/[^a-z0-9]+/);
    const rankMatches = tokens.includes(rank.id) || tokens.includes(rank.name.toLowerCase());
    const roman = BOOSTER_SUBLEVELS[level - 1]!.toLowerCase();
    const levelMatches = tokens.includes(roman) || tokens.includes(String(level));
    return rankMatches && levelMatches;
  });
  const catalogItemId = catalogItem ? pick(catalogItem, "id", "booster_id", "item_id") : undefined;
  const startCheckout = async () => {
    if (!authenticated) {
      setCheckoutMessage("Please open Football Coin in Telegram to continue with your purchase.");
      return;
    }
    if (typeof catalogItemId !== "string") {
      setCheckoutMessage(
        "This booster is temporarily unavailable. Please try another level or come back later.",
      );
      return;
    }
    setCheckoutBusy(true);
    setCheckoutMessage("");
    try {
      const checkout = await purchaseBooster(catalogItemId);
      const invoice = checkout.checkoutUrl ?? checkout.invoice_url;
      if (!invoice)
        throw new Error("The purchase service did not return a Telegram Stars invoice URL.");
      const status = await openInvoice(invoice);
      await Promise.all([refreshPlayerData(), refreshWallet()]);
      if (status === "paid") {
        setCheckoutMessage(
          "Telegram reports payment submitted. Your booster will appear after the server webhook verifies and fulfils the purchase.",
        );
      } else if (status === "cancelled") {
        setCheckoutMessage("Checkout was cancelled. No booster was activated.");
      } else if (status === "external") {
        setCheckoutMessage(
          "Invoice opened outside Telegram. Return to the Mini App after payment; the server will confirm fulfilment.",
        );
      } else {
        setCheckoutMessage(
          "Payment was not confirmed. Your booster inventory has not been changed by the frontend.",
        );
      }
    } catch (error) {
      setCheckoutMessage(
        "We could not open Telegram checkout just now. Please try again in a moment.",
      );
    } finally {
      setCheckoutBusy(false);
    }
  };

  return (
    <div className="gold-world space-y-4">
      <PageTitle
        title="Power Lab"
        subtitle="Six ranks. Eighteen levels. Five meaningful advantages."
      />

      <section className="gold-card relative overflow-hidden rounded-3xl p-5">
        <div className="pointer-events-none absolute -right-12 -top-14 size-52 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-primary">
              Booster programme
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold uppercase leading-none">
              Power up
              <br />
              <span className="text-gold">your game.</span>
            </h2>
            <p className="mt-3 max-w-[245px] text-xs leading-relaxed text-muted-foreground">
              Choose a tier, review its price and activate your next level when checkout is
              available. Standard play remains free.
            </p>
          </div>
          <div className="gold-icon flex size-14 shrink-0 items-center justify-center rounded-2xl">
            <Activity className="size-7 text-primary" />
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">6</p>
            <p className="text-[10px] text-muted-foreground">Main ranks</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">18</p>
            <p className="text-[10px] text-muted-foreground">Total levels</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-xl font-bold text-gold">5</p>
            <p className="text-[10px] text-muted-foreground">Core benefits</p>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider">Booster store</h3>
          <span className="text-[10px] text-muted-foreground">SELECT A TIER</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {RANKS.map((item, index) => {
            const tierPrice = BOOSTER_PRICING[index]!;
            const active = rankIndex === index;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setRankIndex(index);
                  setLevel(1);
                }}
                className={
                  "gold-card rounded-xl bg-gradient-to-br p-3 text-left transition-all active:scale-[0.98] " +
                  item.tone +
                  (active ? " border-primary/80 ring-1 ring-primary/40" : " opacity-80")
                }
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-base font-bold uppercase">{item.name}</span>
                  {active ? (
                    <Sparkles className="size-4 shrink-0 text-primary" />
                  ) : (
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  )}
                </div>
                <p className="mt-2 font-display text-xl font-bold text-gold">
                  {naira(tierPrice.naira)}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-muted-foreground">
                  Telegram Stars · confirmed at checkout
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="gold-card overflow-hidden rounded-2xl">
        <div className="bg-gradient-to-r from-primary/15 via-primary/5 to-transparent p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">
            Selected power tier
          </p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <div>
              <h3 className="font-display text-3xl font-bold uppercase">{rank.name}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{rank.summary}</p>
            </div>
            <span className="font-display text-4xl font-black text-gold">
              {String(rankIndex + 1).padStart(2, "0")}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={level === n}
                onClick={() => {
                  setLevel(n);
                }}
                className={
                  "min-h-10 rounded-lg border text-xs font-bold transition-colors " +
                  (level === n
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background/50 text-muted-foreground")
                }
              >
                Level {BOOSTER_SUBLEVELS[n - 1]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">{selected}</span>
            <span className="inline-flex items-center gap-1 text-[10px] text-primary">
              <Sparkles className="size-3" /> Selected tier
            </span>
          </div>
          {EFFECTS.map((effect) => {
            const Icon = effect.icon;
            return (
              <div key={effect.title} className="surface flex items-start gap-3 rounded-xl p-3">
                <span className="gold-icon flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <Icon className="size-4 text-primary" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="text-xs font-bold">{effect.title}</p>
                    <span className="text-[9px] font-semibold uppercase tracking-wider text-primary">
                      {effect.unit}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                    {effect.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="gold-card space-y-3 rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <Coins className="size-4 text-primary" />
          <h3 className="text-sm font-bold uppercase tracking-wider">Activate {rank.name}</h3>
        </div>
        <div className="surface rounded-xl p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{selected} · one-time price</p>
              <p className="mt-1 font-display text-2xl font-bold text-gold">{naira(price.naira)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold">XTR checkout</p>
              <p className="text-[9px] text-muted-foreground">Live Stars amount</p>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowPaymentGuide(true)}
          disabled={checkoutBusy || !authenticated || typeof catalogItemId !== "string"}
          className="gold-button min-h-12 w-full rounded-xl px-4 text-sm font-extrabold uppercase tracking-wider disabled:opacity-50"
        >
          <Zap className="size-4" />{" "}
          {checkoutBusy ? "Opening Telegram…" : "Continue to payment"}
        </button>
        {(checkoutMessage || !catalogItemId) && (
          <div role="status" className="surface flex items-start gap-2 rounded-xl p-3 text-xs">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <span className="text-muted-foreground">
              {checkoutMessage ||
                "This booster is temporarily unavailable. Please choose another level."}
            </span>
          </div>
        )}
        <p className="flex items-start gap-2 text-[10px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3 shrink-0" />
          Naira is the reference price. The exact Stars amount must be set and confirmed by our live
          Telegram XTR invoice; Telegram buyer pricing can vary by platform and region.
        </p>
        <div className="flex items-center gap-2 text-[10px] text-primary">
          <CheckCircle2 className="size-3.5" />
          Secure checkout will be handled by Telegram—not by collecting card details here.
        </div>
      </section>
      {showPaymentGuide && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="payment-guide-title">
          <div className="gold-card w-full max-w-md space-y-4 rounded-3xl p-5">
            <div className="flex items-center gap-3">
              <div className="gold-icon flex size-11 items-center justify-center rounded-xl"><Coins className="size-5 text-primary" /></div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Secure checkout</p>
                <h2 id="payment-guide-title" className="font-display text-xl font-bold uppercase">Pay for {selected}</h2>
              </div>
            </div>
            <div className="surface space-y-2 rounded-xl p-3 text-xs leading-relaxed text-muted-foreground">
              <p><strong className="text-foreground">1.</strong> Continue to Telegram's official Stars payment screen.</p>
              <p><strong className="text-foreground">2.</strong> Review the Stars amount and confirm payment in Telegram.</p>
              <p><strong className="text-foreground">3.</strong> If you do not have enough Stars, use Telegram's official Buy Stars option. Telegram will show the available payment methods for your account and region.</p>
              <p><strong className="text-foreground">4.</strong> Return to Football Coin after payment. Your booster is added after Telegram confirms it.</p>
            </div>
            <p className="text-center font-display text-2xl font-bold text-gold">{naira(price.naira)}</p>
            <button type="button" disabled={checkoutBusy || typeof catalogItemId !== "string"} onClick={() => { setShowPaymentGuide(false); void startCheckout(); }} className="gold-button min-h-12 w-full rounded-xl text-xs font-extrabold uppercase tracking-wider disabled:opacity-50">
              {checkoutBusy ? "Opening Telegram…" : "Pay with Telegram Stars"}
            </button>
            <button type="button" onClick={() => setShowPaymentGuide(false)} className="min-h-10 w-full rounded-xl border border-border text-xs font-bold text-muted-foreground">Not now</button>
          </div>
        </div>
      )}
    </div>
  );
}
