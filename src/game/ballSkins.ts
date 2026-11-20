export type BallSkin = {
  id: string;
  name: string;
  base: string;
  panel: string;
  accent: string;
  description: string;
  unlockLabel: string;
};

export const BALL_SKINS: BallSkin[] = [
  {
    id: "classic-gold",
    name: "Golden Classic",
    base: "#D8C59B",
    panel: "#17191E",
    accent: "#E7C66C",
    description: "Your first match ball.",
    unlockLabel: "Starter skin",
  },
  {
    id: "aurora",
    name: "Aurora Pulse",
    base: "#7CD8D0",
    panel: "#124B68",
    accent: "#D4FFF4",
    description: "A cool, electric finish.",
    unlockLabel: "Future event reward",
  },
  {
    id: "crimson",
    name: "Crimson Storm",
    base: "#E7A0A9",
    panel: "#641D32",
    accent: "#FFDAA8",
    description: "A bold limited-edition look.",
    unlockLabel: "Future event reward",
  },
  {
    id: "violet",
    name: "Violet Eclipse",
    base: "#B6A2E8",
    panel: "#30204E",
    accent: "#F0D8FF",
    description: "A deep night-sky design.",
    unlockLabel: "Future event reward",
  },
];
