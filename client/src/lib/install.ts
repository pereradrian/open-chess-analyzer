import { useSyncExternalStore } from "react";

/** Only in browsers based on Chromium, and not in TypeScript's types yet */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

/** How this browser installs the app; null if it cannot, or already did */
export type InstallMode = "prompt" | "ios" | null;

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches;

// iPads say they are Macs, which have no touch screen
const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);

let promptEvent: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setPromptEvent(event: BeforeInstallPromptEvent | null) {
  promptEvent = event;
  listeners.forEach(listener => listener());
}

/** Call it when the page starts: the browser may offer to install early on */
export function setUpInstall(): void {
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault(); // The app shows its own button
    setPromptEvent(event as BeforeInstallPromptEvent);
  });
  window.addEventListener("appinstalled", () => setPromptEvent(null));

  // Once installed, ask the browser not to clear the saved games
  if (isStandalone()) navigator.storage?.persist?.().catch(() => {});

  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    // After the page has loaded, to not compete with it
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(error => {
        console.warn("The app will not open without a connection:", error);
      });
    });
  }
}

export function showInstallPrompt(): void {
  promptEvent?.prompt();
  setPromptEvent(null); // It works only once; the browser sends another
}

function getMode(): InstallMode {
  if (isStandalone()) return null;
  if (promptEvent) return "prompt";
  return isIos() ? "ios" : null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useInstallMode = () => useSyncExternalStore(subscribe, getMode);
