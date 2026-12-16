// Guided tour content and pure helpers. The tour only explains the real screens;
// it never changes balances, rewards or purchases.

export type TourRoute = "/" | "/boosters" | "/tasks" | "/missions" | "/referrals" | "/profile";
export type TourChapterId = "home" | "boosters" | "tasks" | "achievements" | "referrals" | "profile";
export type TourScope = TourChapterId | "full";

export type TourStep = { id: string; target: string; title: string; body: string };
export type TourChapter = { id: TourChapterId; label: string; route: TourRoute; blurb: string; steps: TourStep[] };

export const TOUR_CHAPTERS: TourChapter[] = [
  {
    id: "home",
    label: "Home",
    route: "/",
    blurb: "Tapping, energy and your level",
    steps: [
      { id: "home-balance", target: "home-balance", title: "Your FC balance", body: "This is your Football Coin balance. It grows as you tap the ball and complete challenges." },
      { id: "home-ball", target: "home-ball", title: "Tap the football", body: "Every tap earns FC and uses energy. This is the heart of the game, so keep tapping while you have energy." },
      { id: "home-energy", target: "home-energy", title: "Energy", body: "Energy refills on its own over time. When it runs out, take a short break and come back to play again." },
      { id: "home-progress", target: "home-progress", title: "Level and rank", body: "Earn XP to fill this bar, level up and climb the ranks. Your daily streak is tracked here too." },
      { id: "home-ep", target: "home-ep", title: "EP balance", body: "EP is a separate balance earned from achievements and club activities. It is not the same as FC." },
      { id: "home-nav", target: "app-nav", title: "Move around the club", body: "Use this bar to reach Boosters, Tasks, Referrals and your Profile." },
      { id: "home-help", target: "tour-help", title: "Help is always here", body: "Tap this button any time to replay a tour or pick a single section to learn about." },
    ],
  },
  {
    id: "boosters",
    label: "Boosters",
    route: "/boosters",
    blurb: "Tiers, benefits and checkout",
    steps: [
      { id: "boosters-tier", target: "boosters-tier", title: "Booster tiers", body: "Each card is one booster tier, with its price in naira and in Telegram Stars." },
      { id: "boosters-benefits", target: "boosters-benefits", title: "What it gives you", body: "The benefits listed on a card are the ones confirmed for that booster. If none show yet, they are still loading." },
      { id: "boosters-buy", target: "boosters-buy", title: "Buying a booster", body: "Choose Telegram Stars or Paystack to open a secure checkout. Nothing is charged until you finish paying there." },
      { id: "boosters-owned", target: "boosters-owned", title: "Your boosters", body: "A booster appears here only after your payment is confirmed, with its status and time left." },
    ],
  },
  {
    id: "tasks",
    label: "Tasks",
    route: "/tasks",
    blurb: "Challenges and FC rewards",
    steps: [
      { id: "tasks-summary", target: "tasks-summary", title: "Your challenge season", body: "See how many tasks you have finished, how many are in review and how much FC you have earned." },
      { id: "tasks-card", target: "tasks-card", title: "A task card", body: "Each card says what to do and shows its FC reward. Daily tasks reset each day and weekly tasks each week." },
      { id: "tasks-claim", target: "tasks-claim", title: "Claiming a reward", body: "Gameplay tasks unlock Claim reward once the bar is full. Social tasks need your username and are reviewed before the FC is added." },
      { id: "tasks-refresh", target: "tasks-refresh", title: "Stay up to date", body: "Refresh to check for new tasks and see whether a review has finished." },
    ],
  },
  {
    id: "achievements",
    label: "Achievements",
    route: "/missions",
    blurb: "Milestones and EP rewards",
    steps: [
      { id: "achievements-ep", target: "achievements-ep", title: "Your EP", body: "Achievements reward EP and XP. Your current EP total is shown here." },
      { id: "achievements-list", target: "achievements-list", title: "Milestones", body: "Each achievement has a progress bar. When it is full, tap Claim reward to collect its EP or XP." },
    ],
  },
  {
    id: "referrals",
    label: "Referrals",
    route: "/referrals",
    blurb: "Invites and reward requests",
    steps: [
      { id: "referrals-link", target: "referrals-link", title: "Your invite link", body: "Copy or share your personal link. Friends who join through it are linked to you." },
      { id: "referrals-progress", target: "referrals-progress", title: "Qualified referrals", body: "Only friends who meet the qualifying rules count. Every 10 qualified referrals completes one reward group." },
      { id: "referrals-request", target: "referrals-request", title: "Requesting a reward", body: "When a group is ready, enter your bank details to request ₦1,000. Each request is reviewed by the team and is not paid until approved." },
      { id: "referrals-history", target: "referrals-history", title: "Reward history", body: "Track the status of every request you have made here." },
    ],
  },
  {
    id: "profile",
    label: "Profile",
    route: "/profile",
    blurb: "Your player card and settings",
    steps: [
      { id: "profile-identity", target: "profile-identity", title: "Your player card", body: "Your player name, level and rank." },
      { id: "profile-stats", target: "profile-stats", title: "Your numbers", body: "Your FC, XP, EP and total taps at a glance." },
      { id: "profile-balls", target: "profile-balls", title: "Ball collection", body: "Equip any ball design you have unlocked. Locked designs show what you need to unlock them." },
      { id: "profile-settings", target: "profile-settings", title: "Settings", body: "Turn on reduced motion for calmer animations, or open your activity history." },
    ],
  },
];

