# Football Coin

Create a new project named Football Coin. Build Stage 1 of a premium, mobile-first Telegram Mini App frontend prototype for a football tap-to-earn game. The central experience is tapping a football; all other features must support this core loop rather than distract from it.

PRODUCT RULES
- Three independent point systems: FC (Football Coin, core accumulated game balance, earned primarily from tapping; never spend it on ordinary activities and do not imply guaranteed future token conversion), XP (progression only: levels/ranks/achievements), EP (Engagement Points, separate non-cash, non-transferable activity points for optional predictions, missions and events).
- Energy is a gameplay meter, not currency. Current prototype baseline is 120 maximum energy, one energy per tap and one energy regenerated every 90 seconds. These are testable balance targets; the backend must authoritatively calculate energy and rewards.
- The cloud database is currently disabled. Do not add migrations or provision a database directly in this repository; database schema and security policies must be handled through the approved Lovable workflow after explicit project approval. Do not implement real payments, cash withdrawals, token conversion or cash-prize competitions until their backend and compliance requirements are approved.
- Do not use real player likenesses, club crests, league logos, FIFA/UEFA marks or unlicensed photographs. Use original football-inspired visuals and generic fan identities.
- All demo balances and tap interactions are frontend prototype state and are not secure or authoritative. The typed economy contract in src/game/economy-contract.ts is a future service boundary only; no database or network gateway is connected.

VISUAL DESIGN
- Premium black/graphite and refined metallic gold. Example palette: near-black #08090B, elevated graphite #15171B, gold #C7A34D, champagne #F1D98B, muted text #A6A8AE. Use restrained highlights, polished typography, subtle depth, excellent spacing, premium football-game quality. Avoid gaudy gradients, clutter and generic admin-dashboard appearance.
- Mobile-first for Android and Telegram Mini App viewport, responsive to desktop. Respect reduced motion and provide low-performance fallbacks.
- Use lucide icons consistently. Build reusable components and design tokens.
- The hero is a large, visually striking original 3D-style football rendered with CSS/illustration/available assets (do not fake a poor emoji ball). Give it subtle idle motion, tap compression/recoil, small gold particle effects and a toggleable subtle sound effect if feasible. Keep interactions fast and accessible.
- Include a clear FC balance, energy bar, XP progress, EP balance, player level/rank, daily mission preview and featured event preview. Tapping ball should demonstrate a mock tap reward and consume energy, with a visible zero-energy state and regeneration display. Keep all mock mechanics in one config/state layer.
- The football remains visually dominant. Avoid secondary cards crowding the hero.

NAVIGATION
Create six primary destinations with a polished bottom navigation: Home, Squad, Matches, Compete, Referrals, Profile. Stage 1 should deliver a complete Home screen and coherent navigable placeholder screens for the other five, each with purposeful empty/coming-soon states and consistent design. Add useful page transitions but avoid excessive motion.

HOME SCREEN HIERARCHY
1. Compact top header with Football Coin identity, profile avatar/rank.
2. FC balance as the main numeric currency.
3. Large central interactive football.
4. Energy meter and regeneration.
5. XP level/progress.
6. EP as a clearly separate engagement balance, visually secondary.
7. Compact daily missions and featured event previews.
8. Bottom navigation.

OTHER SCREEN PLACEHOLDERS
- Squad: future coaches, stadium and passive mining upgrades; no purchases.
- Matches: future fixtures and free EP predictions; clearly mark demo content.
- Compete: future rivalries, fan clubs and virtual-reward competitions; no cash prizes.
- Referrals: free referral programme preview; no cash commission implementation.
- Profile: demo stats, achievements, settings, sound and reduced-motion controls, support/transaction-history placeholders.

QUALITY
- Build a cohesive working prototype, not a static mockup. Ensure navigation, tapping, energy display, sound toggle, reduced-motion preference and responsive layouts work.
- Include loading/empty/error states where appropriate.
- Keep components modular and types clear so later Supabase integration is straightforward.
- Do not add unnecessary pages, features, external services or backend setup.
- At completion, summarise implemented screens and any limitations.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8bbd9627-7c54-441f-8db0-c1daca26e9a1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Current gameplay baseline\n\n- Six player ranks and six booster ranks: Rookie, Amateur, Professional, Elite, Champion and Legendary. Each booster rank has I, II and III sublevels (18 total).\n- FC is a virtual in-game balance, not a cash or cryptocurrency promise. XP is progression-only and EP is a separate engagement balance.\n- Free-play energy: 120 maximum, 1 energy per tap, 1 energy regenerated every 90 seconds, and 1 FC per successful tap. Passive offline mining is reserved for server-verified booster effects and is not enabled for free play.\n- Competition registration and leaderboards are local preview functionality with fictional sample entries; they are not global or persistent.\n\n## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
