/**
 * Football Coin 2.0 startup coordinator.
 *
 * Authentication and wallet hydration are required gates. Profile, catalogue,
 * activity, referrals and missions are optional and can never hold the arena
 * behind a global loading screen.
 *
 * Important: a failed wallet request does NOT automatically invalidate a saved
 * session. Only a confirmed auth/session rejection may trigger a fresh Telegram
 * exchange; network, timeout, RLS and server errors are surfaced for retry.
 */
import {
  authenticateTelegram,
  clearBackendSession,
  getWalletSnapshot,
  hasBackendSession,
  type Row,
  type WalletSnapshot,
} from "../backend";
import type { StartupFailure, StartupResult } from "./contracts";
import { loadPlayerSnapshot } from "./player-repository";

const AUTH_REJECTIONS = new Set(["session_missing", "invalid_token", "token_expired", "session_not_found"]);

function failureFrom(error: unknown, stage: StartupFailure["stage"]): StartupFailure {
  const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const status = typeof value.status === "number" ? value.status : undefined;
  const code = typeof value.code === "string" ? value.code : undefined;
  const message = typeof value.message === "string"
    ? value.message
    : "Football Coin could not finish starting. Please retry.";
  return {
    stage,
    message,
    ...(code ? { code } : {}),
    ...(status ? { status } : {}),
    retryable: status === undefined || status === 0 || status === 408 || status >= 500,
  };
}

function isConfirmedSessionRejection(error: unknown) {
  const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const code = typeof value.code === "string" ? value.code.toLowerCase() : "";
  const message = typeof value.message === "string" ? value.message.toLowerCase() : "";
  return AUTH_REJECTIONS.has(code) ||
    (value.status === 401 && /(jwt|token|session|auth)/.test(message));
}

async function within<T>(promise: Promise<T>, ms: number, stage: StartupFailure["stage"]): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error(`Startup timed out during ${stage}. Check your connection and retry.`);
      Object.assign(error, { code: "startup_timeout", status: 408 });
      reject(error);
    }, ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function acquireWallet(): Promise<{ wallet: WalletSnapshot; profile: Row | null }> {
  if (hasBackendSession()) {
    try {
      const wallet = await within(getWalletSnapshot(), 12_000, "wallet");
      return { wallet, profile: null };
    } catch (error) {
      if (!isConfirmedSessionRejection(error)) throw error;
      clearBackendSession();
    }
  }

  const auth = await within(authenticateTelegram(), 18_000, "authenticating");
  const wallet = auth.wallet ?? await within(getWalletSnapshot(), 12_000, "wallet");
  return { wallet, profile: auth.profile ?? null };
}

export async function startFootballCoin(): Promise<StartupResult> {
  try {
    const { wallet, profile } = await acquireWallet();
    const player = await within(loadPlayerSnapshot(), 14_000, "player-data")
      .catch(() => null);

    return {
      ok: true,
      wallet,
      profile: player?.profile ?? profile,
      player: player ?? {
        profile: profile,
        activity: [], dailyStats: [], purchases: [], inventory: [],
        activeBoosters: [], boosterCatalog: [], boosterBenefits: [],
        referrals: [], missions: [], failedReads: ["player-data"],
      },
    };
  } catch (error) {
    const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
    const operation = typeof value.operation === "string" ? value.operation.toLowerCase() : "";
    const stage: StartupFailure["stage"] = operation.includes("telegram") || operation.includes("auth")
      ? "authenticating"
      : "wallet";
    return { ok: false, stage, failure: failureFrom(error, stage) };
  }
}
