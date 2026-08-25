import { useEffect, useRef, useState } from "react"
import Icon from "./Icons.jsx"
import { useAstro } from "../store/AstroProvider.jsx"

/**
 * The panel header: chat title, Personalize switch and the icon cluster.
 * Mirrors the reference design 1:1 (46px tall, 28px hit targets, 6px radius).
 */
export default function TopBar() {
  const {
    activeChat,
    settings,
    setSettings,
    ui,
    setUi,
    createChat,
    clearChat,
    renameChat,
    deleteChat,
    exportAll,
  } = useAstro()

  const [menu, setMenu] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(activeChat?.title || "")
  const menuRef = useRef(null)

  useEffect(() => setDraft(activeChat?.title || ""), [activeChat?.title])

  useEffect(() => {
    if (!menu) return
    const close = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenu(false)
    }
    document.addEventListener("mousedown", close)
    return () => document.removeEventListener("mousedown", close)
  }, [menu])

  const title =
    ui.panel === "chat"
      ? activeChat?.title || "New AI chat"
      : { tasks: "Tasks", planner: "Study planner", notes: "Notes" }[ui.panel]

  const commitTitle = () => {
    setEditing(false)
    if (draft.trim() && draft !== activeChat?.title)
      renameChat(activeChat.id, draft.trim())
  }

  return (
    <header className="topbar">
      <button
        className="icon-btn mobile-only"
        onClick={() =>
          setUi((u) => ({ ...u, mobileNavOpen: !u.mobileNavOpen }))
        }
        aria-label="Toggle sidebar"
      >
        <Icon.menu size={17} />
      </button>
      <button
        className="icon-btn"
        onClick={() => setUi((u) => ({ ...u, panel: "chat" }))}
        aria-label="Chat"
        title="Chat"
      >
        <Icon.chat size={17} />
      </button>

      {editing ? (
        <input
          className="input"
          style={{ maxWidth: 260, height: 28, padding: "0 8px" }}
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitTitle()
            if (e.key === "Escape") {
              setDraft(activeChat?.title || "")
              setEditing(false)
            }
          }}
          aria-label="Chat title"
        />
      ) : (
        <button
          className="tb-title"
          onClick={() => ui.panel === "chat" && setEditing(true)}
          title={ui.panel === "chat" ? "Rename chat" : title}
        >
          <span className="label">{title}</span>
          <Icon.chevronDown size={14} className="chev" />
        </button>
      )}

      <div className="tb-spacer" />

      <button
        className="personalize"
        onClick={() =>
          setSettings((s) => ({ ...s, personalize: !s.personalize }))
        }
        aria-pressed={settings.personalize}
        title="Let ASTRO use your tasks, notes and profile as context"
      >
        <span className="txt">Personalize</span>
        <span className={`switch${settings.personalize ? " on" : ""}`} />
      </button>

      <div className="tb-right">
        <button
          className="icon-btn"
          onClick={createChat}
          aria-label="New chat"
          title="New chat (⌘K)"
        >
          <Icon.compose size={16} />
        </button>
        <button
          className={`icon-btn${settings.thinking ? " on" : ""}`}
          onClick={() => setSettings((s) => ({ ...s, thinking: !s.thinking }))}
          aria-label="Deep thinking"
          title={`Deep thinking ${settings.thinking ? "on" : "off"}`}
        >
          <Icon.target size={16} />
        </button>
        <button
          className="icon-btn"
          onClick={() =>
            setSettings((s) => ({
              ...s,
              theme: s.theme === "dark" ? "light" : "dark",
            }))
          }
          aria-label="Toggle theme"
          title="Toggle light / dark"
        >
          <Icon.contrast size={16} />
        </button>
        <button
          className="icon-btn"
          onClick={() => setUi((u) => ({ ...u, wide: !u.wide }))}
          aria-label="Toggle width"
          title="Expand panel"
        >
          <Icon.expand size={16} />
        </button>

        <div style={{ position: "relative" }} ref={menuRef}>
          <button
            className="icon-btn"
            onClick={() => setMenu((m) => !m)}
            aria-label="More"
            aria-expanded={menu}
          >
            <Icon.dots size={16} />
          </button>
          {menu && (
            <div className="pop" style={{ right: 0, top: 32, minWidth: 220 }}>
              <button
                className="pop-row"
                onClick={() => {
                  setEditing(true)
                  setMenu(false)
                }}
              >
                <Icon.compose size={15} />
                <div className="body">
                  <b>Rename chat</b>
                </div>
              </button>
              <button
                className="pop-row"
                onClick={() => {
                  clearChat(activeChat.id)
                  setMenu(false)
                }}
              >
                <Icon.refresh size={15} />
                <div className="body">
                  <b>Clear messages</b>
                </div>
              </button>
              <button
                className="pop-row"
                onClick={() => {
                  exportAll()
                  setMenu(false)
                }}
              >
                <Icon.download size={15} />
                <div className="body">
                  <b>Export workspace</b>
                  <p>Chats, tasks, notes and plans as JSON</p>
                </div>
              </button>
              <div className="pop-sep" />
              <button
                className="pop-row"
                onClick={() => {
                  setUi((u) => ({ ...u, modal: "settings" }))
                  setMenu(false)
                }}
              >
                <Icon.settings size={15} />
                <div className="body">
                  <b>Settings</b>
                </div>
              </button>
              <button
                className="pop-row"
                onClick={() => {
                  deleteChat(activeChat.id)
                  setMenu(false)
                }}
                style={{ color: "#f0a79d" }}
              >
                <Icon.trash size={15} />
                <div className="body">
                  <b>Delete chat</b>
                </div>
              </button>
            </div>
          )}
        </div>

        <button
          className="icon-btn"
          onClick={() => clearChat(activeChat.id)}
          aria-label="Close"
          title="Close chat"
        >
          <Icon.close size={17} />
        </button>
      </div>
    </header>
  )
}
