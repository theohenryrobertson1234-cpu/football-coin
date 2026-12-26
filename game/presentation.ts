import { pick, pickNumber, type Row } from './backend';

export const REFERRAL_REWARDS = { groupSize: 10, fc: 500, cashNgn: 1000, minimumActiveBoosterNgn: 2000 } as const;
export function referralProgress(rows: Row[], playerId: string) {
  const qualified = playerId ? rows.filter(row => row['inviter_id'] === playerId && Boolean(row['qualified_at'])) : [];
  const available = qualified.filter(row => !row['reward_paid_at'] && !row['cashout_requested_at'] && !['pending', 'paid', 'reserved'].includes(String(row['redemption_status'] ?? '')));
  return { qualified: qualified.length, available: available.length, groups: Math.floor(available.length / REFERRAL_REWARDS.groupSize), progress: available.length % REFERRAL_REWARDS.groupSize };
}
export function boosterItemId(row: Row | undefined) {
  const id = pick(row, 'id', 'booster_id', 'item_id');
  return typeof id === 'string' && id ? id : undefined;
}
export function matchesBoosterTier(row: Row, rankId: string, rankName: string) {
  const rank = String(pick(row, 'rank_id', 'rank', 'booster_rank', 'name', 'title', 'display_name') ?? '').toLowerCase();
  return rank.split(/[^a-z0-9]+/).some(token => token === rankId || token === rankName.toLowerCase());
}
export function boosterStatus(row: Row, now: number) {
  const expiry = pick(row, 'expires_at', 'expiresAt', 'ends_at');
  const start = pick(row, 'activated_at', 'activatedAt', 'starts_at', 'started_at');
  const expiresAt = expiry ? Date.parse(String(expiry)) : NaN;
  const startsAt = start ? Date.parse(String(start)) : NaN;
  const status = String(row['status'] ?? '').toLowerCase();
  if (status === 'expired' || (Number.isFinite(expiresAt) && expiresAt <= now)) return { label: 'Expired', expiresAt };
  if (Number.isFinite(startsAt) && startsAt > now) return { label: 'Scheduled', expiresAt };
  if (status === 'active' || (Number.isFinite(startsAt) && startsAt <= now && Number.isFinite(expiresAt) && expiresAt > now)) return { label: 'Active', expiresAt };
  return { label: status === 'pending' ? 'Pending confirmation' : 'Owned · activation unavailable', expiresAt };
}
export function verifiedBoosterBenefits(item: Row, benefits: Row[]) {
  const id = boosterItemId(item);
  const rows = [item, ...benefits.filter(row => id && pick(row, 'booster_id', 'catalog_id', 'item_id') === id)];
  const fields = [
    ['FC per tap', 'fc_per_tap'], ['Tap multiplier', 'tap_multiplier'], ['Energy capacity', 'energy_max'],
    ['Energy regeneration (seconds)', 'energy_regen_seconds'], ['XP multiplier', 'xp_multiplier'],
    ['Auto-mining FC/hour', 'mining_per_hour'], ['Duration (hours)', 'duration_hours'],
  ] as const;
  return fields.flatMap(([label, key]) => {
    const value = rows.map(row => pickNumber(row, key)).find(number => number !== undefined);
    return value === undefined ? [] : [{ label, value }];
  });
}
export function countdown(expiresAt: number, now: number) {
  if (!Number.isFinite(expiresAt)) return '';
  const minutes = Math.max(0, Math.ceil((expiresAt - now) / 60000));
  return `${Math.floor(minutes / 1440)}d ${Math.floor(minutes % 1440 / 60)}h ${minutes % 60}m`;
}
