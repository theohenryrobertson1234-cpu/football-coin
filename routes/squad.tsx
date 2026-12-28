import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, Check, Coins, RefreshCw, ShieldCheck, TrendingUp } from "lucide-react";
import { PageTitle } from "@/components/game/ui";
import { pick, pickNumber, purchaseSquadUpgrade, type Row } from "@/game/backend";
import { fmt, useGame } from "@/game/state";

export const Route = createFileRoute("/squad")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Squad — Football Coin" },
      { name: "description", content: "Build your squad and strengthen your club." },
      { property: "og:title", content: "Squad — Football Coin" },
      { property: "og:description", content: "Build your squad and strengthen your club." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Squad,
});

function Squad() {
  const { playerData, authenticated, refreshWallet, refreshPlayerData } = useGame();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const ownedIds = new Set(
    playerData.squadUpgrades.map((row) =>
      String(pick(row, "upgrade_id", "squad_upgrade_id", "item_id", "catalog_id") ?? ""),
    ),
  );

  const buyUpgrade = async (item: Row) => {
    const id = pick(item, "id", "upgrade_id", "item_id");
    if (typeof id !== "string") {
      setError("This upgrade is unavailable right now. Please choose another.");
      return;
    }
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      const result = await purchaseSquadUpgrade(id);
      await Promise.all([refreshWallet(), refreshPlayerData()]);
      setNotice(
        `Upgrade complete. Your mining rate is now ${Number(result.mining_per_hour ?? 0).toLocaleString("en-NG")} FC/hour.`,
      );
    } catch (reason) {
      setError("We couldn't complete that upgrade. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="gold-world space-y-4">
      <PageTitle
        title="Your squad"
        subtitle="Develop your club and boost your earning potential."
      />
      <section className="gold-card rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <div className="gold-icon flex size-11 items-center justify-center rounded-xl">
            <Building2 className="size-5 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-bold">Squad development</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Unlock upgrades, strengthen your club and increase your FC earning potential.
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="surface rounded-xl p-3">
            <p className="font-display text-2xl font-bold text-gold">
              {playerData.squadUpgrades.length}
            </p>
            <p className="text-[10px] text-muted-foreground">Owned upgrades</p>
          </div>
          <div className="surface rounded-xl p-3">
            <p className="font-display text-2xl font-bold">{playerData.squadCatalog.length}</p>
            <p className="text-[10px] text-muted-foreground">Available upgrades</p>
          </div>
        </div>
      </section>

      {notice && (
        <p role="status" className="surface rounded-xl p-3 text-xs text-primary">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="surface rounded-xl p-3 text-xs text-destructive">
          {error}
        </p>
      )}

      {playerData.squadCatalog.length ? (
        playerData.squadCatalog.map((item, index) => {
          const id = String(pick(item, "id", "upgrade_id", "item_id") ?? "");
          const owned = ownedIds.has(id);
          const name = String(
            pick(item, "name", "title", "upgrade_name") ?? `Squad upgrade ${index + 1}`,
          );
          const description = String(
            pick(item, "description", "benefit", "details") ??
              "A configured squad development upgrade.",
          );
          const price = pickNumber(item, "price_fc", "cost_fc", "price", "cost") ?? 0;
          const mining = pickNumber(item, "mining_per_hour", "mining_rate_per_hour", "fc_per_hour");
          const active = pick(item, "active");
          if (active === false) return null;
          return (
            <section key={id || index} className="gold-card rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <div className="gold-icon flex size-10 items-center justify-center rounded-xl">
                  <TrendingUp className="size-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold">{name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                  {mining !== undefined && (
                    <p className="mt-2 text-[10px] text-primary">
                      {fmt(mining)} FC/hour mining rate
                    </p>
                  )}
                </div>
              </div>
              <div className="surface mt-4 flex items-center justify-between gap-3 rounded-xl p-3">
                <div>
                  <p className="text-[9px] uppercase tracking-wider text-muted-foreground">
                    Upgrade price
                  </p>
                  <p className="mt-1 flex items-center gap-1 font-display text-xl font-bold text-gold">
                    <Coins className="size-4" />
                    {fmt(price)} FC
                  </p>
                </div>
                {owned ? (
                  <span className="flex items-center gap-1 text-xs font-bold text-primary">
                    <Check className="size-4" /> Owned
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!authenticated || !id || busyId === id}
                    onClick={() => void buyUpgrade(item)}
                    className="gold-button min-h-10 rounded-lg px-4 text-xs font-bold disabled:opacity-50"
                  >
                    {busyId === id ? "Processing…" : "Upgrade"}
                  </button>
                )}
              </div>
            </section>
          );
        })
      ) : (
        <section className="gold-card rounded-2xl p-5 text-center">
          <RefreshCw className="mx-auto size-6 text-primary" />
          <h3 className="mt-3 text-sm font-bold">Squad upgrades</h3>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {authenticated
              ? "No squad upgrades are available right now. Please check again later."
              : "Sign in through the Telegram Mini App to load your squad."}
          </p>
          <button
            type="button"
            onClick={() => void refreshPlayerData()}
            className="gold-button mt-4 min-h-10 rounded-lg px-4 text-xs font-bold"
          >
            Refresh upgrades
          </button>
        </section>
      )}
      <p className="flex items-start gap-2 text-[10px] leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
        Choose an upgrade to strengthen your club.
      </p>
    </div>
  );
}
