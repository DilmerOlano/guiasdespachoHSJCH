export function getDesktopApi() {
  if (typeof window === "undefined" || !window.api) {
    throw new Error("La API de escritorio no esta disponible. Reinicia la app desde Electron.");
  }

  return window.api;
}
