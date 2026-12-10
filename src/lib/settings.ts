// Reading settings: larger text, a dyslexia-friendly mode and high contrast.
// They're saved on this device and applied as attributes on <html>, which globals.css styles.
// The same keys are read by a tiny script in layout.tsx before the page paints, so nothing jumps.

export type Settings = { largeText: boolean; dyslexia: boolean; contrast: boolean };

export const SETTINGS_KEY = "tobi:settings";

export const SETTING_ATTRS: Record<keyof Settings, string> = {
  largeText: "data-large-text",
  dyslexia: "data-dyslexia",
  contrast: "data-contrast",
};

export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
    return { largeText: raw.largeText === true, dyslexia: raw.dyslexia === true, contrast: raw.contrast === true };
  } catch {
    return { largeText: false, dyslexia: false, contrast: false };
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // Storage blocked: the setting still applies until the page closes
  }
  applySettings(s);
}

export function applySettings(s: Settings) {
  const root = document.documentElement;
  for (const key of Object.keys(SETTING_ATTRS) as (keyof Settings)[]) {
    root.toggleAttribute(SETTING_ATTRS[key], s[key]);
  }
}

// Runs before React, inlined in the page head
export const SETTINGS_BOOT_SCRIPT = `try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(SETTINGS_KEY)})||"{}");var r=document.documentElement;${(
  Object.keys(SETTING_ATTRS) as (keyof Settings)[]
)
  .map((k) => `if(s.${k}===true)r.setAttribute("${SETTING_ATTRS[k]}","")`)
  .join(";")}}catch(e){}`;
