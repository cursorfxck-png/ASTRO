/* ==========================================================================
   Build-time configuration

   ⚠️  SECURITY NOTE
   ASTRO is a pure front-end app, so any key shipped here is visible to anyone
   who opens DevTools. That is fine for local/personal use, but never deploy a
   public site with a key baked in — put it in Settings (it is stored only in
   your own browser) or proxy the API through a tiny server you control.
   ========================================================================== */

function viteEnv() {
  try {
    return import.meta.env || {}
  } catch {
    return {}
  }
}

/**
 * Never ship a credential in source. Paste a fresh key in Settings or provide
 * VITE_GEMINI_API_KEY for a private local build. Keys exposed in console logs
 * should be rotated rather than bundled again.
 */
export const BUNDLED_API_KEY = ""

export const ENV_API_KEY =
  viteEnv().VITE_GEMINI_API_KEY ||
  globalThis.__ASTRO_GEMINI_KEY__ ||
  BUNDLED_API_KEY

export const APP = {
  name: "ASTRO",
  tagline: "Task scheduler · Study planner · Notes",
  version: "1.1.0",
}
