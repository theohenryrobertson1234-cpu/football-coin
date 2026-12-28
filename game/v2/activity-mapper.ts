import { pick, pickNumber, type Row } from "../backend";

export type ActivityEntry = {
  id: string;
  title: string;
  detail: string;
  amount: number;
  currency: "FC" | "XP" | "EP";
  createdAt: number;
};

/** Convert deployed player_activity_events rows into safe, display-ready entries. */
export function mapActivity(rows: Row[], now = Date.now()): ActivityEntry[] {
  return rows.slice(0, 50).flatMap((row, index) => {
    const fcAmount = pickNumber(row, "amount_fc", "fc_amount");
    const xpAmount = pickNumber(row, "amount_xp", "xp_amount");
    const epAmount = pickNumber(row, "amount_ep", "ep_amount");
    const genericAmount = pickNumber(row, "amount", "delta");
    const rawCurrency = String(pick(row, "currency", "asset", "balance_type") ?? "").toUpperCase();
    const currency: ActivityEntry["currency"] =
      (xpAmount !== undefined && xpAmount !== 0) || rawCurrency.includes("XP")
        ? "XP"
        : (epAmount !== undefined && epAmount !== 0) || rawCurrency.includes("EP")
          ? "EP"
          : "FC";
    const amount =
      currency === "XP" ? xpAmount ?? genericAmount
        : currency === "EP" ? epAmount ?? genericAmount
          : fcAmount ?? genericAmount;
    if (amount === undefined || amount === 0) return [];

    const created = pick(row, "created_at", "createdAt", "occurred_at");
    const parsedDate = created ? new Date(String(created)).getTime() : now;
    return [{
      id: String(pick(row, "id", "event_id", "ledger_entry_id") ?? index),
      title: String(pick(row, "title", "event_type", "type", "description") ?? "Game activity"),
      detail: String(pick(row, "detail", "description", "source_key", "source") ?? "Verified player activity"),
      amount: Math.abs(amount),
      currency,
      createdAt: Number.isFinite(parsedDate) ? parsedDate : now,
    }];
  });
}
