import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { GameProvider } from "../game/state";
import { InitializationDiagnostics } from "../components/game/InitializationDiagnostics";

vi.mock("../game/backend", () => ({
  authenticateTelegram: vi.fn(), hasBackendSession: vi.fn(() => false),
  selectPublicRows: vi.fn(async () => []), selectRows: vi.fn(async () => []),
  getMyMissions: vi.fn(async () => []), getWalletSnapshot: vi.fn(),
  claimAutoMining: vi.fn(), claimTaskOnServer: vi.fn(), claimMissionOnServer: vi.fn(),
  newIdempotencyKey: vi.fn(), syncTaps: vi.fn(), pick: vi.fn(), pickNumber: vi.fn(),
}));
import { authenticateTelegram, getWalletSnapshot, selectRows } from "../game/backend";
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const mount = () => render(<GameProvider><InitializationDiagnostics /></GameProvider>);

describe("initialization diagnostic screen", () => {
  it("shows original auth failure, redacts secrets and retries", async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    const error = Object.assign(new Error('JWT verification failed access_token="do-not-show"'), { status: 401, code: "invalid_jwt", operation: "Telegram authentication exchange" });
    vi.mocked(authenticateTelegram).mockRejectedValue(error);
    mount();
    await screen.findByRole("alert", { name: "Player initialization error" });
    expect(screen.getByText(/Message: JWT verification failed/)).toHaveTextContent("Backend code: invalid_jwt");
    expect(screen.getByRole("alert").textContent).not.toContain("do-not-show");
    const before = vi.mocked(authenticateTelegram).mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /^Retry$/ }));
    await waitFor(() => expect(vi.mocked(authenticateTelegram).mock.calls.length).toBeGreaterThan(before));
    const writeText = vi.fn(async (_text: string) => {});
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    fireEvent.click(screen.getByRole("button", { name: "Copy error details" }));
    await screen.findByText("Error details copied.");
    expect(writeText.mock.calls[0]?.[0]).not.toContain("do-not-show");
  });
  it("shows the separate wallet RPC failure after auth succeeds", async () => {
    vi.mocked(authenticateTelegram).mockResolvedValue({ session: { access_token: "test", refresh_token: "test" }, profile: {}, wallet: null, isNew: false });
    vi.mocked(getWalletSnapshot).mockRejectedValue(Object.assign(new Error("permission denied for function get_my_wallet_snapshot"), { operation: "get_my_wallet_snapshot RPC", status: 403, code: "42501" }));
    mount();
    await screen.findByRole("alert", { name: "Player initialization error" });
    expect(screen.getByRole("alert")).toHaveTextContent("Operation: get_my_wallet_snapshot RPC");
    expect(screen.getByRole("alert")).toHaveTextContent("HTTP status: 403");
  });
  it("surfaces rejected player-data reads instead of swallowing them", async () => {
    vi.mocked(authenticateTelegram).mockResolvedValue({ session: { access_token: "test", refresh_token: "test" }, profile: {}, wallet: { balances: { fc: 0, xp: 0, ep: 0 }, progression: { level: 1, rank: "Rookie", xpToNext: 600 } } as never, isNew: false });
    vi.mocked(selectRows).mockImplementation(async (table) => {
      if (table === "profiles") throw Object.assign(new Error("relation profiles does not exist"), { status: 404, code: "42P01" });
      return [];
    });
    mount();
    await screen.findByRole("alert", { name: "Player initialization error" });
    expect(screen.getByRole("alert")).toHaveTextContent("Player-data loading: profiles");
    expect(screen.getByRole("alert")).toHaveTextContent("relation profiles does not exist");
  });
});
