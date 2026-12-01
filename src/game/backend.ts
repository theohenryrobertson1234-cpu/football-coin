/**
 * Football Coin's browser-safe Supabase gateway.
 *
 * Only the public publishable/anon key belongs in the frontend. Never put a
 * service-role key, database password, or Telegram bot token in VITE_* config.
 */
const PROJECT_URL = (
  import.meta.env.VITE_SUPABASE_URL || "https://tqujrbfbnnzxnyndfpow.supabase.co"
).replace(/\/$/, "");
const PUBLIC_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || "";

const SESSION_KEY = "football-coin.supabase-session.v1";

export type SupabaseSession = {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  expires_in?: number;
  token_type?: string;
};

export type WalletSnapshot = {
  playerId: string;
  balances: { fc: number; xp: number; ep: number };
  progression: { level: number; rank: string; xpToNext: number | null };
  activeBoosters: unknown[];
  energy?: {
    current?: number;
    maximum?: number;
    regenIntervalSeconds?: number;
    updatedAt?: string;
    [key: string]: unknown;
  };
  serverTime: string;
  version: number;
  [key: string]: unknown;
};

export type TapReceipt = {
  idempotencyKey: string;
  ledgerEntryId: string;
  awarded: { fc: number; xp: number };
  wallet: WalletSnapshot;
  serverTime: string;
};

export type HeartbeatReceipt = {
  dayKey: string;
  activeSeconds: number;
  remainingSeconds: number;
  dailyLimitSeconds: number;
  serverTime: string;
};

export type BoosterCheckout = {
  checkoutId: string;
  status: "pending";
  provider: string;
  checkoutUrl?: string;
  invoice_url?: string;
  purchase_id?: string;
  serverTime: string;
};

type TelegramWebApp = {
  initData?: string;
  initDataUnsafe?: {
    user?: { username?: string; first_name?: string; last_name?: string };
    start_param?: string;
  };
  ready?: () => void;
  expand?: () => void;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export class BackendError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status = 0, code?: string) {
    super(message);
    this.name = "BackendError";
    this.status = status;
    this.code = code;
  }
}

function publicHeaders(extra: Record<string, string> = {}) {
  if (!PUBLIC_KEY) {
    throw new BackendError(
      "Football Coin backend is not configured. Add the Supabase publishable key to the deployment environment.",
    );
  }
  return { apikey: PUBLIC_KEY, "Content-Type": "application/json", ...extra };
}

function readSession(): SupabaseSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as SupabaseSession;
    return value?.access_token && value?.refresh_token ? value : null;
  } catch {
    return null;
  }
}

function saveSession(session: SupabaseSession) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

export function clearBackendSession() {
  if (typeof window !== "undefined") window.localStorage.removeItem(SESSION_KEY);
}

