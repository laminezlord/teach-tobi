"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Talking to Tobi with the browser's own speech tools (Web Speech API).
// Nothing is sent to our server: recognition and voices are handled by the browser.
// Support varies, so every feature checks first and the buttons hide where it's missing.

type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canListen(): boolean {
  return recognitionCtor() !== null;
}

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

// Dictation into a text box. While listening, what's heard is added after whatever was already typed.
export function useDictation({
  lang,
  text,
  setText,
}: {
  lang: string;
  text: string;
  setText: (t: string) => void;
}) {
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const textRef = useRef(text);
  useEffect(() => {
    textRef.current = text;
  }, [text]);

  const stop = useCallback(() => {
    rec.current?.stop();
  }, []);

  const start = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor || rec.current) return;
    const r = new Ctor();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    const before = textRef.current.trimEnd();
    let heard = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const piece = e.results[i][0].transcript;
        if (e.results[i].isFinal) heard += piece;
        else interim += piece;
      }
      const spoken = `${heard}${interim}`.trim();
      setText(before && spoken ? `${before} ${spoken}` : before || spoken);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed")
        setProblem("Your browser blocked the microphone. Allow it in the address bar to talk to Tobi.");
      else if (e.error === "no-speech") setProblem("Tobi didn't hear anything. Try again a bit closer to the mic.");
      else if (e.error !== "aborted") setProblem("Voice input stopped working. You can still type.");
    };
    r.onend = () => {
      rec.current = null;
      setListening(false);
    };
    rec.current = r;
    setProblem(null);
    setListening(true);
    try {
      r.start();
    } catch {
      rec.current = null;
      setListening(false);
    }
  }, [lang, setText]);

  useEffect(() => () => rec.current?.abort(), []);

  return { listening, problem, start, stop };
}

// Tobi's voice: a slightly higher, friendly pitch in the lesson's language if the device has one
export function speak(text: string, lang: string) {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const base = lang.split("-")[0];
  const voice =
    synth.getVoices().find((v) => v.lang === lang) ?? synth.getVoices().find((v) => v.lang.startsWith(base));
  if (voice) u.voice = voice;
  u.pitch = 1.15;
  u.rate = 1;
  synth.speak(u);
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}
