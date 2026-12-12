import * as Speech from "expo-speech";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "../context/preferencesContext";

const isPremium = (voice) =>
  voice.quality === "Enhanced" ||
  /premium|enhanced|neural/i.test(voice.identifier);

/** Voces en español del dispositivo, las de mejor calidad primero. */
async function getSpanishVoices() {
  const voices = await Speech.getAvailableVoicesAsync();
  return voices
    .filter((voice) => /^es([-_]|$)/i.test(voice.language))
    .sort((a, b) => Number(isPremium(b)) - Number(isPremium(a)));
}

export function useSpeech() {
  const { voiceId } = usePreferences();
  const [voices, setVoices] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [wordIndex, setWordIndex] = useState(-1);
  const [error, setError] = useState("");
  const currentRun = useRef(0);

  useEffect(() => {
    let active = true;
    getSpanishVoices()
      .then((found) => active && setVoices(found))
      .catch((err) => console.warn("No se pudieron leer las voces:", err));
    return () => {
      active = false;
      currentRun.current++;
      Speech.stop();
    };
  }, []);

  const stop = () => {
    currentRun.current++;
    Speech.stop();
    setSpeaking(false);
    setWordIndex(-1);
  };

  /** Lee las palabras en orden e indica en wordIndex cuál está sonando. */
  const speak = async (words, voice = voiceId) => {
    if (!words.length) return;
    const run = ++currentRun.current;
    const isCurrent = () => run === currentRun.current;

    const starts = [];
    let text = "";
    for (const word of words) {
      if (text) text += " ";
      starts.push(text.length);
      text += word;
    }

    const finish = () => {
      if (!isCurrent()) return;
      setSpeaking(false);
      setWordIndex(-1);
    };

    setError("");
    setSpeaking(true);
    setWordIndex(-1);
    await Speech.stop();
    if (!isCurrent()) return;

    const chosen =
      voices.find((item) => item.identifier === voice) ?? voices[0];
    Speech.speak(text, {
      language: chosen?.language ?? "es-ES",
      voice: chosen?.identifier,
      rate: 0.75,
      pitch: 1.05,
      onBoundary: ({ charIndex }) => {
        if (isCurrent())
          setWordIndex(starts.findLastIndex((start) => start <= charIndex));
      },
      onDone: finish,
      onStopped: finish,
      onError: () => {
        if (!isCurrent()) return;
        finish();
        setError(
          "No se pudo reproducir la voz. Revisa que tu dispositivo tenga una voz en español."
        );
      },
    });
  };

  return { voices, speaking, wordIndex, error, speak, stop };
}
