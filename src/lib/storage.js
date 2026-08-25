/* ==========================================================================
   ASTRO local persistence layer
   No login, no server. The browser IS the database.

   Everything lives under the `astro.v1.` namespace so it is easy to inspect in
   DevTools > Application > Local Storage:

     astro.v1.identity   { userId, interfaceId, deviceId, createdAt, sessions }
     astro.v1.settings   { model, temperature, streaming, theme, ... }
     astro.v1.apiKey     the Gemini key (kept in its own slot so it can be
                         wiped without destroying your work)
     astro.v1.chats      [{ id, title, pinned, createdAt, updatedAt, messages }]
     astro.v1.tasks      [{ id, title, due, priority, done, subject, ... }]
     astro.v1.notes      [{ id, title, body, tags, source, createdAt }]
     astro.v1.plans      [{ id, title, goal, sessions[] }]
     astro.v1.ui         { activeChatId, panel, sidebarOpen, mobileNavOpen, ... }
   ========================================================================== */

const NS = "astro.v1."
export const KEYS = {
  identity: NS + "identity",
  settings: NS + "settings",
  apiKey: NS + "apiKey",
  chats: NS + "chats",
  tasks: NS + "tasks",
  notes: NS + "notes",
  plans: NS + "plans",
  ui: NS + "ui",
}

/* ---------- tiny helpers -------------------------------------------------- */

export const uid = (prefix = "id") => {
  const rnd =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  return `${prefix}_${rnd.replace(/-/g, "").slice(0, 20)}`
}

const hasLS = (() => {
  try {
    const k = NS + "probe"
    localStorage.setItem(k, "1")
    localStorage.removeItem(k)
    return true
  } catch {
    return false
  }
})()

/** In-memory fallback so the app still runs in private/blocked contexts. */
const memory = new Map()

export function read(key, fallback) {
  try {
    const raw = hasLS ? localStorage.getItem(key) : memory.get(key)
    if (raw == null) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function write(key, value) {
  const raw = JSON.stringify(value)
  try {
    if (hasLS) localStorage.setItem(key, raw)
    else memory.set(key, raw)
  } catch (err) {
    // Quota exceeded: drop the oldest chats and retry once.
    if (key === KEYS.chats && Array.isArray(value) && value.length > 8) {
      try {
        localStorage.setItem(key, JSON.stringify(value.slice(0, 8)))
        return
      } catch {
        /* fall through */
      }
    }
    console.warn("[astro] could not persist", key, err)
  }
}

export const storageAvailable = hasLS

/* ---------- identity ----------------------------------------------------- */

export function loadIdentity() {
  const existing = read(KEYS.identity, null)
  const now = new Date().toISOString()

  if (existing?.userId) {
    const next = {
      ...existing,
      // A fresh interface id every time the app boots — useful for telemetry
      // and for keeping two open tabs apart.
      interfaceId: uid("iface"),
      sessions: (existing.sessions || 0) + 1,
      lastSeenAt: now,
    }
    write(KEYS.identity, next)
    return next
  }

  const fresh = {
    userId: uid("user"),
    deviceId: uid("device"),
    interfaceId: uid("iface"),
    displayName: "You",
    createdAt: now,
    lastSeenAt: now,
    sessions: 1,
  }
  write(KEYS.identity, fresh)
  return fresh
}

/* ---------- defaults ----------------------------------------------------- */

export const DEFAULT_SETTINGS = {
  model: "gemini-3-pro-preview",
  temperature: 0.7,
  maxOutputTokens: 4096,
  streaming: true,
  thinking: true,
  webGrounding: false,
  theme: "dark",
  personalize: true,
  autoCreateNotes: true,
  autoCreateTasks: true,
  sendOnEnter: true,
  studentProfile: {
    name: "",
    goal: "",
    subjects: [],
    dailyHours: 3,
    examDate: "",
  },
}

export const DEFAULT_UI = {
  activeChatId: null,
  panel: "chat",
  /* Desktop collapse and mobile drawer are deliberately independent. */
  sidebarOpen: true,
  mobileNavOpen: false,
  detailsOpen: true,
}

/* ---------- whole-workspace import / export ------------------------------ */

export function exportWorkspace() {
  return {
    kind: "astro-workspace",
    version: 1,
    exportedAt: new Date().toISOString(),
    identity: read(KEYS.identity, null),
    settings: read(KEYS.settings, DEFAULT_SETTINGS),
    chats: read(KEYS.chats, []),
    tasks: read(KEYS.tasks, []),
    notes: read(KEYS.notes, []),
    plans: read(KEYS.plans, []),
    ui: read(KEYS.ui, DEFAULT_UI),
  }
}

export function importWorkspace(blob) {
  if (!blob || blob.kind !== "astro-workspace")
    throw new Error("That file is not an ASTRO workspace export.")
  if (blob.identity) write(KEYS.identity, blob.identity)
  if (blob.settings) write(KEYS.settings, blob.settings)
  if (blob.chats) write(KEYS.chats, blob.chats)
  if (blob.tasks) write(KEYS.tasks, blob.tasks)
  if (blob.notes) write(KEYS.notes, blob.notes)
  if (blob.plans) write(KEYS.plans, blob.plans)
  if (blob.ui) write(KEYS.ui, blob.ui)
}

export function wipeWorkspace({ keepKey = true } = {}) {
  const key = read(KEYS.apiKey, null)
  Object.values(KEYS).forEach((k) => {
    try {
      hasLS ? localStorage.removeItem(k) : memory.delete(k)
    } catch {
      /* ignore */
    }
  })
  if (keepKey && key) write(KEYS.apiKey, key)
}
