const VOICE_PREFERENCES = [
  /microsoft aria/i,
  /microsoft jenny/i,
  /microsoft guy/i,
  /google us english/i,
  /google uk english/i,
  /samantha/i,
  /ava/i,
  /allison/i,
  /jenny/i,
  /aria/i,
  /guy/i,
  /daniel/i,
];

function chooseVoice(voices: SpeechSynthesisVoice[]) {
  const english = voices.filter((voice) => /^en([-_]|$)/i.test(voice.lang));
  if (!english.length) return null;

  // Prefer high-quality installed English voices, then a clear US/UK voice.
  // Avoid blindly selecting the first en-NG voice: on many Android devices
  // that is the most robotic system voice.
  return english
    .map((voice) => {
      const nameIndex = VOICE_PREFERENCES.findIndex((pattern) => pattern.test(voice.name));
      const localeBonus = /^en[-_]US/i.test(voice.lang) ? 3 : /^en[-_]GB/i.test(voice.lang) ? 2 : 0;
      const localPenalty = voice.localService ? 0 : -1;
      return { voice, score: (nameIndex === -1 ? 0 : VOICE_PREFERENCES.length - nameIndex) * 10 + localeBonus + localPenalty };
    })
    .sort((a, b) => b.score - a.score)[0]?.voice ?? english[0];
}

/** Speak with the best natural-sounding English voice available on the device. */
export function speakFootballCoin(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;

  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const speak = () => {
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = chooseVoice(synth.getVoices());
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = "en-US";
      }
      // Slightly relaxed pacing and neutral pitch sound less like an announcement.
      utterance.rate = 0.96;
      utterance.pitch = 1;
      utterance.volume = 1;
      synth.speak(utterance);
    };

    // Android/Chrome may populate its voice list asynchronously.
    if (synth.getVoices().length) {
      speak();
    } else {
      let started = false;
      const startOnce = () => {
        if (started) return;
        started = true;
        synth.removeEventListener("voiceschanged", startOnce);
        speak();
      };
      synth.addEventListener("voiceschanged", startOnce);
      window.setTimeout(startOnce, 900);
    }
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
