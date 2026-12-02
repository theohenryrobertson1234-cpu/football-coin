export type BallSkin = {
  id: string;
  name: string;
  base: string;
  panel: string;
  accent: string;
  pattern: "classic" | "aurora" | "storm" | "eclipse";
  description: string;
  unlockLabel: string;
};

/**
 * Ten original Football Coin match-ball designs.
 * The starter ball is available immediately; the other nine are collection unlocks.
 * Artwork is original and does not reproduce tournament or club branding.
 */
export const BALL_SKINS: BallSkin[] = [
  {
    id: "classic-gold",
    name: "Continental Gold",
    base: "#F8F8F4",
    panel: "#10243A",
    accent: "#F6A51A",
    pattern: "classic",
    description: "Pearl-white panels, deep championship navy and luminous amber sweeps.",
    unlockLabel: "Starter skin",
  },
  {
    id: "aurora",
    name: "Velocity Prism",
    base: "#F8F9FF",
    panel: "#123C9A",
    accent: "#E83D9B",
    pattern: "aurora",
    description: "Ice-white leather with royal-blue ribbons and electric-magenta trails.",
    unlockLabel: "Collection skin",
  },
  {
    id: "crimson",
    name: "Inferno Pulse",
    base: "#FFF4E8",
    panel: "#311322",
    accent: "#FF4B27",
    pattern: "storm",
    description: "Warm ivory, deep burgundy panels and blazing orange lightning cuts.",
    unlockLabel: "Collection skin",
  },
  {
    id: "violet",
    name: "Nightfall Pro",
    base: "#E8F1FF",
    panel: "#171B3D",
    accent: "#27D9D0",
    pattern: "eclipse",
    description: "Midnight-indigo panels crossed by bright teal orbital seams.",
    unlockLabel: "Collection skin",
  },
  {
    id: "arctic",
    name: "Arctic Velocity",
    base: "#F4FCFF",
    panel: "#075B78",
    accent: "#72E5F2",
    pattern: "aurora",
    description: "Glacier-white panels with deep ocean-blue sweeps and icy cyan flashes.",
    unlockLabel: "Collection skin",
  },
  {
    id: "royal",
    name: "Royal Comet",
    base: "#FFFDF7",
    panel: "#32116B",
    accent: "#F4C7FF",
    pattern: "eclipse",
    description: "Regal violet panel ribbons, pearl leather and luminous lilac highlights.",
    unlockLabel: "Collection skin",
  },
  {
    id: "emerald",
    name: "Emerald Strike",
    base: "#F5FFF8",
    panel: "#07543D",
    accent: "#B8F34A",
    pattern: "storm",
    description: "Rich emerald geometry with sharp lime accents and a clean white shell.",
    unlockLabel: "Collection skin",
  },
  {
    id: "solar",
    name: "Solar Flare",
    base: "#FFF8E9",
    panel: "#8C321B",
    accent: "#FFC629",
    pattern: "classic",
    description: "Sunlit cream leather, burnt-orange panels and bright golden arcs.",
    unlockLabel: "Collection skin",
  },
  {
    id: "carbon",
    name: "Carbon Phantom",
    base: "#DDE3EB",
    panel: "#10151F",
    accent: "#B8C5D8",
    pattern: "eclipse",
    description: "A stealth charcoal match ball with graphite panels and cool silver seams.",
    unlockLabel: "Collection skin",
  },
  {
    id: "ocean",
    name: "Ocean Tempest",
    base: "#F1FBFF",
    panel: "#092D63",
    accent: "#00B8D9",
    pattern: "aurora",
    description: "Deep marine-blue sweeps, bright aqua energy lines and a crisp white finish.",
    unlockLabel: "Collection skin",
  },
];
