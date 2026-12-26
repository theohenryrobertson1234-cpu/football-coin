import { redactDiagnostic, reportInitializationDiagnostic } from "./diagnostics";

/**
 * Football Coin's browser-safe Supabase gateway.
 *
 * Only the public publishable/anon key belongs in the frontend. Never put a
 * service-role key, database password, Telegram bot token, or webhook secret in VITE_* config.
 * This module never writes server-owned economy tables: it only reads rows (RLS applies)
 * and calls the deployed RPCs / edge functions that own every balance change.
 */
const PROJECT_URL = (
  import.meta.env["VITE_SUPABASE_URL"] || "https://tqujrbfbnnzxnyndfpow.supabase.co"
).replace(/\/$/, "");
const PUBLIC_KEY: string =
  import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
  import.meta.env["VITE_SUPABASE_ANON_KEY"] ||
  "sb_publishable_GliVj1_sdKuz4O4ioVopxw_ScULLmUu";

const SESSION_KEY = "football-coin.supabase-session.v1";

export type Row = Record<string, unknown>;

export type SupabaseSession = {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  expires_in?: number;
  token_type?: string;
};

export type WalletEnergy = {
  current?: number;
  maximum?: number;
  regenIntervalSeconds?: number;
  updatedAt?: string;
  [key: string]: unknown;
};

export type WalletSnapshot = {
  playerId: string;
  balances: { fc: number; xp: number; ep: number };
  progression: { level: number; rank: string; xpToNext: number | null };
  activeBoosters: unknown[];
  energy?: WalletEnergy;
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

export type BoosterCheckout = {
  checkoutId?: string;
  status: "pending";
  provider: string;
  checkoutUrl?: string;
  invoice_url?: string;
  purchase_id?: string;
  serverTime?: string;
};

export type ReferralClaimReceipt = {
  milestonesPaid: number;
  fcAwarded: number;
  ledgerEntryIds?: number[];
  walletBalance: number;
  capReached: boolean;
};

type TelegramWebApp = {
  initData?: string;
  initDataUnsafe?: {
    user?: { username?: string; first_name?: string; last_name?: string };
    start_param?: string;
  };
  ready?: () => void;
  expand?: () => void;
  openInvoice?: (url: string, callback?: (status: string) => void) => void;
  openLink?: (url: string) => void;
  openTelegramLink?: (url: string) => void;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export class BackendError extends Error {
  status: number;
  code: string | undefined;
  operation?: string;
  endpoint?: string;
  kind?: string;
  constructor(message: string, status = 0, code?: string) {
    super(message);
    this.name = "BackendError";
    this.status = status;
    this.code = code;
  }
}

export function isBackendConfigured() {
  return Boolean(PUBLIC_KEY);
}

export function hasBackendSession() {
  return Boolean(memorySession ?? readSession());
}

function diagnosticOperation(endpoint: string) {
  if (endpoint.includes("telegram-auth")) return "Telegram authentication exchange";
  if (endpoint.includes("/auth/v1/token")) return "Session refresh";
  if (endpoint.includes("get_my_wallet_snapshot")) return "get_my_wallet_snapshot RPC";
  return `Player-data loading: ${endpoint.split("/").pop() ?? "unknown endpoint"}`;
}

let diagnosticSessionSecrets: string[] = [];

function protectMessage(message: string) {
  // Exact known values supplement pattern redaction; no request is logged.
  return redactDiagnostic(message, [...diagnosticSessionSecrets, PUBLIC_KEY, memorySession?.access_token ?? "",
    memorySession?.refresh_token ?? "", getTelegramWebApp()?.initData ?? ""]);
}

function contextualError(error: unknown, operation: string, endpoint?: string, status = 0): BackendError {
  const record = error && typeof error === "object" ? error as Record<string, unknown> : {};
  // DOMException and cross-realm WebView errors need not be instanceof Error.
  const message = typeof record["message"] === "string" ? record["message"] : typeof error === "string" ? error : String(error);
  const next = new BackendError(protectMessage(message), status);
  next.name = typeof record["name"] === "string" ? record["name"] : "UnknownError";
  next.operation = operation;
  next.endpoint = endpoint;
  return next;
}

async function fetchJsonWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = 12000,
): Promise<{ response: Response; body: unknown }> {
  const endpoint = String(input).split("?")[0];
  const operation = diagnosticOperation(endpoint);
  const controller = new AbortController();
  let timedOut = false;
  let timer: number | undefined;

  // Race the whole request (including response-body reading) against an
  // independent timer. AbortController is best-effort; the Promise race is
  // what guarantees this operation settles even in a WebView that ignores abort.
  const request = (async () => {
    const response = await fetch(input, { ...init, signal: controller.signal });
    const text = await response.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch (error) {
        if (!response.ok) {
          body = { message: text || response.statusText };
        } else {
          throw contextualError(error, `${operation}: response parsing`, endpoint, response.status);
        }
      }
    }
    return { response, body };
  })();

  const deadline = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
      const failure = new BackendError(
        `Request did not complete within ${timeoutMs / 1000} seconds.`,
        408,
        "request_timeout",
      );
      failure.operation = operation;
      failure.endpoint = endpoint;
      failure.kind = `Request timed out after ${timeoutMs / 1000} seconds`;
      reject(failure);
    }, timeoutMs);
  });

  try {
    return await Promise.race([request, deadline]);
  } catch (error) {
    if (error instanceof BackendError) throw error;
    const failure = contextualError(error, operation, endpoint);
    failure.kind = timedOut
      ? `Request timed out after ${timeoutMs / 1000} seconds`
      : "Network/request failure";
    throw failure;
  } finally {
    if (timer !== undefined) window.clearTimeout(timer);
    controller.abort();
  }
}

