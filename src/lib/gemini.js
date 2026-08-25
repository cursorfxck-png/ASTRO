/* ==========================================================================
   Gemini REST client (browser-only, zero dependencies)

   Security: API keys travel in x-goog-api-key, never in the URL. This keeps
   keys out of failed-resource console lines, browser history and proxy logs.
   ========================================================================== */

const API_ROOT = "https://generativelanguage.googleapis.com/v1beta"
let cooldownUntil = 0

export class GeminiError extends Error {
  constructor(message, { status, code, body, rawMessage, retryAfterMs } = {}) {
    super(message)
    this.name = "GeminiError"
    this.status = status
    this.code = code
    this.body = body
    this.rawMessage = rawMessage || message
    this.retryAfterMs = retryAfterMs || 0
  }
}

export function credentialKind(secret = "") {
  const value = secret.trim()
  if (!value) return "none"
  if (/^AIza[0-9A-Za-z_-]{10,}$/.test(value)) return "api-key"
  if (/^(ya29\.|AQ\.|ey)/.test(value)) return "oauth"
  return "unknown"
}

function authFor(secret) {
  const value = secret.trim()
  if (credentialKind(value) === "oauth") {
    return { Authorization: `Bearer ${value}` }
  }
  return { "x-goog-api-key": value }
}

function url(path, query = "") {
  return `${API_ROOT}${path}${query ? `?${query}` : ""}`
}

const redact = (text = "") =>
  String(text)
    .replace(/AIza[0-9A-Za-z_-]+/g, "[redacted key]")
    .replace(/(?:ya29\.|AQ\.)[0-9A-Za-z._-]+/g, "[redacted token]")
    .replace(/https?:\/\/\S+/g, "the Gemini endpoint")
    .replace(/\s+/g, " ")
    .trim()

const compact = (text, max = 112) => {
  const clean = redact(text)
  if (clean.length <= max) return clean
  const slice = clean.slice(0, max - 1)
  const word = slice.lastIndexOf(" ")
  return `${slice.slice(0, word > max * 0.62 ? word : slice.length).trim()}…`
}

function parseDelay(value = "") {
  const seconds = /^([0-9.]+)s$/i.exec(String(value).trim())
  if (seconds) return Math.ceil(Number(seconds[1]) * 1000)
  const headerSeconds = Number(value)
  if (Number.isFinite(headerSeconds) && headerSeconds > 0)
    return Math.ceil(headerSeconds * 1000)
  const date = Date.parse(value)
  if (Number.isFinite(date)) return Math.max(0, date - Date.now())
  return 0
}

function retryDelay(res, body) {
  const header = parseDelay(res.headers.get("retry-after") || "")
  const detail = (body?.error?.details || []).find(
    (item) => item?.retryDelay || /RetryInfo/.test(item?.["@type"] || ""),
  )
  return header || parseDelay(detail?.retryDelay || "") || 30000
}

export function friendlyGeminiError(error) {
  if (error?.name === "AbortError") return "Request cancelled."
  if (error?.code === "NETWORK") return "Network unavailable. Check your connection."
  if (error?.code === "LOCAL_RATE_LIMIT") {
    const seconds = Math.max(1, Math.ceil(error.retryAfterMs / 1000))
    return `Rate limit cooling down · try again in ${seconds}s.`
  }
  if (error?.status === 429) {
    const seconds = Math.max(1, Math.ceil((error.retryAfterMs || 30000) / 1000))
    return `Gemini rate limit reached · try again in ${seconds}s.`
  }
  if (error?.status === 404)
    return "This model is unavailable. ASTRO will refresh and switch models."
  if (error?.status === 401)
    return "Gemini rejected this credential. Check the API key in Settings."
  if (error?.status === 403)
    return "This API key cannot use that Gemini model. Choose another model."
  if (error?.status === 400)
    return compact(error?.rawMessage || "Gemini could not read this request.")
  if (error?.status >= 500) return "Gemini is temporarily unavailable. Try again shortly."
  return compact(error?.rawMessage || error?.message || "Gemini request failed.")
}

async function readError(res) {
  let body = null
  let rawMessage = `${res.status} ${res.statusText}`
  try {
    const raw = await res.text()
    if (raw) {
      try {
        body = JSON.parse(raw)
        rawMessage = body?.error?.message || rawMessage
      } catch {
        rawMessage = raw
      }
    }
  } catch {
    /* Keep the HTTP status message. */
  }

  const delay = res.status === 429 ? retryDelay(res, body) : 0
  if (delay) cooldownUntil = Math.max(cooldownUntil, Date.now() + delay)
  const error = new GeminiError(rawMessage, {
    status: res.status,
    code: body?.error?.status,
    body,
    rawMessage,
    retryAfterMs: delay,
  })
  error.message = friendlyGeminiError(error)
  return error
}

async function safeFetch(input, init) {
  try {
    return await fetch(input, init)
  } catch (error) {
    if (error?.name === "AbortError") throw error
    throw new GeminiError("Network unavailable. Check your connection.", {
      code: "NETWORK",
      rawMessage: error?.message,
    })
  }
}

function assertContentReady() {
  const left = cooldownUntil - Date.now()
  if (left > 0) {
    throw new GeminiError("Rate limit cooling down.", {
      status: 429,
      code: "LOCAL_RATE_LIMIT",
      retryAfterMs: left,
    })
  }
}

/* ---------- models ------------------------------------------------------- */

