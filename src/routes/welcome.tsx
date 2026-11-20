import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  AudioLines,
  Crown,
  Shield,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useGame } from "@/game/state";

export const Route = createFileRoute("/welcome")({
  head: () => ({
    meta: [
      { title: "Welcome — Football Coin" },
      {
        name: "description",
        content: "Enter the Football Coin arena and build your football legacy.",
      },
    ],
  }),
  component: Welcome,
});

const FIRST_GREETING =
  "Welcome aboard, champion. This is your arena. Every touch builds your legacy. Let's play.";
const RETURN_GREETING = "Welcome back, champion. Your club is ready. The arena awaits.";

function Welcome() {
  const { settings } = useGame();
  const [returning, setReturning] = useState(false);
  const [voiceAvailable, setVoiceAvailable] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fc-onboarding-v1");
      setReturning(Boolean(saved && JSON.parse(saved)?.completed === true));
    } catch {
      setReturning(false);
    }
    setVoiceAvailable(
      typeof window !== "undefined" &&
        "speechSynthesis" in window &&
        "SpeechSynthesisUtterance" in window,
    );
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  const greeting = returning ? RETURN_GREETING : FIRST_GREETING;

  const speakGreeting = () => {
    if (!settings.sound || voiceMuted || !voiceAvailable) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(greeting);
      utterance.rate = 0.91;
      utterance.pitch = 1.08;
      utterance.volume = 0.88;
      const voices = synth.getVoices();
      const preferred =
        voices.find((voice) =>
          /female|woman|samantha|victoria|zira|aria|jenny|susan/i.test(voice.name),
        ) ??
        voices.find((voice) => /en[-_](GB|US|NG)/i.test(voice.lang)) ??
        voices.find((voice) => voice.lang.toLowerCase().startsWith("en"));
      if (preferred) utterance.voice = preferred;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      synth.speak(utterance);
    } catch {
      setSpeaking(false);
    }
  };

  return (
    <div className="welcome-stage relative flex min-h-[calc(100dvh-2rem)] flex-col justify-between overflow-hidden py-5">
      <div aria-hidden className="welcome-atmosphere pointer-events-none absolute inset-0 -z-10">
        <div className="welcome-light welcome-light-left absolute left-1/2 top-[13%] size-72 -translate-x-1/2 rounded-full" />
        <div className="welcome-floor absolute inset-x-[-30%] bottom-[-8%] h-[42%]" />
        <div className="welcome-particles absolute inset-0" />
      </div>

      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="gold-icon flex size-10 items-center justify-center rounded-xl">
            <Shield className="size-5" />
          </span>
          <span className="font-display text-lg font-extrabold uppercase tracking-[0.16em]">
            Football <span className="text-gold">Coin</span>
          </span>
        </div>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
          {returning ? "Welcome back" : "Your journey begins"}
        </span>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <div className="welcome-emblem relative mb-8 flex size-64 items-center justify-center">
          <div className="welcome-ring welcome-ring-outer absolute inset-1 rounded-full" />
          <div className="welcome-ring welcome-ring-inner absolute inset-7 rounded-full" />
          <div className="welcome-orbit absolute inset-3 rounded-full">
            <span className="absolute left-1/2 top-0 size-2 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_16px_var(--gold-bright)]" />
          </div>
          <div className="welcome-emblem-core relative flex size-36 items-center justify-center rounded-full border-2 border-primary/60">
            <Trophy
              className="size-[4.5rem] text-gold drop-shadow-[0_0_22px_oklch(0.85_0.14_88_/_0.72)]"
              strokeWidth={1.25}
            />
          </div>
          <span className="gold-icon absolute right-4 top-7 flex size-11 items-center justify-center rounded-full">
            <Crown className="size-5" />
          </span>
          <span className="gold-icon absolute bottom-7 left-2 flex size-10 items-center justify-center rounded-full">
            <Zap className="size-4" />
          </span>
          <Sparkles className="welcome-spark absolute right-2 bottom-12 size-5 text-primary" />
          <Sparkles className="welcome-spark welcome-spark-two absolute left-8 top-12 size-4 text-primary/70" />
        </div>

        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.35em] text-primary">
          {returning ? "The lights are on. Your club is waiting." : "A new chapter starts here"}
        </p>
        <h1 className="max-w-sm font-display text-5xl font-extrabold uppercase leading-[0.95] tracking-wide">
          {returning ? (
            <>
              Welcome <span className="text-gold">back, champion.</span>
            </>
          ) : (
            <>
              Welcome <span className="text-gold">aboard.</span>
            </>
          )}
        </h1>
        <p className="mt-5 max-w-xs text-sm leading-6 text-muted-foreground">
          {returning
            ? "Your arena is ready. Pick up where your football story left off."
            : "This is more than a pitch. It is your arena to play, progress and build a legacy—one touch at a time."}
        </p>

        <div className="mt-7 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (speaking) {
                window.speechSynthesis.cancel();
                setSpeaking(false);
              } else {
                speakGreeting();
              }
            }}
            disabled={!settings.sound || !voiceAvailable || voiceMuted}
            className="welcome-voice-button inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 text-xs font-semibold text-primary transition-all hover:bg-primary/15 active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-45"
            aria-label={speaking ? "Stop welcome voice" : "Play welcome voice"}
          >
            {speaking ? <VolumeX className="size-4" /> : <AudioLines className="size-4" />}
            {speaking ? "Stop greeting" : "Hear your welcome"}
          </button>
          <button
            type="button"
            onClick={() => setVoiceMuted((value) => !value)}
            className="inline-flex min-h-8 items-center gap-1.5 px-3 text-[10px] text-muted-foreground"
          >
            {voiceMuted ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
            {voiceMuted ? "Voice muted" : "Voice available on this device"}
          </button>
          {!voiceAvailable && (
            <p className="text-[10px] text-muted-foreground">
              Voice greetings are not supported here. You can still continue.
            </p>
          )}
          {voiceAvailable && !settings.sound && (
            <p className="text-[10px] text-muted-foreground">
              Turn on game sound in Profile to hear the greeting.
            </p>
          )}
        </div>
      </main>

      <footer className="space-y-3">
        <Link
          to={returning ? "/" : "/onboarding"}
          className="gold-button flex min-h-14 w-full items-center justify-center gap-3 px-6 text-sm font-extrabold uppercase tracking-[0.16em]"
        >
          {returning ? "Return to your arena" : "Enter the arena"} <ArrowRight className="size-5" />
        </Link>
        <p className="text-center text-[10px] text-muted-foreground">
          Original football-inspired experience · Virtual in-game rewards
        </p>
      </footer>
    </div>
  );
}