async function refreshSession(session: SupabaseSession): Promise<SupabaseSession> {
  const response = await fetch(`${PROJECT_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: publicHeaders(),
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (
    !response.ok ||
    typeof body.access_token !== "string" ||
    typeof body.refresh_token !== "string"
  ) {
    clearBackendSession();
    throw new BackendError(
      typeof body.msg === "string"
        ? body.msg
        : "Your Football Coin session has expired. Reopen the game in Telegram.",
      response.status,
    );
  }
  const next: SupabaseSession = {
    access_token: body.access_token,
    refresh_token: body.refresh_token,
    ...(typeof body.expires_in === "number" ? { expires_in: body.expires_in } : {}),
    expires_at:
      typeof body.expires_at === "number"
        ? body.expires_at
        : Math.floor(Date.now() / 1000) +
          (typeof body.expires_in === "number" ? body.expires_in : 3600),
  };
  saveSession(next);
  return next;
}

async function getSession(): Promise<SupabaseSession> {
  const session = readSession();
  if (!session) throw new BackendError("Open Football Coin from Telegram to sign in.", 401);
  const expiresAt =
    session.expires_at ??
    (session.expires_in ? Math.floor(Date.now() / 1000) + session.expires_in : 0);
  if (expiresAt && expiresAt - Math.floor(Date.now() / 1000) < 60) {
    return refreshSession(session);
  }
  return session;
}

async function authenticatedFetch(path: string, init: RequestInit = {}) {
  const session = await getSession();
  const response = await fetch(`${PROJECT_URL}${path}`, {
    ...init,
    headers: publicHeaders({
      Authorization: `Bearer ${session.access_token}`,
      ...(init.headers as Record<string, string> | undefined),
    }),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
    throw new BackendError(
      String(
        record.message ||
          record.error ||
          record.msg ||
          `Backend request failed (${response.status})`,
      ),
      response.status,
      typeof record.code === "string" ? record.code : undefined,
    );
  }
  return body;
}

export function getTelegramStartParam(): string | null {
  if (typeof window === "undefined") return null;
  const app = window.Telegram?.WebApp;
  const value =
    app?.initDataUnsafe?.start_param ??
    new URLSearchParams(window.location.search).get("tgWebAppStartParam");
  return typeof value === "string" && value.length ? value : null;
}

export async function authenticateTelegram(): Promise<{
  session: SupabaseSession;
  profile: Record<string, unknown>;
  wallet: WalletSnapshot;
  isNew: boolean;
}> {
  if (typeof window === "undefined")
    throw new BackendError("Telegram sign-in is only available in the app.");
  const app = window.Telegram?.WebApp;
  const initData = app?.initData;
  if (!initData)
    throw new BackendError("Open Football Coin using its Telegram Mini App button.", 401);
  app?.ready?.();
  app?.expand?.();

  const startParam = getTelegramStartParam();
  const referralCode = startParam?.startsWith("ref_") ? startParam.slice(4) : undefined;
  const user = app?.initDataUnsafe?.user;
  const username =
    user?.username || [user?.first_name, user?.last_name].filter(Boolean).join(" ") || undefined;

  const response = await fetch(`${PROJECT_URL}/functions/v1/telegram-auth`, {
    method: "POST",
    headers: publicHeaders(),
    body: JSON.stringify({
      init_data: initData,
      ...(username ? { username } : {}),
      ...(referralCode ? { referral_code: referralCode } : {}),
    }),
  });
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new BackendError(
      String(body.message || body.error || "Telegram authentication failed."),
      response.status,
      typeof body.code === "string" ? body.code : undefined,
    );
  }
  const session = body.session as SupabaseSession | undefined;
  if (!session?.access_token || !session.refresh_token) {
    throw new BackendError("The authentication service did not return a valid session.");
  }
  saveSession(session);
  return {
    session,
    profile: (body.profile || {}) as Record<string, unknown>,
    wallet: body.wallet as WalletSnapshot,
    isNew: body.is_new === true,
  };
}

export function hasStoredSession() {
  return Boolean(readSession());
}

export async function rpc<T = unknown>(
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  return (await authenticatedFetch(`/rest/v1/rpc/${encodeURIComponent(name)}`, {
    method: "POST",
    body: JSON.stringify(args),
  })) as T;
}

export async function selectRows<T = Record<string, unknown>>(
  table: string,
  query: Record<string, string> = {},
): Promise<T[]> {
  const params = new URLSearchParams({ select: "*", ...query });
  return (await authenticatedFetch(`/rest/v1/${encodeURIComponent(table)}?${params.toString()}`, {
    method: "GET",
  })) as T[];
}

export async function invokeFunction<T = unknown>(
  name: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  return (await authenticatedFetch(`/functions/v1/${encodeURIComponent(name)}`, {
    method: "POST",
    body: JSON.stringify(payload),
  })) as T;
}

export async function getWalletSnapshot() {
  return rpc<WalletSnapshot>("get_my_wallet_snapshot");
}

export async function syncTaps(taps: number) {
  if (!Number.isInteger(taps) || taps < 1 || taps > 500) {
    throw new BackendError("Tap batches must contain between 1 and 500 taps.");
  }
  const key =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `tap-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  return invokeFunction<TapReceipt>("sync-taps", { taps, idempotencyKey: key });
}

export async function recordPlayHeartbeat() {
  return rpc<HeartbeatReceipt>("record_play_heartbeat");
}

export async function claimAutoMining() {
  return invokeFunction<{ status: string; fcAwarded: number; balance: number }>(
    "claim-auto-mining",
  );
}

export async function claimTaskOnServer(taskId: string, periodKey?: string) {
  const idempotencyKey =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `task-${Date.now()}-${Math.random().toString(36).slice(2)}-request`;
  return invokeFunction("claim-task", {
    taskId,
    ...(periodKey ? { periodKey } : {}),
    idempotencyKey,
  });
}

export async function purchaseBooster(itemId: string) {
  return invokeFunction<BoosterCheckout>("purchae--item", { kind: "booster", item_id: itemId });
}

export async function purchaseSquadUpgrade(itemId: string) {
  return invokeFunction<{ new_balance: number; mining_per_hour: number }>("purchae--item", {
    kind: "squad_upgrade",
    item_id: itemId,
  });
}

export async function claimReferralMilestones() {
  return rpc<{
    milestonesPaid: number;
    fcAwarded: number;
    ledgerEntryIds: number[];
    walletBalance: number;
    capReached: boolean;
  }>("claim_referral_milestones");
}

export async function canAccessReferralCentre() {
  return rpc<boolean>("can_access_referral_centre");
}

export async function submitEntry(payload: Record<string, unknown>) {
  return invokeFunction("submit-entry", payload);
}
