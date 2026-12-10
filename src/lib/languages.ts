// Languages Tobi can learn in. The app's buttons stay in English; Tobi plans, chats and reports in the chosen language.

export type Language = {
  code: string;
  name: string; // in English, for the AI prompts
  native: string; // as speakers write it, for the picker
  speech: string; // BCP 47 tag for the browser's speech tools
  dir: "ltr" | "rtl";
};

export const LANGUAGES: Language[] = [
  { code: "en", name: "English", native: "English", speech: "en-GB", dir: "ltr" },
  { code: "fr", name: "French", native: "Français", speech: "fr-FR", dir: "ltr" },
  { code: "es", name: "Spanish", native: "Español", speech: "es-ES", dir: "ltr" },
  { code: "pt", name: "Portuguese", native: "Português", speech: "pt-BR", dir: "ltr" },
  { code: "ar", name: "Arabic", native: "العربية", speech: "ar-SA", dir: "rtl" },
  { code: "hi", name: "Hindi", native: "हिन्दी", speech: "hi-IN", dir: "ltr" },
  { code: "sw", name: "Swahili", native: "Kiswahili", speech: "sw-KE", dir: "ltr" },
  { code: "yo", name: "Yoruba", native: "Yorùbá", speech: "yo-NG", dir: "ltr" },
];

export function language(code: unknown): Language {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

// One line for the prompts, so every AI call uses the same wording
export function languageRule(code: unknown): string {
  const l = language(code);
  return l.code === "en"
    ? "Write everything in English."
    : `Write everything the student will see in ${l.name} (${l.native}), in natural, simple language. Use the subject terms a ${l.name}-speaking classroom would use, and keep standard symbols and formulas as they are.`;
}
