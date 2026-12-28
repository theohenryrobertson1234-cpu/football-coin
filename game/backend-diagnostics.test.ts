import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type InitializationDiagnostic } from "./diagnostics";

beforeEach(() => { vi.resetModules(); localStorage.clear(); });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); delete window.Telegram; });
async function gateway() {
  window.Telegram = { WebApp: { initData: "signed-private-launch" } };
  return import("./backend");
}
describe("gateway diagnostic boundaries", () => {
  it("keeps HTTP auth errors instead of substituting friendly text", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ message: "invalid initData hash", code: "invalid_init_data", name: "AuthError" }), { status: 401 })));
    const backend = await gateway();
    await expect(backend.authenticateTelegram()).rejects.toMatchObject({ name: "AuthError", message: "invalid initData hash", status: 401, code: "invalid_init_data", operation: "Telegram authentication exchange" });
  });
  it("keeps the actual network error rather than calling it a timeout", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    const backend = await gateway();
    await expect(backend.authenticateTelegram()).rejects.toMatchObject({ name: "TypeError", message: "Failed to fetch", status: 0, kind: "Network/request failure" });
  });
  it("identifies an actual aborted timeout without inventing an HTTP response", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(new DOMException("The operation was aborted.", "AbortError")));
    })));
    const backend = await gateway();
    const check = expect(backend.authenticateTelegram()).rejects.toMatchObject({ name: "BackendError", message: "Request did not complete within 12 seconds.", status: 408, code: "request_timeout", kind: "Request timed out after 12 seconds", operation: "Telegram authentication exchange" });
    await vi.advanceTimersByTimeAsync(12001);
    await check;
  });
  it("identifies malformed successful auth JSON as response parsing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("not JSON", { status: 200 })));
    const backend = await gateway();
    await expect(backend.authenticateTelegram()).rejects.toMatchObject({ name: "SyntaxError", status: 200, operation: "Telegram authentication exchange: response parsing" });
  });
  it("reports stored session parsing failures and retains Telegram fallback", async () => {
    const backend = await gateway();
    const diagnostics: InitializationDiagnostic[] = [];
    // Backend and subscription must use the same reset module instance.
    const { subscribeInitializationDiagnostics: subscribe } = await import("./diagnostics");
    const off = subscribe(item => diagnostics.push(item));
    localStorage.setItem("football-coin.supabase-session.v1", "invalid JSON");
    expect(backend.hasBackendSession()).toBe(false);
    expect(diagnostics[0]).toMatchObject({ name: "SyntaxError", operation: "Session parsing/storage read" });
    off();
  });
  it("reports storage exceptions without losing the existing in-memory session", async () => {
    const backend = await gateway();
    const diagnostics: InitializationDiagnostic[] = [];
    const { subscribeInitializationDiagnostics: subscribe } = await import("./diagnostics");
    const off = subscribe(item => diagnostics.push(item));
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ session: { access_token: "fake-access", refresh_token: "fake-refresh" } }), { status: 200 })));
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Storage is denied", "SecurityError"); });
    await backend.authenticateTelegram();
    expect(backend.hasBackendSession()).toBe(true);
    expect(diagnostics[0]).toMatchObject({ name: "SecurityError", message: "Storage is denied", operation: "Session storage write" });
    setItem.mockRestore(); off();
  });
  it("times out even when the WebView fetch ignores AbortController", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => { /* deliberately never settles */ })));
    const backend = await gateway();
    const check = expect(backend.authenticateTelegram()).rejects.toMatchObject({
      name: "BackendError",
      message: "Request did not complete within 12 seconds.",
      status: 408,
      code: "request_timeout",
      kind: "Request timed out after 12 seconds",
      operation: "Telegram authentication exchange",
    });
    await vi.advanceTimersByTimeAsync(12001);
    await check;
  });

});
