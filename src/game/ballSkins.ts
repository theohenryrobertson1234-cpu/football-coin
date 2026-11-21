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

export const BALL_SKINS: BallSkin[] = [
  {
    id: "classic-gold",
    name: "Golden Classic",
    base: "#F0E7D0",
    panel: "#17191E",
    accent: "#D6B45D",
    pattern: "classic",
    description: "Your first match ball.",
    unlockLabel: "Starter skin",
  },
  {
    id: "aurora",
    name: "Aurora Pulse",
    base: "#E8E5D8",
    panel: "#173B42",
    accent: "#2F9C91",
    pattern: "aurora",
    description: "A cool, electric finish.",
    unlockLabel: "Future event reward",
  },
  {
    id: "crimson",
    name: "Crimson Storm",
    base: "#F0E7DC",
    panel: "#551F2A",
    accent: "#C64B52",
    pattern: "storm",
    description: "A bold limited-edition look.",
    unlockLabel: "Future event reward",
  },
  {
    id: "violet",
    name: "Violet Eclipse",
    base: "#E7E2F0",
    panel: "#29233E",
    accent: "#7663A5",
    pattern: "eclipse",
    description: "A deep night-sky design.",
    unlockLabel: "Future event reward",
  },
];
