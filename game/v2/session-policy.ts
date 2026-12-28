/** Only authentication-specific failures should discard a stored session. */
export function isConfirmedSessionRejection(error: unknown): boolean {
  const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const code = typeof value.code === "string" ? value.code.toLowerCase() : "";
  const message = typeof value.message === "string" ? value.message.toLowerCase() : "";
  const knownCodes = new Set(["session_missing", "invalid_token", "token_expired", "session_not_found"]);
  return knownCodes.has(code) ||
    (value.status === 401 && /(jwt|token|session|auth)/.test(message));
}
