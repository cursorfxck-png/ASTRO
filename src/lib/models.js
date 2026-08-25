/* ==========================================================================
   Gemini conversational model catalogue

   The live API is authoritative. Curated entries provide useful offline copy,
   but once a key returns a catalogue ASTRO only exposes models that key can
   actually call for text generation. Image/TTS/embedding/live-only models are
   deliberately excluded from the chat picker.
   ========================================================================== */

export const FAMILY = {
  g3: "Gemini 3",
  g25: "Gemini 2.5",
  g20: "Gemini 2.0",
  g15: "Gemini 1.5",
  other: "Other",
}

export const FALLBACK_MODELS = [
  {
    id: "gemini-3-pro-preview",
    label: "Gemini 3 Pro",
    family: FAMILY.g3,
    blurb: "Deepest reasoning. Best for study plans and long documents.",
    thinking: true,
    vision: true,
    badge: "Smartest",
  },
  {
    id: "gemini-flash-latest",
    label: "Gemini Flash (latest)",
    family: FAMILY.g3,
    blurb: "Always points at the newest fast conversational model.",
    thinking: true,
    vision: true,
    badge: "Auto",
  },
  {
    id: "gemini-2.5-pro",
    label: "Gemini 2.5 Pro",
    family: FAMILY.g25,
    blurb: "Strong reasoning with a long context window.",
    thinking: true,
    vision: true,
  },
  {
    id: "gemini-2.5-flash",
    label: "Gemini 2.5 Flash",
    family: FAMILY.g25,
    blurb: "The daily driver — quick, efficient and thinking-capable.",
    thinking: true,
    vision: true,
    badge: "Balanced",
  },
  {
    id: "gemini-2.5-flash-lite",
    label: "Gemini 2.5 Flash-Lite",
    family: FAMILY.g25,
    blurb: "Lowest latency for short clean-ups and utility work.",
    thinking: false,
    vision: true,
    badge: "Fastest",
  },
  {
    id: "gemini-2.0-flash",
    label: "Gemini 2.0 Flash",
    family: FAMILY.g20,
    blurb: "Reliable general-purpose conversational model.",
    thinking: false,
    vision: true,
  },
  {
    id: "gemini-2.0-flash-lite",
    label: "Gemini 2.0 Flash-Lite",
    family: FAMILY.g20,
    blurb: "Cost-optimised variant of 2.0 Flash.",
    thinking: false,
    vision: true,
  },
  {
    id: "gemini-1.5-pro",
    label: "Gemini 1.5 Pro",
    family: FAMILY.g15,
    blurb: "Legacy long-context model.",
    thinking: false,
    vision: true,
  },
  {
    id: "gemini-1.5-flash",
    label: "Gemini 1.5 Flash",
    family: FAMILY.g15,
    blurb: "Legacy fast model.",
    thinking: false,
    vision: true,
  },
  {
    id: "gemini-1.5-flash-8b",
    label: "Gemini 1.5 Flash-8B",
    family: FAMILY.g15,
    blurb: "Small legacy model.",
    thinking: false,
    vision: true,
  },
]

export const DEFAULT_MODEL_ID = "gemini-3-pro-preview"

/* These can appear in models.list and may even advertise generateContent, but
   they are not text-chat streaming models. Showing them caused the image
   preview 404 reported in the browser console. */
const NON_CHAT_MODEL =
  /(?:^|[-_.])(image|imagen|veo|tts|embedding|embed|aqa|robotics|computer-use|native-audio|live)(?:[-_.]|$)/i

export const isChatModelId = (id = "") =>
  /^gemini/i.test(id) && !NON_CHAT_MODEL.test(id)

const prettify = (id) =>
  id
    .replace(/^models\//, "")
    .replace(/-/g, " ")
    .replace(/\bgemini\b/i, "Gemini")
    .replace(/\b(pro|flash|lite|preview|latest|exp|thinking)\b/gi, (m) =>
      m.charAt(0).toUpperCase() + m.slice(1).toLowerCase(),
    )
    .replace(/\s+/g, " ")
    .trim()

const familyOf = (id) => {
  if (/gemini-3|flash-latest|pro-latest/.test(id)) return FAMILY.g3
  if (/2\.5/.test(id)) return FAMILY.g25
  if (/2\.0/.test(id)) return FAMILY.g20
  if (/1\.5/.test(id)) return FAMILY.g15
  return FAMILY.other
}

/** Merge models.list into curated metadata. A non-empty live response switches
 * the picker from optimistic offline mode to key-specific mode. */
export function mergeModels(liveModels = []) {
  const rawLive = Array.isArray(liveModels) ? liveModels : []
  const liveCatalogueKnown = rawLive.some((m) => m?.name)
  const curated = new Map(FALLBACK_MODELS.map((m) => [m.id, m]))
  const byId = liveCatalogueKnown
    ? new Map()
    : new Map(FALLBACK_MODELS.map((m) => [m.id, { ...m, live: false }]))

  for (const raw of rawLive) {
    const id = String(raw.name || "").replace(/^models\//, "")
    const methods = raw.supportedGenerationMethods || []
    if (!isChatModelId(id)) continue
    if (!methods.includes("generateContent")) continue

    const existing = curated.get(id)
    byId.set(id, {
      id,
      label: existing?.label || raw.displayName || prettify(id),
      family: existing?.family || familyOf(id),
      blurb: existing?.blurb || raw.description || "Conversational Gemini model.",
      thinking: existing?.thinking ?? /2\.5|gemini-3|thinking/.test(id),
      vision: existing?.vision ?? true,
      badge: existing?.badge,
      inputTokenLimit: raw.inputTokenLimit,
      outputTokenLimit: raw.outputTokenLimit,
      live: true,
    })
  }

  /* A malformed/empty catalogue should not leave the UI unusable. */
  if (!byId.size) {
    for (const model of FALLBACK_MODELS) byId.set(model.id, { ...model, live: false })
  }

  const order = [FAMILY.g3, FAMILY.g25, FAMILY.g20, FAMILY.g15, FAMILY.other]
  return [...byId.values()].sort(
    (a, b) =>
      order.indexOf(a.family) - order.indexOf(b.family) ||
      a.label.localeCompare(b.label),
  )
}

export function groupByFamily(models) {
  const groups = new Map()
  for (const model of models) {
    if (!groups.has(model.family)) groups.set(model.family, [])
    groups.get(model.family).push(model)
  }
  return [...groups.entries()].map(([family, items]) => ({ family, items }))
}

export function pickFallbackModel(models, excludeId = "") {
  const catalogue = Array.isArray(models) ? models : []
  const liveKnown = catalogue.some((m) => m.live)
  const available = catalogue.filter(
    (m) => m.id !== excludeId && isChatModelId(m.id) && (!liveKnown || m.live),
  )
  const preferred = [
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-2.0-flash",
    "gemini-2.5-pro",
  ]
  for (const id of preferred) {
    const exact = available.find((m) => m.id === id)
    if (exact) return exact
  }
  return (
    available.find((m) => /flash/i.test(m.id) && !/lite/i.test(m.id)) ||
    available.find((m) => /flash/i.test(m.id)) ||
    available[0] ||
    null
  )
}

export function findModel(models, id) {
  return (
    models.find((m) => m.id === id) ||
    pickFallbackModel(models) ||
    FALLBACK_MODELS[0]
  )
}
