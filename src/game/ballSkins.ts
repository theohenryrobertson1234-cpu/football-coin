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
    name: "Continental Gold",
    base: "#F7F3E8",
    panel: "#101820",
    accent: "#D6AD4B",
    pattern: "classic",
    description: "An ivory match-ball finish with midnight panels and precision gold seams.",
    unlockLabel: "Starter skin",
  },
  {
    id: "aurora",
    name: "Velocity Prism",
    base: "#F4F5F1",
    panel: "#082B43",
    accent: "#00B9D7",
    pattern: "aurora",
    description: "A crisp white surface cut with electric cyan and deep-pitch blue.",
    unlockLabel: "Collection skin",
  },
  {
    id: "crimson",
    name: "Inferno Pulse",
    base: "#F5EEE8",
    panel: "#42131F",
    accent: "#F04D42",
    pattern: "storm",
    description: "A high-contrast match ball with vivid flame-red panel accents.",
    unlockLabel: "Collection skin",
  },
  {
    id: "violet",
    name: "Nightfall Pro",
    base: "#F1EEF7",
    panel: "#21183D",
    accent: "#9B78E8",
    pattern: "eclipse",
    description: "A premium night-match palette with violet energy details.",
    unlockLabel: "Collection skin",
  },
];
