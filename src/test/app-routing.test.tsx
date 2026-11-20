import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// The production build runs first in CI so TanStack's file-route generator has
// refreshed routeTree.gen.ts before these checks execute.
describe("App routing", () => {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

  it("matches the home page instead of falling back to not found", () => {
    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it.each([
    "/boosters",
    "/tasks",
    "/missions",
    "/activity",
    "/welcome",
    "/onboarding",
    "/squad",
    "/matches",
    "/compete",
    "/referrals",
    "/profile",
  ])("registers the %s page in the application route tree", (path) => {
    const matches = router.matchRoutes(path);

    expect(matches.at(-1)?.routeId, `Expected ${path} to resolve to a page route`).not.toBe(
      rootRouteId,
    );
  });
});
