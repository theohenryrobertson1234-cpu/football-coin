const chooseVoice = (voices: SpeechSynthesisVoice[]) =>
  voices.find((voice) => /en[-_](NG|GB|US)/i.test(voice.lang)) ??
  voices.find((voice) => voice.lang.toLowerCase().startsWith("en")) ??
  null;

/** Speak only after a real user gesture so mobile browsers allow playback. */
export function speakFootballCoin(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-NG";
    utterance.rate = 0.94;
    utterance.pitch = 1.02;
    utterance.volume = 1;
    const voice = chooseVoice(synth.getVoices());
    if (voice) utterance.voice = voice;
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopFootballCoinVoice() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
