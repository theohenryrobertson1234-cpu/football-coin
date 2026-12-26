import { describe, expect, it } from "vitest";
import { formatInitializationDiagnostics, initializationDiagnostic, redactDiagnostic } from "./diagnostics";

describe("temporary player initialization diagnostics", () => {
  it("preserves the exact error message, name, status, code and failing endpoint", () => {
    const error = Object.assign(new Error("relation public.profiles does not exist"), {
      name: "PostgrestError", status: 404, code: "42P01",
      operation: "Player-data loading", endpoint: "https://example.test/rest/v1/profiles?select=*",
    });
    expect(initializationDiagnostic(error, "fallback")).toEqual({
      name: "PostgrestError", message: "relation public.profiles does not exist",
      status: 404, code: "42P01", operation: "Player-data loading",
      endpoint: "https://example.test/rest/v1/profiles",
    });
  });
  it("does not invent an HTTP status for a network failure", () => {
    const error = Object.assign(new TypeError("Failed to fetch"), { status: 0, kind: "Network/request failure" });
    const result = initializationDiagnostic(error, "Telegram authentication exchange");
    expect(result.name).toBe("TypeError");
    expect(result.message).toBe("Failed to fetch");
    expect(result.status).toBeUndefined();
    expect(result.kind).toBe("Network/request failure");
  });
  it("redacts known raw and encoded launch data, keys and opaque tokens", () => {
    const launch = "user=private&hash=abcdef";
    const result = redactDiagnostic(`Error ${launch} ${encodeURIComponent(launch)} opaque-session sb_secret_private`, [launch, "opaque-session"]);
    expect(result).not.toContain("user=");
    expect(result).not.toContain("private");
    expect(result).not.toContain("opaque-session");
  });
  it("redacts headers, JWTs, named secrets, passwords and Telegram bot tokens", () => {
    const message = 'Authorization: Bearer secret123 access_token="opaque-access" refresh_token=opaque-refresh password: p455 apikey: opaque-key init_data="private launch data" eyJtest.payload.signature 123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const result = redactDiagnostic(message);
    for (const secret of ["secret123", "opaque-access", "opaque-refresh", "p455", "opaque-key", "private launch data", "eyJtest.payload.signature", "123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ"]) {
      expect(result).not.toContain(secret);
    }
  });
  it("keeps separate operations readable in copied details", () => {
    const text = formatInitializationDiagnostics([
      initializationDiagnostic(new SyntaxError("Unexpected token"), "Session parsing/storage read"),
      initializationDiagnostic(Object.assign(new Error("permission denied"), { status: 403, code: "42501" }), "get_my_wallet_snapshot RPC"),
    ]);
    expect(text).toContain("Name: SyntaxError\nMessage: Unexpected token");
    expect(text).toContain("Operation: get_my_wallet_snapshot RPC");
    expect(text).toContain("HTTP status: 403\nBackend code: 42501");
  });
});
