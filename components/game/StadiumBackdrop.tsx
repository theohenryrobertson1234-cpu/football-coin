import { useEffect, useRef, useState } from 'react';
import stadium from '../../assets/football-stadium.webp.asset.json';
import { useGame } from '@/game/state';

// VERIFIED ASSET SLOTS: leave empty until an original/licensed small loop is provided.
export const STADIUM_VIDEO_ASSETS: { webm?: string; mp4?: string } = {};
export function StadiumBackdrop() {
  const { settings } = useGame();
  const [canPlay, setCanPlay] = useState(false);
  const [failed, setFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & {connection?: {saveData?: boolean; effectiveType?: string; addEventListener?: (event:string, listener:()=>void)=>void; removeEventListener?: (event:string, listener:()=>void)=>void}}).connection;
    const update = () => setCanPlay(!settings.reducedMotion && !media.matches && !connection?.saveData && !['slow-2g','2g','3g'].includes(connection?.effectiveType ?? '') && document.visibilityState === 'visible');
    update(); media.addEventListener('change',update); document.addEventListener('visibilitychange',update); connection?.addEventListener?.('change',update);
    return () => {media.removeEventListener('change',update);document.removeEventListener('visibilitychange',update);connection?.removeEventListener?.('change',update);};
  }, [settings.reducedMotion]);
  useEffect(() => {
    if (!video.current) return;
    if (canPlay) void video.current.play().catch(() => setFailed(true));
    else video.current.pause();
  }, [canPlay]);
  const source = STADIUM_VIDEO_ASSETS.webm || STADIUM_VIDEO_ASSETS.mp4;
  return <div aria-hidden="true" className="stadium-backdrop pointer-events-none fixed inset-0">
    <img src={stadium.url} alt="" className="stadium-media" decoding="async" fetchPriority="high" />
    {source && canPlay && !failed && <video ref={video} className="stadium-media" poster={stadium.url} muted autoPlay loop playsInline preload="none" onError={()=>setFailed(true)}>
      {STADIUM_VIDEO_ASSETS.webm && <source src={STADIUM_VIDEO_ASSETS.webm} type="video/webm" />}
      {STADIUM_VIDEO_ASSETS.mp4 && <source src={STADIUM_VIDEO_ASSETS.mp4} type="video/mp4" />}
    </video>}
    <div className="stadium-shade absolute inset-0" />
  </div>;
}
