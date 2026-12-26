import { useFootballGame } from "@/game/state";

/**
 * Lightweight CSS-only backdrop.
 * Stadium photos and video loops were removed to keep production builds reliable
 * and reduce network, decoding, and rendering overhead on mobile devices.
 */
export function StadiumBackdrop({ videoEnabled = true }: { videoEnabled?: boolean }) {
  const { settings } = useFootballGame();
  const motionOff = !videoEnabled || settings.reducedMotion;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0"
      style={{
        background:
          "radial-gradient(ellipse at 50% 18%, rgba(196, 150, 55, 0.13) 0%, transparent 48%), linear-gradient(180deg, #10100e 0%, #080808 58%, #050505 100%)",
        contain: "strict",
        transform: motionOff ? "none" : undefined,
      }}
    />
  );
}
