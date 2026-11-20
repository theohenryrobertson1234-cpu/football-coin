import { GAME_CONFIG } from "./config";

export type EnergyCfg = { max: number; regenAmount: number; regenIntervalMs: number };

/** Apply regeneration since lastTs. Returns new energy and adjusted timestamp (keeps partial progress). */
export function regenerate(
  energy: number,
  lastTs: number,
  now: number,
  cfg: EnergyCfg = GAME_CONFIG.energy,
) {
  if (energy >= cfg.max) return { energy: cfg.max, lastTs: now };
  const ticks = Math.floor((now - lastTs) / cfg.regenIntervalMs);
  if (ticks <= 0) return { energy, lastTs };
  const next = Math.min(cfg.max, energy + ticks * cfg.regenAmount);
  return { energy: next, lastTs: next >= cfg.max ? now : lastTs + ticks * cfg.regenIntervalMs };
}

export function canTap(energy: number, cost: number = GAME_CONFIG.energy.costPerTap) {
  return energy >= cost;
}

export function levelFor(xp: number) {
  const lv = GAME_CONFIG.levels;
  let i = 0;
  while (i + 1 < lv.length && xp >= lv[i + 1]!.xp) i++;
  const cur = lv[i]!;
  const next = lv[i + 1];
  const progress = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { level: cur.level, rank: cur.rank, nextXp: next?.xp ?? null, progress };
}

export function secondsToFull(energy: number, cfg: EnergyCfg = GAME_CONFIG.energy) {
  const missing = cfg.max - energy;
  return Math.ceil(missing / cfg.regenAmount) * (cfg.regenIntervalMs / 1000);
}