function publicHeaders(extra: Record<string, string> = {}) {
  if (!PUBLIC_KEY) {
    throw new BackendError(
      "Football Coin is temporarily unavailable. Please try again shortly.",
    );
  }
  return { apikey: PUBLIC_KEY, "Content-Type": "application/json", ...extra };
}

/** 16..128 chars, unique per new request. Reuse only when retrying the same request. */
export function newIdempotencyKey(prefix = "fc") {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${id}`.slice(0, 128);
}

function errorMessage(body: unknown, fallback: string) {
  const record = body && typeof body === "object" ? (body as Row) : {};
  const nested = record["error"] && typeof record["error"] === "object" ? record["error"] as Row : {};
  const value = record["message"] ?? nested["message"] ?? record["error"] ?? record["msg"] ?? record["error_description"];
  return protectMessage(typeof value === "string" && value ? value : fallback);
}
function responseError(body: unknown, response: Response, endpoint: string, operation = diagnosticOperation(endpoint)) {
  const record = body && typeof body === "object" ? body as Row : {};
  const nested = record["error"] && typeof record["error"] === "object" ? record["error"] as Row : {};
  const code = record["code"] ?? nested["code"] ?? record["error_code"];
  const name = record["name"] ?? nested["name"];
  const failure = new BackendError(errorMessage(body, response.statusText || "HTTP request failed without an error message."),
    response.status, typeof code === "string" ? protectMessage(code) : undefined);
  if (typeof name === "string") failure.name = protectMessage(name);
  failure.endpoint = endpoint.split("?")[0];
  failure.operation = operation;
  return failure;
}

function readSession(): SupabaseSession | null {
  if (typeof window === "undefined") return null;
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(SESSION_KEY);
  } catch (error) {
    reportInitializationDiagnostic(contextualError(error, "Session storage read"), "Session storage read");
    return memorySession;
  }
  if (!raw) return null;

  try {
    const value = JSON.parse(raw) as Partial<SupabaseSession>;
    if (
      typeof value.access_token !== "string" || !value.access_token ||
      typeof value.refresh_token !== "string" || !value.refresh_token
    ) {
      throw new Error("Stored session is missing a valid access token or refresh token.");
    }
    if (value.expires_at !== undefined && typeof value.expires_at !== "number") {
      throw new Error("Stored session has an invalid expiry timestamp.");
    }
    diagnosticSessionSecrets = [value.access_token, value.refresh_token, ...diagnosticSessionSecrets].slice(0, 4);
    return value as SupabaseSession;
  } catch (error) {
    reportInitializationDiagnostic(contextualError(error, "Session parsing/storage read"), "Session parsing/storage read");
    try { window.localStorage.removeItem(SESSION_KEY); } catch { /* storage may be unavailable */ }
    return null;
  }
}

function normaliseSession(value: unknown): SupabaseSession | null {
  if (!value || typeof value !== "object") return null;
  const body = value as Row;
  const access = body["access_token"];
  const refresh = body["refresh_token"];
  if (typeof access !== "string" || !access || typeof refresh !== "string" || !refresh) return null;

  diagnosticSessionSecrets = [access, refresh, ...diagnosticSessionSecrets].slice(0, 4);
  const expiresIn = typeof body["expires_in"] === "number" && Number.isFinite(body["expires_in"])
    ? body["expires_in"] : 3600;
  const expiresAt = typeof body["expires_at"] === "number" && Number.isFinite(body["expires_at"])
    ? body["expires_at"] : Math.floor(Date.now() / 1000) + expiresIn;

  return {
    access_token: access,
    refresh_token: refresh,
    expires_in: expiresIn,
    expires_at: expiresAt,
    token_type: typeof body["token_type"] === "string" ? body["token_type"] : "bearer",
  };
}

function saveSession(session: SupabaseSession) {
  // Keep a usable in-memory session even when Telegram's WebView blocks storage.
  memorySession = session;
  diagnosticSessionSecrets = [session.access_token, session.refresh_token, ...diagnosticSessionSecrets].slice(0, 4);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch (error) {
    reportInitializationDiagnostic(contextualError(error, "Session storage write"), "Session storage write");
  }
}

let memorySession: SupabaseSession | null = null;
let refreshInFlight: Promise<SupabaseSession> | null = null;

export function clearBackendSession() {
  memorySession = null;
  refreshInFlight = null;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch (error) {
      reportInitializationDiagnostic(contextualError(error, "Session storage clear"), "Session storage clear");
    }
  }
}

async function refreshSession(current: SupabaseSession): Promise<SupabaseSession> {
  if (refreshInFlight) return refreshInFlight;

  const refreshRequest = (async () => {
    const endpoint = `${PROJECT_URL}/auth/v1/token?grant_type=refresh_token`;
    const { response, body } = await fetchJsonWithTimeout(endpoint, {
      method: "POST",
      headers: publicHeaders(),
      body: JSON.stringify({ refresh_token: current.refresh_token }),
    });

    if (!response.ok) {
      const failure = responseError(body, response, endpoint, "Session refresh");
      if (response.status === 400 || response.status === 401) clearBackendSession();
      throw failure;
    }

    const next = normaliseSession(body);
    if (!next) {
      clearBackendSession();
      const failure = contextualError(
        new Error("Supabase refresh response did not contain both access_token and refresh_token."),
        "Session parsing: refresh response",
        endpoint,
        response.status,
      );
      throw failure;
    }

    saveSession(next);
    return next;
  })();

  refreshInFlight = refreshRequest;
  try {
    return await refreshRequest;
  } finally {
    if (refreshInFlight === refreshRequest) refreshInFlight = null;
  }
}

async function getSession(): Promise<SupabaseSession> {
  const session = memorySession ?? readSession();
  if (!session) {
    const failure = new BackendError("No saved Football Coin session is available.", 401, "session_missing");
    failure.operation = "Session restoration";
    throw failure;
  }

  const expiresAt = session.expires_at;
  const expiresSoon = typeof expiresAt === "number" &&
    expiresAt - Math.floor(Date.now() / 1000) <= 60;
  if (expiresSoon) return refreshSession(session);
  return session;
}

async function authenticatedFetch(
  path: string,
  init: RequestInit = {},
  alreadyRetried = false,
): Promise<unknown> {
  let session: SupabaseSession;
  try {
    session = await getSession();
  } catch (error) {
    if (error instanceof BackendError && !error.operation) {
      error.operation = "Session restoration";
      error.endpoint = `${PROJECT_URL}${path.split("?")[0]}`;
    }
    throw error;
  }

  const endpoint = `${PROJECT_URL}${path}`;
  const { response, body } = await fetchJsonWithTimeout(endpoint, {
    ...init,
    headers: publicHeaders({
      Authorization: `Bearer ${session.access_token}`,
      ...(init.headers as Record<string, string> | undefined),
    }),
  });

  if (response.status === 401 && !alreadyRetried) {
    const renewed = await refreshSession(session);
    // Use the newly rotated access token exactly once; never loop indefinitely.
    return authenticatedFetch(path, {
      ...init,
      headers: {
        ...(init.headers as Record<string, string> | undefined),
        Authorization: `Bearer ${renewed.access_token}`,
      },
    }, true);
  }
  if (!response.ok) throw responseError(body, response, endpoint);
  return body;
}

export function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === "undefined") return null;
  return window.Telegram?.WebApp ?? null;
}

/** True only when Telegram supplied signed launch data. */
export function isTelegramLaunch() {
  return Boolean(getTelegramWebApp()?.initData);
}

export function getTelegramStartParam(): string | null {
  if (typeof window === "undefined") return null;
  const value =
    getTelegramWebApp()?.initDataUnsafe?.start_param ??
    new URLSearchParams(window.location.search).get("tgWebAppStartParam");
  return typeof value === "string" && value.length ? value : null;
}

export function referralCodeFromStartParam(startParam: string | null) {
  if (!startParam?.startsWith("ref_")) return undefined;
  const code = startParam.slice(4).trim();
  return code.length ? code : undefined;
}

/** Wait for Telegram's signed launch payload; never use initDataUnsafe as proof. */
/** Wait for Telegram's signed launch payload; never use initDataUnsafe as proof. */
async function waitForTelegramLaunch(timeoutMs = 8000): Promise<TelegramWebApp | null> {
  if (typeof window === "undefined") return null;
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const app = getTelegramWebApp();
    if (app) {
      try { app.ready?.(); app.expand?.(); } catch { /* Telegram UI hints are non-critical */ }
      if (typeof app.initData === "string" && app.initData.length > 0) return app;
    }
    // Some WebViews expose launch data on the hash/query before WebApp.initData is set.
    try {
      const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
      const fromHash = new URLSearchParams(hash).get("tgWebAppData");
      const fromQuery = new URLSearchParams(window.location.search).get("tgWebAppData");
      const raw = fromHash || fromQuery;
      if (raw && app) {
        const decoded = decodeURIComponent(raw);
        if (decoded.length > 0) {
          try {
            Object.defineProperty(app, "initData", { value: decoded, configurable: true });
          } catch {
            (app as { initData?: string }).initData = decoded;
          }
          if (typeof app.initData === "string" && app.initData.length > 0) return app;
        }
      }
    } catch { /* non-critical */ }
    await new Promise<void>((resolve) => window.setTimeout(resolve, 100));
  }
  return getTelegramWebApp();
}

export async function authenticateTelegram(extra: { favorite_player?: string } = {}): Promise<{
  session: SupabaseSession;
  profile: Row;
  wallet: WalletSnapshot | null;
  isNew: boolean;
}> {
  const app = await waitForTelegramLaunch();
  if (!app) {
    const failure = new BackendError(
      "Telegram's Mini App SDK did not load. Reopen Football Coin from @FootballCoingamebot.",
      401,
      "telegram_sdk_unavailable",
    );
    failure.operation = "Telegram SDK initialization";
    throw failure;
  }

  const initData = app.initData;
  if (typeof initData !== "string" || initData.length === 0) {
    const failure = new BackendError(
      "Telegram did not provide signed launch data. Reopen the game using the bot's Play button inside Telegram.",
      401,
      "missing_init_data",
    );
    failure.operation = "Telegram initData acquisition";
    throw failure;
  }

  const referralCode = referralCodeFromStartParam(getTelegramStartParam());
  const username = app.initDataUnsafe?.user?.username || undefined;
  const endpoint = `${PROJECT_URL}/functions/v1/telegram-auth`;
  const { response, body } = await fetchJsonWithTimeout(endpoint, {
    method: "POST",
    // Legacy anon JWTs satisfy verify_jwt; publishable keys must never be sent as Bearer.
    headers: publicHeaders(PUBLIC_KEY.startsWith("eyJ") ? { Authorization: `Bearer ${PUBLIC_KEY}` } : {}),
    body: JSON.stringify({
      init_data: initData,
      ...(username ? { username } : {}),
      ...(extra.favorite_player ? { favorite_player: extra.favorite_player } : {}),
      ...(referralCode ? { referral_code: referralCode } : {}),
    }),
  });

  if (!response.ok) throw responseError(body, response, endpoint, "Telegram authentication exchange");

  const authBody = body && typeof body === "object" ? body as Row : {};
  const session = normaliseSession(authBody["session"]);
  if (!session) {
    throw contextualError(
      new Error("The Telegram authentication function returned no valid Supabase session."),
      "Session parsing: telegram-auth response",
      endpoint,
      response.status,
    );
  }

  saveSession(session);
  const profile = authBody["profile"] && typeof authBody["profile"] === "object"
    ? authBody["profile"] as Row : {};
  const walletPayload = authBody["wallet"] && typeof authBody["wallet"] === "object"
    ? authBody["wallet"] as Row : undefined;
  const walletSnapshot = walletPayload?.["balances"] && walletPayload?.["progression"]
    ? walletPayload as unknown as WalletSnapshot : null;

  return {
    session,
    profile,
    wallet: walletSnapshot,
    isNew: authBody["is_new"] === true,
  };
}

export async function rpc<T = unknown>(name: string, args: Row = {}): Promise<T> {
  return (await authenticatedFetch(`/rest/v1/rpc/${encodeURIComponent(name)}`, {
    method: "POST",
    body: JSON.stringify(args),
  })) as T;
}

/** Public catalogue reads use the publishable key and the table's public-read RLS policies. */
export async function selectPublicRows<T = Row>(
  table: string,
  query: Record<string, string> = {},
): Promise<T[]> {
  const params = new URLSearchParams({ select: "*", ...query });
  const { response, body } = await fetchJsonWithTimeout(
    PROJECT_URL + "/rest/v1/" + encodeURIComponent(table) + "?" + params.toString(),
    { method: "GET", headers: publicHeaders() },
  );
  if (!response.ok) throw new BackendError("We couldn't load the latest game catalogue.", response.status);
  return (Array.isArray(body) ? body : []) as T[];
}
/** Read-only PostgREST select. RLS decides which rows the player may see. */
export async function selectRows<T = Row>(
  table: string,
  query: Record<string, string> = {},
): Promise<T[]> {
  const params = new URLSearchParams({ select: "*", ...query });
  const result = await authenticatedFetch(
    `/rest/v1/${encodeURIComponent(table)}?${params.toString()}`,
    {
      method: "GET",
    },
  );
  return (Array.isArray(result) ? result : []) as T[];
}

export async function invokeFunction<T = unknown>(name: string, payload: Row = {}): Promise<T> {
  return (await authenticatedFetch(`/functions/v1/${encodeURIComponent(name)}`, {
    method: "POST",
    body: JSON.stringify(payload),
  })) as T;
}

export type PaystackInitialization = {
  authorization_url: string;
  reference: string;
  amount_kobo: number;
  currency: "NGN";
};

export type PaystackVerification = {
  status: "paid" | "pending" | "failed" | "cancelled";
  message?: string;
};

export const initializePaystackPayment = (boosterId: string, email: string) =>
  invokeFunction<PaystackInitialization>("initialize-paystack-payment", {
    booster_id: boosterId,
    email: email.trim(),
  });

export const verifyPaystackPayment = (reference: string) =>
  invokeFunction<PaystackVerification>("verify-paystack-payment", { reference });


export const getWalletSnapshot = () => rpc<WalletSnapshot>("get_my_wallet_snapshot");

/** Pass the same idempotencyKey only when retrying the same batch. */
export async function syncTaps(taps: number, idempotencyKey: string) {
  if (!Number.isInteger(taps) || taps < 1 || taps > 500) {
    throw new BackendError("Tap batches must contain between 1 and 500 taps.");
  }
  if (idempotencyKey.length < 16 || idempotencyKey.length > 128) {
    throw new BackendError("Invalid tap batch key.");
  }
  return invokeFunction<TapReceipt>("sync-taps", { taps, idempotencyKey });
}


export const claimAutoMining = () => invokeFunction<Row>("claim-auto-mining", {});

export const getMyMissions = () => rpc<Array<{
  missionId: string; title: string; description?: string; progress: number;
  target: number; rewardEp: number; rewardXp: number; claimed: boolean;
}>>("get_my_missions");

export const claimMissionOnServer = (missionId: string) =>
  rpc<Row>("claim_mission", {
    p_mission_id: missionId,
    p_idempotency_key: newIdempotencyKey("mission"),
  });


export async function claimTaskOnServer(taskId: string, periodKey?: string, proof?: string) {
  return invokeFunction<Row>("claim-task", {
    taskId,
    ...(periodKey ? { periodKey } : {}),
    ...(proof ? { proof } : {}),
    idempotencyKey: newIdempotencyKey("task"),
  });
}

// Exact deployed slug, including its typo.
const PURCHASE_FN = "purchae--item";

export const purchaseBooster = (itemId: string) =>
  invokeFunction<BoosterCheckout>(PURCHASE_FN, { kind: "booster", item_id: itemId });

export const purchaseSquadUpgrade = (itemId: string) =>
  invokeFunction<{ new_balance: number; mining_per_hour: number }>(PURCHASE_FN, {
    kind: "squad_upgrade",
    item_id: itemId,
  });

export const claimReferralMilestones = () => rpc<ReferralClaimReceipt>("claim_referral_milestones");

export const canAccessReferralCentre = () => rpc<boolean>("can_access_referral_centre");

export type ReferralCashoutReceipt = {
  status: "pending";
  requestId: string;
  milestoneNumber: number;
  amountNgn: number;
};

export const requestReferralCashout = (bankName: string, accountNumber: string, accountName: string) =>
  rpc<ReferralCashoutReceipt>("request_referral_cashout", {
    p_bank_name: bankName,
    p_account_number: accountNumber,
    p_account_name: accountName,
  });

export type EntryPayload =
  | { type: "prediction"; match_id: string; pick: "home" | "draw" | "away"; stake: number }
  | { type: "tournament"; tournament_id: string };

export const submitEntry = (payload: EntryPayload) => invokeFunction<Row>("submit-entry", payload);

/**
 * Opens a Telegram Stars invoice. Resolves with Telegram's status ("paid", "cancelled",
 * "failed", "pending") or "external" when opened outside Telegram. A "paid" status is
 * NOT fulfilment: the server webhook must confirm before inventory changes.
 */
export function openInvoice(url: string): Promise<string> {
  const app = getTelegramWebApp();
  return new Promise((resolve) => {
    if (app?.openInvoice) {
      app.openInvoice(url, (status) => resolve(status));
      return;
    }
    if (/^https:\/\//i.test(url)) {
      if (app?.openTelegramLink && /^https:\/\/t\.me\//i.test(url)) app.openTelegramLink(url);
      else if (app?.openLink) app.openLink(url);
      else window.open(url, "_blank", "noopener,noreferrer");
      resolve("external");
    } else resolve("failed");
  });
}

/** Defensive readers for rows whose exact column names vary. */
export function pick<T = unknown>(row: Row | null | undefined, ...keys: string[]): T | undefined {
  if (!row) return undefined;
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && value !== "") return value as T;
  }
  return undefined;
}
export function pickNumber(row: Row | null | undefined, ...keys: string[]) {
  const value = pick(row, ...keys);
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
}
