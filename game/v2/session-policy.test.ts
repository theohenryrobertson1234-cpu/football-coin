import { describe, expect, it } from "vitest";
import { isConfirmedSessionRejection } from "./session-policy";

describe("isConfirmedSessionRejection", () => {
  it("retries Telegram auth for explicit invalid-session responses", () => {
    expect(isConfirmedSessionRejection({ status: 401, message: "JWT expired" })).toBe(true);
    expect(isConfirmedSessionRejection({ code: "session_missing" })).toBe(true);
  });

  it("does not discard a session for network, timeout, RLS or server failures", () => {
    expect(isConfirmedSessionRejection({ status: 0, message: "Failed to fetch" })).toBe(false);
    expect(isConfirmedSessionRejection({ status: 408, code: "request_timeout" })).toBe(false);
    expect(isConfirmedSessionRejection({ status: 403, message: "row-level security policy" })).toBe(false);
    expect(isConfirmedSessionRejection({ status: 500, message: "Internal server error" })).toBe(false);
  });
});
