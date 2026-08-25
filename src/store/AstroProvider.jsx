/* ==========================================================================
   ASTRO store — one context that owns every piece of state and every write to
   localStorage. Components stay dumb and just call actions.
   ========================================================================== */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  DEFAULT_SETTINGS,
  DEFAULT_UI,
  KEYS,
  exportWorkspace,
  importWorkspace,
  loadIdentity,
  read,
  storageAvailable,
  uid,
  wipeWorkspace,
  write,
} from "../lib/storage.js"
import { ENV_API_KEY } from "../lib/config.js"
import {
  FALLBACK_MODELS,
  DEFAULT_MODEL_ID,
  findModel,
  mergeModels,
  pickFallbackModel,
} from "../lib/models.js"
import {
  GeminiError,
  credentialKind,
  friendlyGeminiError,
  listModels,
  streamChat,
} from "../lib/gemini.js"
import { buildSystemInstruction, parseActions } from "../lib/astro.js"
import { firstLine } from "../lib/markdown.jsx"

const AstroContext = createContext(null)
export const useAstro = () => useContext(AstroContext)

const newChat = () => ({
  id: uid("chat"),
  title: "New AI chat",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  pinned: false,
  messages: [],
})

export function AstroProvider({ children }) {
  /* ---------- hydrate everything up-front (pre-load) ---------- */
  const [identity] = useState(loadIdentity)
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...read(KEYS.settings, {}),
  }))
  const [apiKey, setApiKeyState] = useState(() => read(KEYS.apiKey, ENV_API_KEY))
  const [chats, setChats] = useState(() => {
    const stored = read(KEYS.chats, [])
    return stored.length ? stored : [newChat()]
  })
  const [tasks, setTasks] = useState(() => read(KEYS.tasks, []))
  const [notes, setNotes] = useState(() => read(KEYS.notes, []))
  const [plans, setPlans] = useState(() => read(KEYS.plans, []))
  const [ui, setUi] = useState(() => {
    const stored = read(KEYS.ui, {})
    /* v1 used sidebarOpen for the mobile drawer too. On first v2 boot restore
       the desktop sidebar, then keep the new mobile state ephemeral. */
    const legacyNav = !Object.prototype.hasOwnProperty.call(stored, "mobileNavOpen")
    return {
      ...DEFAULT_UI,
      ...stored,
      sidebarOpen: legacyNav ? true : (stored.sidebarOpen ?? true),
      mobileNavOpen: false,
    }
  })
  const [models, setModels] = useState(() => mergeModels([]))
  const [busy, setBusy] = useState(false)
  const [toasts, setToasts] = useState([])
  const abortRef = useRef(null)
  const toastTimers = useRef(new Map())

  /* ---------- persistence ---------- */
  useEffect(() => write(KEYS.settings, settings), [settings])
  useEffect(() => write(KEYS.apiKey, apiKey), [apiKey])
  useEffect(() => write(KEYS.chats, chats), [chats])
  useEffect(() => write(KEYS.tasks, tasks), [tasks])
  useEffect(() => write(KEYS.notes, notes), [notes])
  useEffect(() => write(KEYS.plans, plans), [plans])
  useEffect(() => write(KEYS.ui, ui), [ui])

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme || "dark"
  }, [settings.theme])

  /* ---------- concise, dismissible toasts ---------- */
  const dismissToast = useCallback((id) => {
    clearTimeout(toastTimers.current.get(id))
    toastTimers.current.delete(id)
    setToasts((items) => items.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback((message, kind = "ok") => {
    const fullText = String(message || "Done").replace(/\s+/g, " ").trim()
    const limit = kind === "err" ? 108 : 92
    let text = fullText
    if (text.length > limit) {
      const slice = text.slice(0, limit - 1)
      const cut = slice.lastIndexOf(" ")
      text = `${slice.slice(0, cut > limit * 0.62 ? cut : slice.length).trim()}…`
    }
    const id = uid("toast")
    setToasts((items) => [...items, { id, text, fullText, kind }].slice(-3))
    const timer = setTimeout(
      () => {
        toastTimers.current.delete(id)
        setToasts((items) => items.filter((item) => item.id !== id))
      },
      kind === "err" ? 6400 : 3600,
    )
    toastTimers.current.set(id, timer)
    return id
  }, [])

  useEffect(
    () => () => {
      for (const timer of toastTimers.current.values()) clearTimeout(timer)
      toastTimers.current.clear()
    },
    [],
  )

  /* ---------- active chat ---------- */
  const activeChat = useMemo(
    () => chats.find((c) => c.id === ui.activeChatId) || chats[0],
    [chats, ui.activeChatId],
  )

  useEffect(() => {
    if (activeChat && ui.activeChatId !== activeChat.id)
      setUi((u) => ({ ...u, activeChatId: activeChat.id }))
  }, [activeChat, ui.activeChatId])

  const patchChat = useCallback((chatId, patch) => {
    setChats((list) =>
      list.map((c) =>
        c.id === chatId
          ? {
              ...c,
              ...(typeof patch === "function" ? patch(c) : patch),
              updatedAt: new Date().toISOString(),
            }
          : c,
      ),
    )
  }, [])

  const patchMessage = useCallback((chatId, msgId, patch) => {
    setChats((list) =>
      list.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId
                  ? { ...m, ...(typeof patch === "function" ? patch(m) : patch) }
                  : m,
              ),
            }
          : c,
      ),
    )
  }, [])

  /* ---------- model catalogue ---------- */
  const refreshModels = useCallback(
    async ({ silent = true, secret = apiKey } = {}) => {
      if (!secret) return
      try {
        const live = await listModels(secret)
        const merged = mergeModels(live)
        setModels(merged)
        setSettings((current) => {
          if (merged.some((item) => item.id === current.model)) return current
          const fallback = pickFallbackModel(merged)
          return fallback ? { ...current, model: fallback.id } : current
        })
        if (!silent) toast(`Ready · ${merged.filter((item) => item.live).length} chat models`)
      } catch (err) {
        setModels(mergeModels([]))
        if (!silent) toast(friendlyGeminiError(err), "err")
      }
    },
    [apiKey, toast],
  )

  useEffect(() => {
    refreshModels({ silent: true })
  }, [refreshModels])

  const model = useMemo(
    () => findModel(models, settings.model || DEFAULT_MODEL_ID),
    [models, settings.model],
  )

  /* ---------- saving model actions locally ---------- */
  const applyActions = useCallback(
    (actions) => {
      const saved = []
      for (const a of actions) {
        if (a.kind === "task" || a.kind === "event") {
          setTasks((t) => [a.payload, ...t])
          saved.push({ kind: "task", id: a.payload.id, label: a.payload.title })
        } else if (a.kind === "note") {
          setNotes((n) => [a.payload, ...n])
          saved.push({ kind: "note", id: a.payload.id, label: a.payload.title })
        } else if (a.kind === "plan") {
          setPlans((p) => [a.payload, ...p])
          const tasksFromPlan = a.payload.sessions
            .filter((s) => s.date)
            .map((s) => ({
              id: uid("task"),
              title: `${s.subject ? `${s.subject}: ` : ""}${s.focus || "Study session"}`,
              notes: s.method ? `Method: ${s.method}` : "",
              due: s.start ? `${s.date}T${s.start}` : s.date,
              priority: "medium",
              subject: s.subject || "",
              estimateMins: s.durationMins || 60,
              done: false,
              planId: a.payload.id,
              source: "astro-plan",
              createdAt: new Date().toISOString(),
            }))
          if (tasksFromPlan.length) setTasks((t) => [...tasksFromPlan, ...t])
          saved.push({ kind: "plan", id: a.payload.id, label: a.payload.title })
        }
      }
      return saved
    },
    [setTasks, setNotes, setPlans],
  )

  /* ---------- the main send loop ---------- */
  const send = useCallback(
    async ({ text, attachments = [], quote = null, chatId } = {}) => {
      const body = (text || "").trim()
      if (!body && !attachments.length) return
      if (!apiKey) {
        toast("Add your Gemini API key in Settings first", "err")
        setUi((u) => ({ ...u, modal: "settings" }))
        return
      }

      const targetId = chatId || activeChat?.id
      const userMsg = {
        id: uid("msg"),
        role: "user",
        text: body,
        attachments,
        quote,
        createdAt: new Date().toISOString(),
      }
      const botMsg = {
        id: uid("msg"),
        role: "assistant",
        text: "",
        status: "thinking",
        modelId: model.id,
        modelLabel: model.label,
        createdAt: new Date().toISOString(),
      }

      const history = [...(activeChat?.messages || []), userMsg]
      patchChat(targetId, (c) => ({ messages: [...c.messages, userMsg, botMsg] }))
      setBusy(true)

      const controller = new AbortController()
      abortRef.current = controller
      const started = performance.now()
      let firstToken = true

      try {
        let requestModel = model
        const runStream = (candidate) =>
          streamChat({
            secret: apiKey,
            modelId: candidate.id,
            model: candidate,
            messages: history,
            systemInstruction: buildSystemInstruction({
              settings,
              identity,
              tasks,
              notes,
            }),
            settings,
            signal: controller.signal,
            onDelta: (_, full) => {
              if (firstToken) {
                firstToken = false
                patchMessage(targetId, botMsg.id, { status: "streaming" })
              }
              patchMessage(targetId, botMsg.id, { text: full })
            },
          })

        let result
        try {
          result = await runStream(requestModel)
        } catch (initialError) {
          if (!(initialError instanceof GeminiError) || initialError.status !== 404)
            throw initialError

          let refreshed
          try {
            const live = await listModels(apiKey)
            refreshed = mergeModels(live)
            setModels(refreshed)
          } catch {
            throw initialError
          }
          const fallback = pickFallbackModel(refreshed, requestModel.id)
          if (!fallback) throw initialError

          requestModel = fallback
          setSettings((current) => ({ ...current, model: fallback.id }))
          patchMessage(targetId, botMsg.id, {
            modelId: fallback.id,
            modelLabel: fallback.label,
            status: "thinking",
            error: null,
          })
          toast(`Model unavailable · switched to ${fallback.label}`, "err")
          result = await runStream(fallback)
        }

        const { text: raw, sources } = result

        const { text: clean, actions } = parseActions(raw)
        const allowed =
          settings.autoCreateTasks || settings.autoCreateNotes ? actions : []
        const saved = applyActions(allowed)

        patchMessage(targetId, botMsg.id, {
          text: clean || raw,
          status: "done",
          sources,
          saved,
          elapsedMs: Math.round(performance.now() - started),
        })
        if (saved.length) {
          const kinds = saved.map((s) => s.kind)
          toast(
            `Saved ${saved.length} item${saved.length > 1 ? "s" : ""} · ${[
              ...new Set(kinds),
            ].join(", ")}`,
          )
        }

        /* Local title: avoids a second quota-consuming request to a hard-coded
           model that may not exist for this key. */
        const chatNow = read(KEYS.chats, []).find((c) => c.id === targetId)
        if (!chatNow || /^new ai chat$/i.test(chatNow.title || "")) {
          patchChat(targetId, { title: firstLine(body, 42) || "New AI chat" })
        }
      } catch (err) {
        const aborted = err?.name === "AbortError"
        const friendly = aborted ? null : friendlyGeminiError(err)
        patchMessage(targetId, botMsg.id, (m) => ({
          status: aborted ? "done" : "error",
          text: m.text,
          error: friendly,
          stopped: aborted,
          elapsedMs: Math.round(performance.now() - started),
        }))
        if (!aborted) toast(friendly, "err")
      } finally {
        abortRef.current = null
        setBusy(false)
      }
    },
    [
      apiKey,
      activeChat,
      model,
      settings,
      identity,
      tasks,
      notes,
      models,
      patchChat,
      patchMessage,
      applyActions,
      toast,
    ],
  )

  const stop = useCallback(() => {
    abortRef.current?.abort()
    setBusy(false)
  }, [])

  const regenerate = useCallback(() => {
    if (!activeChat || busy) return
    const msgs = [...activeChat.messages]
    while (msgs.length && msgs[msgs.length - 1].role === "assistant") msgs.pop()
    const last = msgs[msgs.length - 1]
    if (!last) return
    patchChat(activeChat.id, { messages: msgs.slice(0, -1) })
    setTimeout(
      () =>
        send({
          text: last.text,
          attachments: last.attachments,
          quote: last.quote,
          chatId: activeChat.id,
        }),
      30,
    )
  }, [activeChat, busy, patchChat, send])

  /* ---------- chat management ---------- */
  const createChat = useCallback(() => {
    const c = newChat()
    setChats((list) => [c, ...list])
    setUi((u) => ({ ...u, activeChatId: c.id, panel: "chat" }))
    return c
  }, [])

  const openChat = useCallback(
    (id) => setUi((u) => ({ ...u, activeChatId: id, panel: "chat" })),
    [],
  )

  const deleteChat = useCallback(
    (id) => {
      setChats((list) => {
        const next = list.filter((c) => c.id !== id)
        return next.length ? next : [newChat()]
      })
      toast("Chat deleted")
    },
    [toast],
  )

  const renameChat = useCallback(
    (id, title) => patchChat(id, { title: title || "Untitled" }),
    [patchChat],
  )

  const clearChat = useCallback(
    (id) => patchChat(id, { messages: [], title: "New AI chat" }),
    [patchChat],
  )

  /* ---------- tasks / notes / plans ---------- */
  const addTask = useCallback((partial) => {
    const task = {
      id: uid("task"),
      title: "Untitled task",
      notes: "",
      due: "",
      priority: "medium",
      subject: "",
      estimateMins: 30,
      done: false,
      source: "manual",
      createdAt: new Date().toISOString(),
      ...partial,
    }
    setTasks((t) => [task, ...t])
    return task
  }, [])
  const updateTask = useCallback(
    (id, patch) =>
      setTasks((t) => t.map((x) => (x.id === id ? { ...x, ...patch } : x))),
    [],
  )
  const toggleTask = useCallback(
    (id) =>
      setTasks((t) =>
        t.map((x) =>
          x.id === id
            ? {
                ...x,
                done: !x.done,
                completedAt: !x.done ? new Date().toISOString() : null,
              }
            : x,
        ),
      ),
    [],
  )
  const deleteTask = useCallback(
    (id) => setTasks((t) => t.filter((x) => x.id !== id)),
    [],
  )

  const addNote = useCallback((partial) => {
    const note = {
      id: uid("note"),
      title: "Untitled note",
      body: "",
      tags: [],
      source: "manual",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...partial,
    }
    setNotes((n) => [note, ...n])
    return note
  }, [])
  const updateNote = useCallback(
    (id, patch) =>
      setNotes((n) =>
        n.map((x) =>
          x.id === id
            ? { ...x, ...patch, updatedAt: new Date().toISOString() }
            : x,
        ),
      ),
    [],
  )
  const deleteNote = useCallback(
    (id) => setNotes((n) => n.filter((x) => x.id !== id)),
    [],
  )
  const deletePlan = useCallback(
    (id) => setPlans((p) => p.filter((x) => x.id !== id)),
    [],
  )

  /* ---------- workspace level ---------- */
  const setApiKey = useCallback(
    (key) => {
      const clean = key.trim()
      setApiKeyState(clean)
      if (clean)
        setTimeout(() => refreshModels({ silent: false, secret: clean }), 60)
    },
    [refreshModels],
  )

  const download = useCallback((filename, data, type = "application/json") => {
    const blob = new Blob([data], { type })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }, [])

  const exportAll = useCallback(() => {
    download(
      `astro-workspace-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(exportWorkspace(), null, 2),
    )
    toast("Workspace exported")
  }, [download, toast])

  const importAll = useCallback(
    async (file) => {
      try {
        const blob = JSON.parse(await file.text())
        importWorkspace(blob)
        toast("Workspace imported · reloading")
        setTimeout(() => window.location.reload(), 700)
      } catch (err) {
        toast(err.message || "Import failed", "err")
      }
    },
    [toast],
  )

  const resetAll = useCallback(() => {
    wipeWorkspace({ keepKey: true })
    window.location.reload()
  }, [])

  const value = useMemo(
    () => ({
      /* state */
      identity,
      settings,
      apiKey,
      keyKind: credentialKind(apiKey),
      chats,
      activeChat,
      tasks,
      notes,
      plans,
      ui,
      models,
      model,
      busy,
      toasts,
      storageAvailable,
      fallbackModels: FALLBACK_MODELS,
      /* actions */
      setSettings,
      setUi,
      setApiKey,
      refreshModels,
      send,
      stop,
      regenerate,
      createChat,
      openChat,
      deleteChat,
      renameChat,
      clearChat,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addNote,
      updateNote,
      deleteNote,
      deletePlan,
      exportAll,
      importAll,
      resetAll,
      download,
      toast,
      dismissToast,
    }),
    [
      identity,
      settings,
      apiKey,
      chats,
      activeChat,
      tasks,
      notes,
      plans,
      ui,
      models,
      model,
      busy,
      toasts,
      setApiKey,
      refreshModels,
      send,
      stop,
      regenerate,
      createChat,
      openChat,
      deleteChat,
      renameChat,
      clearChat,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addNote,
      updateNote,
      deleteNote,
      deletePlan,
      exportAll,
      importAll,
      resetAll,
      download,
      toast,
      dismissToast,
    ],
  )

  return <AstroContext.Provider value={value}>{children}</AstroContext.Provider>
}
