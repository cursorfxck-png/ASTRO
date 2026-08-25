import { useMemo, useState } from "react"
import Icon from "./Icons.jsx"
import { useAstro } from "../store/AstroProvider.jsx"
import { APP } from "../lib/config.js"

const dayBucket = (iso) => {
  const d = new Date(iso)
  const now = new Date()
  const days = Math.floor((now - d) / 86400000)
  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  if (days < 7) return "Previous 7 days"
  if (days < 30) return "Previous 30 days"
  return "Older"
}

export default function Sidebar() {
  const {
    chats,
    activeChat,
    ui,
    setUi,
    createChat,
    openChat,
    deleteChat,
    tasks,
    notes,
    plans,
    identity,
  } = useAstro()
  const [q, setQ] = useState("")

  const openTasks = tasks.filter((t) => !t.done).length

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase()
    const list = [...chats]
      .filter((c) =>
        !term
          ? true
          : c.title.toLowerCase().includes(term) ||
            c.messages.some((m) => (m.text || "").toLowerCase().includes(term)),
      )
      .sort(
        (a, b) =>
          Number(b.pinned) - Number(a.pinned) ||
          new Date(b.updatedAt) - new Date(a.updatedAt),
      )
    const map = new Map()
    for (const c of list) {
      const key = c.pinned ? "Pinned" : dayBucket(c.updatedAt)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(c)
    }
    return [...map.entries()]
  }, [chats, q])

  const nav = [
    { id: "chat", label: "Chat", icon: Icon.chat },
    { id: "tasks", label: "Tasks", icon: Icon.task, count: openTasks },
    { id: "planner", label: "Study planner", icon: Icon.calendar, count: plans.length },
    { id: "notes", label: "Notes", icon: Icon.note, count: notes.length },
  ]

  return (
    <>
      <aside
        className={`sidebar scroll${ui.sidebarOpen ? "" : " collapsed"}${
          ui.mobileNavOpen ? " mobile-open" : ""
        }`}
      >
        <div className="brand">
          <span className="brand-mark">
            <Icon.logo size={17} style={{ color: "#fff" }} />
          </span>
          <span className="brand-text">
            <span className="brand-name">{APP.name}</span>
            <span className="brand-sub">{APP.tagline}</span>
          </span>
        </div>

        <button
          className="side-new"
          onClick={() => {
            createChat()
            setUi((u) => ({ ...u, mobileNavOpen: false }))
          }}
        >
          <Icon.plus size={15} />
          New chat
          <span className="kbd-hint">⌘K</span>
        </button>

        <nav className="side-nav">
          {nav.map((n) => (
            <button
              key={n.id}
              className={`nav-item${ui.panel === n.id ? " active" : ""}`}
              onClick={() =>
                setUi((u) => ({
                  ...u,
                  panel: n.id,
                  mobileNavOpen: false,
                }))
              }
            >
              <n.icon size={16} />
              {n.label}
              {n.count ? <span className="nav-count">{n.count}</span> : null}
            </button>
          ))}
        </nav>

        <div className="side-label">
          <Icon.search size={12} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search chats"
            aria-label="Search chats"
            style={{
              background: "transparent",
              border: 0,
              outline: 0,
              color: "var(--txt-2)",
              font: "inherit",
              letterSpacing: "normal",
              textTransform: "none",
              width: "100%",
            }}
          />
        </div>

        <div className="chat-list scroll">
          {groups.map(([label, items]) => (
            <div key={label}>
              <div className="side-label">{label}</div>
              {items.map((c) => (
                <div
                  key={c.id}
                  className={`chat-item${
                    activeChat?.id === c.id && ui.panel === "chat" ? " active" : ""
                  }`}
                  onClick={() => {
                    openChat(c.id)
                    setUi((u) => ({ ...u, mobileNavOpen: false }))
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return
                    openChat(c.id)
                    setUi((u) => ({ ...u, mobileNavOpen: false }))
                  }}
                >
                  <Icon.chat size={14} style={{ flex: "none", opacity: 0.7 }} />
                  <span className="label">{c.title}</span>
                  <button
                    className="row-act"
                    aria-label={`Delete ${c.title}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteChat(c.id)
                    }}
                  >
                    <Icon.trash size={13} />
                  </button>
                </div>
              ))}
            </div>
          ))}
          {!groups.length && (
            <p
              style={{
                color: "var(--txt-3)",
                fontSize: 12.5,
                padding: "6px 10px",
              }}
            >
              No chats match “{q}”.
            </p>
          )}
        </div>

        <div className="side-foot">
          <button
            className="nav-item"
            onClick={() => setUi((u) => ({ ...u, modal: "settings" }))}
          >
            <Icon.settings size={16} />
            Settings
          </button>
          <button
            className="id-chip"
            onClick={() => setUi((u) => ({ ...u, modal: "settings" }))}
            title="Everything is stored locally in this browser"
          >
            <span className="avatar">
              {(identity.displayName || "Y").slice(0, 1).toUpperCase()}
            </span>
            <span className="id-meta">
              <b>Local workspace</b>
              <span>{identity.userId}</span>
            </span>
          </button>
        </div>
      </aside>
      {ui.mobileNavOpen && (
        <div
          className="scrim-side open"
          onClick={() => setUi((u) => ({ ...u, mobileNavOpen: false }))}
        />
      )}
    </>
  )
}
