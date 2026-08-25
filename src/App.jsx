import { useEffect } from "react"
import Icon from "./components/Icons.jsx"
import Sidebar from "./components/Sidebar.jsx"
import TopBar from "./components/TopBar.jsx"
import ChatView from "./components/ChatView.jsx"
import TasksPanel from "./components/panels/TasksPanel.jsx"
import PlannerPanel from "./components/panels/PlannerPanel.jsx"
import NotesPanel from "./components/panels/NotesPanel.jsx"
import SettingsModal from "./components/SettingsModal.jsx"
import { useAstro } from "./store/AstroProvider.jsx"
import { useAdaptivePerformance } from "./lib/performance.js"

function Toasts() {
  const { toasts, dismissToast } = useAstro()
  if (!toasts.length) return null
  return (
    <div className="toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <div
          className={`toast${t.kind === "err" ? " err" : ""}`}
          key={t.id}
          role={t.kind === "err" ? "alert" : "status"}
        >
          <span className={`ico ${t.kind}`}>
            {t.kind === "err" ? <Icon.alert size={16} /> : <Icon.check size={16} />}
          </span>
          <span className="toast-copy" title={t.fullText || t.text}>
            {t.text}
          </span>
          <button
            className="toast-cancel"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            title="Dismiss"
          >
            <Icon.close size={13} />
            <span>Cancel</span>
          </button>
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const { ui, setUi, createChat } = useAstro()
  useAdaptivePerformance()

  /* The mobile drawer is ephemeral. It is closed when crossing back to
     desktop, while the separately persisted desktop sidebar preference is
     left untouched. */
  useEffect(() => {
    const mq = window.matchMedia?.("(max-width: 940px)")
    if (!mq) return
    const sync = (event) => {
      if (!event.matches)
        setUi((u) =>
          u.mobileNavOpen ? { ...u, mobileNavOpen: false } : u,
        )
    }
    sync(mq)
    mq.addEventListener?.("change", sync)
    return () => mq.removeEventListener?.("change", sync)
  }, [setUi])

  /* global shortcuts: ⌘K new chat · ⌘B navigation · ⌘, settings */
  useEffect(() => {
    const onKey = (e) => {
      const meta = e.metaKey || e.ctrlKey
      if (!meta) return
      const k = e.key.toLowerCase()
      if (k === "k") {
        e.preventDefault()
        createChat()
      } else if (k === "b") {
        e.preventDefault()
        const mobile = window.matchMedia?.("(max-width: 940px)").matches
        setUi((u) =>
          mobile
            ? { ...u, mobileNavOpen: !u.mobileNavOpen }
            : { ...u, sidebarOpen: !u.sidebarOpen },
        )
      } else if (k === ",") {
        e.preventDefault()
        setUi((u) => ({ ...u, modal: "settings" }))
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [createChat, setUi])

  const Panel =
    { tasks: TasksPanel, planner: PlannerPanel, notes: NotesPanel }[ui.panel] || null

  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <section className={`panel${ui.wide ? " wide" : ""}`}>
          <TopBar />
          {Panel ? <Panel /> : <ChatView />}
        </section>
      </main>
      {ui.modal === "settings" && <SettingsModal />}
      <Toasts />
    </div>
  )
}
