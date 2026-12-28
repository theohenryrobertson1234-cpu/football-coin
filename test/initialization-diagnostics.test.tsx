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
vi.mock("../game/v2", () => ({
  startFootballCoin: vi.fn(),
  validateWalletSnapshot: (wallet: unknown) => wallet,
}));
import { startFootballCoin } from "../game/v2";
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const mount = () => render(<GameProvider><InitializationDiagnostics /></GameProvider>);
const wallet = {
  playerId: "player-1",
  balances: { fc: 0, xp: 0, ep: 0 },
  progression: { level: 1, rank: "Rookie", xpToNext: 600 },
  activeBoosters: [],
  serverTime: new Date().toISOString(),
  version: 1,
};
const emptyPlayer = {
  profile: null, activity: [], dailyStats: [], purchases: [], inventory: [],
  activeBoosters: [], boosterCatalog: [], boosterBenefits: [], referrals: [],
  missions: [], failedReads: [],
};

describe("initialization diagnostic screen", () => {
  it("shows the startup failure, redacts secrets and retries", async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    vi.mocked(startFootballCoin).mockResolvedValue({
      ok: false,
      stage: "authenticating",
      failure: {
        stage: "authenticating",
        message: 'JWT verification failed access_token="do-not-show"',
        status: 401,
        code: "invalid_jwt",
        retryable: false,
      },
    });
    mount();
    await screen.findByRole("alert", { name: "Player initialization error" });
    expect(screen.getByText(/Message: JWT verification failed/)).toHaveTextContent("Backend code: invalid_jwt");
    expect(screen.getByRole("alert").textContent).not.toContain("do-not-show");
    const before = vi.mocked(startFootballCoin).mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /^Retry$/ }));
    await waitFor(() => expect(vi.mocked(startFootballCoin).mock.calls.length).toBeGreaterThan(before));
    const writeText = vi.fn(async (_text: string) => {});
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    fireEvent.click(screen.getByRole("button", { name: "Copy error details" }));
    await screen.findByText("Error details copied.");
    expect(writeText.mock.calls[0]?.[0]).not.toContain("do-not-show");
  });

  it("shows the separate wallet hydration failure after authentication is rejected", async () => {
    vi.mocked(startFootballCoin).mockResolvedValue({
      ok: false,
      stage: "wallet",
      failure: {
        stage: "wallet",
        message: "permission denied for function get_my_wallet_snapshot",
        status: 403,
        code: "42501",
        retryable: false,
      },
    });
    mount();
    await screen.findByRole("alert", { name: "Player initialization error" });
    expect(screen.getByRole("alert")).toHaveTextContent("Operation: Wallet hydration");
    expect(screen.getByRole("alert")).toHaveTextContent("HTTP status: 403");
    expect(screen.getByRole("alert")).toHaveTextContent("Backend code: 42501");
  });

  it("surfaces optional player-data read failures without blocking the wallet", async () => {
    vi.mocked(startFootballCoin).mockResolvedValue({
      ok: true,
      wallet,
      profile: null,
      player: { ...emptyPlayer, failedReads: ["profiles"] },
    });
    mount();
    await screen.findByRole("alert", { name: "Player initialization error" });
    expect(screen.getByRole("alert")).toHaveTextContent("Operation: Optional player-data read: profiles");
    expect(screen.getByRole("alert")).toHaveTextContent("Optional player data could not be loaded: profiles");
  });
});
