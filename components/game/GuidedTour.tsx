import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Check, HelpCircle, X } from "lucide-react";
import {
  TOUR_CHAPTERS, buildTourSteps, findTourTarget, readTourProgress, shouldOfferFirstTour,
  writeTourProgress, type TourChapterId, type TourScope, type FlatTourStep,
} from "@/game/tour";

type Rect = { top: number; left: number; width: number; height: number };

export function GuidedTour() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [scope, setScope] = useState<TourScope | null>(null);
  const [index, setIndex] = useState(0);
  const [offer, setOffer] = useState(false);
  const [rect, setRect] = useState<Rect | null>(null);
  const steps = useMemo(() => scope ? buildTourSteps(scope) : [], [scope]);
  const step = steps[index] as FlatTourStep | undefined;
  const intro = pathname === "/welcome" || pathname === "/onboarding" || pathname === "/paystack-return";

  useEffect(() => {
    if (intro || typeof window === "undefined") return;
    setOffer(shouldOfferFirstTour(readTourProgress(window.localStorage)));
  }, [intro]);

  useEffect(() => {
    if (!step || intro) { setRect(null); return; }
    if (pathname !== step.route) {
      void navigate({ to: step.route, replace: true });
      return;
    }
    let frame = 0;
    let cancelled = false;
    const locate = () => {
      if (cancelled) return;
      const target = findTourTarget(document, step.target);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        frame = window.requestAnimationFrame(() => {
          if (cancelled) return;
          const r = target.getBoundingClientRect();
          setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
        });
      } else {
        setRect(null);
      }
    };
    const timer = window.setTimeout(locate, 120);
    const update = () => {
      const target = findTourTarget(document, step.target);
      if (!target) return;
      const r = target.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [step, pathname, navigate, intro]);

  const close = (status: "dismissed" | "completed" = "dismissed") => {
    if (typeof window !== "undefined") writeTourProgress(window.localStorage, status);
    setScope(null); setIndex(0); setOffer(false); setRect(null);
  };
  const start = (selected: TourScope) => {
    setOffer(false); setIndex(0); setScope(selected);
  };
  const next = () => {
    if (index + 1 >= steps.length) { close("completed"); return; }
    setIndex((value) => value + 1);
  };
  const back = () => setIndex((value) => Math.max(0, value - 1));

  return <>
    {!intro && !scope && (
      <button type="button" data-tour="tour-help" aria-label="Open Football Coin guide"
        onClick={() => setOffer(true)}
        className="fixed right-4 z-[60] flex size-11 items-center justify-center rounded-full border border-primary/50 bg-[#17140d] text-primary shadow-lg"
        style={{ bottom: "calc(env(safe-area-inset-bottom) + 6.1rem)" }}>
        <HelpCircle className="size-5" />
      </button>
    )}
    {(offer || scope) && !intro && (
      <div className="fixed inset-0 z-[100]">
        <div className="absolute inset-0 bg-black/75" />
        {scope && rect && (
          <div aria-hidden="true" className="tour-spotlight"
            style={{ top: rect.top - 7, left: rect.left - 7, width: rect.width + 14, height: rect.height + 14 }} />
        )}
        {offer ? (
          <section role="dialog" aria-modal="true" aria-labelledby="tour-heading" className="tour-panel fixed bottom-6 left-1/2 w-[min(92vw,390px)] -translate-x-1/2 rounded-2xl border border-primary/40 bg-[#11110f] p-4 shadow-2xl">
            <div className="mb-3 flex items-center gap-2"><BookOpen className="size-5 text-primary"/><h2 id="tour-heading" className="font-display text-xl font-bold uppercase">Football Coin Academy</h2><button className="ml-auto rounded-lg p-2 text-muted-foreground" onClick={() => close()} aria-label="Close guide"><X className="size-4"/></button></div>
            <p className="mb-4 text-xs leading-relaxed text-muted-foreground">Take a guided look around the app. We'll point out the important balances, buttons and features. You can replay any section whenever you need.</p>
            <div className="grid grid-cols-2 gap-2">
              <button className="tour-choice col-span-2" onClick={() => start("full")}>Start complete tour <ArrowRight className="size-4"/></button>
              {TOUR_CHAPTERS.map((chapter) => <button key={chapter.id} className="tour-choice" onClick={() => start(chapter.id as TourChapterId)}><span>{chapter.label}</span><span className="text-[10px] text-muted-foreground">{chapter.blurb}</span></button>)}
            </div>
            <button className="mt-3 w-full py-2 text-xs text-muted-foreground" onClick={() => close()}>Maybe later</button>
          </section>
        ) : step ? (
          <>
            {rect && <div className="pointer-events-none fixed z-[101] flex items-center justify-center text-primary"
              style={{ top: Math.max(8, rect.top - 38), left: Math.min(window.innerWidth - 44, Math.max(8, rect.left + rect.width / 2 - 16)) }}>
              <ArrowDown className="size-7 animate-bounce drop-shadow-[0_0_8px_rgba(245,190,70,.8)]"/>
            </div>}
            <section role="dialog" aria-modal="true" aria-labelledby="tour-step-title" className="tour-panel fixed bottom-5 left-1/2 z-[102] w-[min(92vw,390px)] -translate-x-1/2 rounded-2xl border border-primary/45 bg-[#11110f] p-4 shadow-2xl">
              <div className="flex items-center justify-between gap-2"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary">{step.chapterLabel} · Step {index + 1} of {steps.length}</p><button onClick={() => close()} aria-label="Close tour" className="rounded-lg p-2 text-muted-foreground"><X className="size-4"/></button></div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-primary transition-all" style={{width: `${((index + 1) / steps.length) * 100}%`}}/></div>
              <h2 id="tour-step-title" className="mt-3 font-display text-2xl font-bold">{step.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.body}</p>
              {!rect && <p className="mt-2 text-[10px] text-primary/80">This item may be further down the page. Continue to the next tip when ready.</p>}
              <div className="mt-4 flex items-center gap-2"><button onClick={back} disabled={index === 0} className="tour-nav-button" aria-label="Previous step"><ArrowLeft className="size-4"/></button><button onClick={next} className="tour-choice flex-1 justify-center">{index + 1 === steps.length ? "Finish tour" : "Next"} <ArrowRight className="size-4"/></button></div>
              <button onClick={() => close()} className="mt-2 w-full py-1 text-[10px] text-muted-foreground">End tour</button>
            </section>
          </>
        ) : null}
      </div>
    )}
  </>;
}
