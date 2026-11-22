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
    base: "#F8F8F4",
    panel: "#10243A",
    accent: "#F6A51A",
    pattern: "classic",
    description: "A pearl-white pro match ball with deep-navy panels and vivid championship amber.",
    unlockLabel: "Starter skin",
  },
  {
    id: "aurora",
    name: "Velocity Prism",
    base: "#F8F9FF",
    panel: "#123C9A",
    accent: "#E83D9B",
    pattern: "aurora",
    description: "A high-energy white, royal-blue and electric-magenta tournament finish.",
    unlockLabel: "Collection skin",
  },
  {
    id: "crimson",
    name: "Inferno Pulse",
    base: "#FFF4E8",
    panel: "#311322",
    accent: "#FF4B27",
    pattern: "storm",
    description: "A fiery match-day design with burnt-orange sweeps and deep burgundy panels.",
    unlockLabel: "Collection skin",
  },
  {
    id: "violet",
    name: "Nightfall Pro",
    base: "#E8F1FF",
    panel: "#171B3D",
    accent: "#27D9D0",
    pattern: "eclipse",
    description: "A midnight pro finish with vivid teal energy lines and electric-violet depth.",
    unlockLabel: "Collection skin",
  },
];
