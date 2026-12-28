/**
 * Read-only player hydration for Football Coin 2.0.
 * Every request uses the existing authenticated PostgREST/RPC gateway and RLS.
 * Optional reads are isolated: one missing optional table cannot block the wallet.
 */
import { getMyMissions, selectRows, selectPublicRows, type Row } from "../backend";
import { EMPTY_PLAYER_SNAPSHOT, type PlayerSnapshot } from "./contracts";

type ReadSpec = {
  key: keyof Omit<PlayerSnapshot, "missions" | "failedReads">;
  table: string;
  query?: Record<string, string>;
  public?: boolean;
};

const READS: ReadSpec[] = [
  { key: "profile", table: "profiles", query: { limit: "1" } },
  { key: "activity", table: "player_activity_events", query: { order: "created_at.desc", limit: "50" } },
  { key: "dailyStats", table: "player_game_stats", query: { order: "created_at.desc", limit: "30" } },
  { key: "purchases", table: "purchases", query: { order: "created_at.desc", limit: "50" } },
  { key: "inventory", table: "user_booster_inventory", query: { limit: "100" } },
  { key: "activeBoosters", table: "user_boosters", query: { limit: "100" } },
  { key: "boosterCatalog", table: "booster_catalog", query: { active: "eq.true", order: "rank_id.asc,sublevel.asc", limit: "100" }, public: true },
  { key: "boosterBenefits", table: "booster_benefits", query: { configured: "eq.true", limit: "100" }, public: true },
  { key: "referrals", table: "referrals", query: { order: "created_at.desc", limit: "100" } },
];

export async function loadPlayerSnapshot(): Promise<PlayerSnapshot> {
  const snapshot: PlayerSnapshot = {
    ...EMPTY_PLAYER_SNAPSHOT,
    activity: [], dailyStats: [], purchases: [], inventory: [],
    activeBoosters: [], boosterCatalog: [], boosterBenefits: [], referrals: [],
    failedReads: [],
  };

  const results = await Promise.allSettled(READS.map(async (spec) => {
    const rows = spec.public
      ? await selectPublicRows<Row>(spec.table, spec.query)
      : await selectRows<Row>(spec.table, spec.query);
    return { spec, rows };
  }));

  results.forEach((result, index) => {
    const spec = READS[index];
    if (result.status === "rejected") {
      snapshot.failedReads.push(spec.table);
      return;
    }
    const { rows } = result.value;
    switch (spec.key) {
      case "profile": snapshot.profile = rows[0] ?? null; break;
      case "activity": snapshot.activity = rows; break;
      case "dailyStats": snapshot.dailyStats = rows; break;
      case "purchases": snapshot.purchases = rows; break;
      case "inventory": snapshot.inventory = rows; break;
      case "activeBoosters": snapshot.activeBoosters = rows; break;
      case "boosterCatalog": snapshot.boosterCatalog = rows; break;
      case "boosterBenefits": snapshot.boosterBenefits = rows; break;
      case "referrals": snapshot.referrals = rows; break;
    }
  });

  const missions = await Promise.allSettled([getMyMissions()]);
  if (missions[0].status === "fulfilled") snapshot.missions = missions[0].value;
  else snapshot.failedReads.push("missions");

  return snapshot;
}