export type FlatTourStep = TourStep & { chapterId: TourChapterId; chapterLabel: string; route: TourRoute };

export function buildTourSteps(scope: TourScope, chapters: TourChapter[] = TOUR_CHAPTERS): FlatTourStep[] {
  return chapters
    .filter((chapter) => scope === "full" || chapter.id === scope)
    .flatMap((chapter) =>
      chapter.steps.map((step) => ({ ...step, chapterId: chapter.id, chapterLabel: chapter.label, route: chapter.route })),
    );
}

/** Returns the next index, or null when the tour is finished. */
export function nextTourIndex(index: number, total: number): number | null {
  return index + 1 < total ? index + 1 : null;
}

export function prevTourIndex(index: number): number {
  return Math.max(0, index - 1);
}

// ---- Persistence -------------------------------------------------------------

export const TOUR_STORAGE_KEY = "fc-tour-v1";
export type TourProgress = { status: "completed" | "dismissed"; at: string };
type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function readTourProgress(storage: StorageLike | undefined): TourProgress | null {
  try {
    const raw = storage?.getItem(TOUR_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && "status" in parsed) {
      const status = (parsed as { status: unknown }).status;
      const at = (parsed as { at?: unknown }).at;
      if (status === "completed" || status === "dismissed") return { status, at: typeof at === "string" ? at : "" };
    }
    return null;
  } catch {
    return null;
  }
}

/** Completion always wins over a later dismissal, so a finished tour is never offered again. */
export function writeTourProgress(storage: StorageLike | undefined, status: TourProgress["status"], now = new Date()) {
  try {
    if (status === "dismissed" && readTourProgress(storage)?.status === "completed") return;
    storage?.setItem(TOUR_STORAGE_KEY, JSON.stringify({ status, at: now.toISOString() }));
  } catch {
    /* The tour still works when storage is unavailable. */
  }
}

export function shouldOfferFirstTour(progress: TourProgress | null) {
  return progress === null;
}

// ---- Targets and layout ------------------------------------------------------

export function findTourTarget(root: ParentNode, target: string): HTMLElement | null {
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`));
  return (
    candidates.find((el) => {
      if (!el.isConnected || el.closest("[hidden],[aria-hidden='true']")) return false;
      const style = el.ownerDocument.defaultView?.getComputedStyle(el);
      if (style && (style.display === "none" || style.visibility === "hidden")) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }) ?? null
  );
}

export type Rect = { top: number; left: number; width: number; height: number };
export type Placement = { side: "top" | "bottom" | "center"; top: number; left: number; width: number; arrowX: number | null };

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

export function placeTooltip(opts: {
  target: Rect | null;
  card: { width: number; height: number };
  viewport: { width: number; height: number };
  insets?: { top: number; bottom: number };
  gap?: number;
  margin?: number;
}): Placement {
  const { target, card, viewport, gap = 16, margin = 12 } = opts;
  const insets = opts.insets ?? { top: 0, bottom: 0 };
  const width = Math.min(card.width, viewport.width - margin * 2);
  const minTop = insets.top + margin;
  const maxBottom = viewport.height - insets.bottom - margin;
  if (!target) {
    return { side: "center", top: clamp((viewport.height - card.height) / 2, minTop, maxBottom - card.height), left: (viewport.width - width) / 2, width, arrowX: null };
  }
  const spaceBelow = maxBottom - (target.top + target.height) - gap;
  const spaceAbove = target.top - minTop - gap;
  const side: "top" | "bottom" =
    spaceBelow >= card.height ? "bottom" : spaceAbove >= card.height ? "top" : spaceBelow >= spaceAbove ? "bottom" : "top";
  const rawTop = side === "bottom" ? target.top + target.height + gap : target.top - gap - card.height;
  const top = clamp(rawTop, minTop, maxBottom - card.height);
  const centerX = target.left + target.width / 2;
  const left = clamp(centerX - width / 2, margin, viewport.width - margin - width);
  return { side, top, left, width, arrowX: clamp(centerX - left, 22, width - 22) };
}