export async function listModels(secret) {
  const res = await safeFetch(url("/models", "pageSize=200"), {
    headers: authFor(secret),
  })
  if (!res.ok) throw await readError(res)
  const data = await res.json()
  return data.models || []
}

/* ---------- request shaping ---------------------------------------------- */

export function toContents(messages) {
  return messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .filter((m) => (m.text && m.text.trim()) || m.attachments?.length)
    .map((m) => {
      const parts = []
      if (m.quote?.text) {
        parts.push({
          text: `The user highlighted this passage and is replying to it:\n"""\n${m.quote.text}\n"""`,
        })
      }
      for (const file of m.attachments || []) {
        if (file.dataBase64 && file.mimeType) {
          parts.push({ inlineData: { mimeType: file.mimeType, data: file.dataBase64 } })
        } else if (file.text) {
          parts.push({ text: `Attached file “${file.name}”:\n${file.text}` })
        }
      }
      if (m.text?.trim()) parts.push({ text: m.text })
      return { role: m.role === "assistant" ? "model" : "user", parts }
    })
    .filter((content) => content.parts.length)
}

function buildBody({ messages, systemInstruction, settings, model }) {
  const body = {
    contents: toContents(messages),
    generationConfig: {
      temperature: settings.temperature ?? 0.7,
      topP: 0.95,
      maxOutputTokens: settings.maxOutputTokens ?? 4096,
    },
    safetySettings: [
      "HARM_CATEGORY_HARASSMENT",
      "HARM_CATEGORY_HATE_SPEECH",
      "HARM_CATEGORY_SEXUALLY_EXPLICIT",
      "HARM_CATEGORY_DANGEROUS_CONTENT",
    ].map((category) => ({ category, threshold: "BLOCK_ONLY_HIGH" })),
  }
  if (systemInstruction) body.systemInstruction = { parts: [{ text: systemInstruction }] }
  if (settings.webGrounding) body.tools = [{ googleSearch: {} }]
  if (model?.thinking) {
    body.generationConfig.thinkingConfig = {
      thinkingBudget: settings.thinking ? -1 : 0,
    }
  }
  return body
}

function extractText(chunk) {
  const parts = chunk?.candidates?.[0]?.content?.parts || []
  return parts.map((part) => part.text || "").join("")
}

function extractSources(chunk) {
  const chunks = chunk?.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  return chunks
    .map((item) => item.web && { title: item.web.title, url: item.web.uri })
    .filter(Boolean)
}

/* ---------- SSE streaming ------------------------------------------------ */

export async function streamChat({
  secret,
  modelId,
  model,
  messages,
  systemInstruction,
  settings,
  signal,
  onDelta,
}) {
  assertContentReady()
  const res = await safeFetch(
    url(`/models/${encodeURIComponent(modelId)}:streamGenerateContent`, "alt=sse"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authFor(secret) },
      body: JSON.stringify(buildBody({ messages, systemInstruction, settings, model })),
      signal,
    },
  )
  if (!res.ok) throw await readError(res)
  if (!res.body) throw new GeminiError("This browser cannot stream responses.")

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let full = ""
  const sources = []
  let usage = null
  let finishReason = null

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split("\n")
    buffer = lines.pop() ?? ""

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed.startsWith("data:")) continue
      const payload = trimmed.slice(5).trim()
      if (!payload || payload === "[DONE]") continue
      let chunk
      try {
        chunk = JSON.parse(payload)
      } catch {
        continue
      }
      if (chunk.promptFeedback?.blockReason) {
        throw new GeminiError(
          `Blocked by safety filters (${chunk.promptFeedback.blockReason}).`,
        )
      }
      const delta = extractText(chunk)
      if (delta) {
        full += delta
        onDelta?.(delta, full)
      }
      for (const source of extractSources(chunk)) {
        if (!sources.some((item) => item.url === source.url)) sources.push(source)
      }
      if (chunk.usageMetadata) usage = chunk.usageMetadata
      if (chunk.candidates?.[0]?.finishReason)
        finishReason = chunk.candidates[0].finishReason
    }
  }

  return { text: full, sources, usage, finishReason }
}

/* ---------- one-shot utilities ------------------------------------------ */

export async function generateOnce({
  secret,
  modelId,
  prompt,
  systemInstruction,
  temperature = 0.4,
  maxOutputTokens = 256,
  signal,
}) {
  assertContentReady()
  const res = await safeFetch(
    url(`/models/${encodeURIComponent(modelId)}:generateContent`),
    {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authFor(secret) },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        ...(systemInstruction
          ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
          : {}),
        generationConfig: { temperature, maxOutputTokens },
      }),
      signal,
    },
  )
  if (!res.ok) throw await readError(res)
  return extractText(await res.json()).trim()
}

export async function countTokens({ secret, modelId, messages }) {
  assertContentReady()
  const res = await safeFetch(url(`/models/${encodeURIComponent(modelId)}:countTokens`), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authFor(secret) },
    body: JSON.stringify({ contents: toContents(messages) }),
  })
  if (!res.ok) throw await readError(res)
  return (await res.json()).totalTokens ?? null
}

export function fileToInlinePart(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`))
    reader.onload = () => {
      const result = String(reader.result || "")
      resolve({
        name: file.name,
        size: file.size,
        mimeType: file.type || "application/octet-stream",
        dataBase64: result.slice(result.indexOf(",") + 1),
      })
    }
    reader.readAsDataURL(file)
  })
}
