/** Only authentication-specific failures should discard a stored session. */
export function isConfirmedSessionRejection(error: unknown): boolean {
  const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const code = typeof value.code === "string" ? value.code.toLowerCase() : "";
  const message = typeof value.message === "string" ? value.message.toLowerCase() : "";
  const knownCodes = new Set([
    "session_missing",
    "invalid_token",
    "token_expired",
    "session_not_found",
    "refresh_token_not_found",
    "invalid_refresh_token",
    "refresh_token_already_used",
  ]);

  // Supabase commonly reports an invalid/missing refresh token as HTTP 400,
  // not 401. Only retry Telegram auth when the response clearly identifies
  // a token/session rejection; unrelated 400s must not discard a good session.
  const refreshTokenRejected =
    /(refresh.?token|token|session).*(invalid|expired|missing|revoked|not found|already used)/.test(message) ||
    /(invalid|expired|missing|revoked|not found|already used).*(refresh.?token|token|session)/.test(message);

  return knownCodes.has(code) ||
    ((value.status === 400 || value.status === 401) &&
      (/(jwt|token|session|auth)/.test(message) || refreshTokenRejected));
}
