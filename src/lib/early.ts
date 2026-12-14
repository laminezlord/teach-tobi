// The start screen is sent as ready-made HTML, so people can see and use it before React has loaded.
// A tiny script in layout.tsx remembers what they type or click in that gap, and the app picks it up here.

export type Early = { topic?: string; level?: string; lang?: string; demo?: boolean; focus?: string };

declare global {
  interface Window {
    tobiEarly?: Early;
  }
}

// What the student did before the app loaded, including which field they were in
export function readEarly(): Early {
  return { ...window.tobiEarly, focus: document.activeElement?.getAttribute("name") ?? undefined };
}

// The app is running now, so stop remembering
export function endEarly() {
  delete window.tobiEarly;
  document.documentElement.removeAttribute("data-starting");
}

// Runs before React, inlined in the page head
export const EARLY_BOOT_SCRIPT = `window.tobiEarly={};addEventListener("input",function(e){var w=window.tobiEarly,n=e.target.name;if(w&&(n==="topic"||n==="level"||n==="lang"))w[n]=e.target.value});addEventListener("click",function(e){if(window.tobiEarly&&e.target.closest&&e.target.closest("[data-demo]")){window.tobiEarly.demo=true;document.documentElement.setAttribute("data-starting","")}});`;
