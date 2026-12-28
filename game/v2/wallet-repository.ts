import { getWalletSnapshot, type WalletSnapshot } from "../backend";

/** Reject malformed snapshots instead of silently displaying a zero wallet. */
export function validateWalletSnapshot(value: unknown): WalletSnapshot {
  if (!value || typeof value !== "object") throw new Error("Wallet response is empty or malformed.");
  const wallet = value as Record<string, unknown>;
  const balances = wallet.balances as Record<string, unknown> | undefined;
  const progression = wallet.progression as Record<string, unknown> | undefined;
  if (!balances || !progression) throw new Error("Wallet response is missing balances or progression.");
  for (const currency of ["fc", "xp", "ep"] as const) {
    if (typeof balances[currency] !== "number" || !Number.isFinite(balances[currency]) || balances[currency] < 0) {
      throw new Error(`Wallet response contains an invalid ${currency.toUpperCase()} balance.`);
    }
  }
  if (typeof progression.level !== "number" || !Number.isFinite(progression.level) ||
      typeof progression.rank !== "string" || !progression.rank.trim()) {
    throw new Error("Wallet response contains invalid player progression.");
  }
  return wallet as unknown as WalletSnapshot;
}

export async function loadWalletSnapshot(): Promise<WalletSnapshot> {
  return validateWalletSnapshot(await getWalletSnapshot());
}
