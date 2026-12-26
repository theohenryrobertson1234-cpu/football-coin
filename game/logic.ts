import { GAME_CONFIG } from "./config";

export type EnergyCfg = { max: number; regenAmount: number; regenIntervalMs: number };

/** Apply regeneration since lastTs. Returns new energy and adjusted timestamp (keeps partial progress). */
export function regenerate(
  energy: number,
  lastTs: number,
  now: number,
  cfg: EnergyCfg = GAME_CONFIG.energy,
) {
  const safeNow = Number.isFinite(now) ? now : Date.now();
  const safeEnergy = Number.isFinite(energy) ? Math.max(0, Math.min(cfg.max, energy)) : 0;
  const safeLastTs = Number.isFinite(lastTs) ? lastTs : safeNow;
  if (safeEnergy >= cfg.max) return { energy: cfg.max, lastTs: safeNow };
  // A device clock moved backwards. Rebase the timer so regeneration does not freeze
  // until the old future timestamp is reached.
  if (safeNow < safeLastTs) return { energy: safeEnergy, lastTs: safeNow };
  const ticks = Math.floor((safeNow - safeLastTs) / cfg.regenIntervalMs);
  if (ticks <= 0) return { energy: safeEnergy, lastTs: safeLastTs };
  const next = Math.min(cfg.max, safeEnergy + ticks * cfg.regenAmount);
  return {
    energy: next,
    lastTs: next >= cfg.max ? safeNow : safeLastTs + ticks * cfg.regenIntervalMs,
  };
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

export function secondsToFull(
  energy: number,
  cfg: EnergyCfg = GAME_CONFIG.energy,
  now: number = Date.now(),
  lastTs?: number,
) {
  const safeEnergy = Number.isFinite(energy) ? Math.max(0, Math.min(cfg.max, energy)) : 0;
  const missing = cfg.max - safeEnergy;
  if (missing <= 0) return 0;
  const elapsed = Number.isFinite(lastTs) ? Math.max(0, now - lastTs!) : 0;
  const progressInInterval = elapsed % cfg.regenIntervalMs;
  const ticksNeeded = Math.ceil(missing / cfg.regenAmount);
  const remainingMs = ticksNeeded * cfg.regenIntervalMs - progressInInterval;
  return Math.max(0, Math.ceil(remainingMs / 1000));
}
