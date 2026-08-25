import { useMemo, useState } from "react"
import Icon from "../Icons.jsx"
import { useAstro } from "../../store/AstroProvider.jsx"
import { renderMarkdown, stripMarkdown } from "../../lib/markdown.jsx"

export default function NotesPanel() {
  const { notes, addNote, updateNote, deleteNote, send, setUi, download, toast } =
    useAstro()
  const [q, setQ] = useState("")
  const [openId, setOpenId] = useState(null)
  const [editing, setEditing] = useState(false)

  const open = notes.find((n) => n.id === openId)

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase()
    return notes.filter(
      (n) =>
        !term ||
        n.title.toLowerCase().includes(term) ||
        n.body.toLowerCase().includes(term) ||
        n.tags?.some((t) => t.toLowerCase().includes(term)),
    )
  }, [notes, q])

  const exportMd = (note) => {
    download(
      `${note.title.replace(/[^\w\d-]+/g, "-").slice(0, 48) || "note"}.md`,
      `# ${note.title}\n\n${note.body}\n`,
      "text/markdown",
    )
    toast("Note exported as Markdown")
  }

  if (open) {
    return (
      <div className="page scroll">
        <div className="page-head">
          <div style={{ minWidth: 0 }}>
            <button className="btn ghost" onClick={() => setOpenId(null)}>
              <Icon.chevronRight size={14} style={{ transform: "rotate(180deg)" }} />
              All notes
            </button>
          </div>
          <span className="spacer" />
          <button className="btn" onClick={() => setEditing((e) => !e)}>
            <Icon.compose size={15} /> {editing ? "Preview" : "Edit"}
          </button>
          <button className="btn" onClick={() => exportMd(open)}>
            <Icon.download size={15} /> Markdown
          </button>
          <button
            className="btn danger"
            onClick={() => {
              deleteNote(open.id)
              setOpenId(null)
            }}
          >
            <Icon.trash size={15} />
          </button>
        </div>

        {editing ? (
          <>
            <label className="field">
              <span>Title</span>
              <input
                className="input"
                value={open.title}
                onChange={(e) => updateNote(open.id, { title: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Body (markdown)</span>
              <textarea
                className="textarea scroll"
                style={{ minHeight: 340 }}
                value={open.body}
                onChange={(e) => updateNote(open.id, { body: e.target.value })}
              />
            </label>
          </>
        ) : (
          <>
            <h1 style={{ margin: "0 0 6px", fontSize: 27, letterSpacing: "-0.02em" }}>
              {open.title}
            </h1>
            <div className="chips" style={{ marginBottom: 16 }}>
              <span className="chip">
                {new Date(open.createdAt).toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
              {open.tags?.map((t) => (
                <span className="chip" key={t}>
                  #{t}
                </span>
              ))}
            </div>
            <div className="prose" style={{ maxWidth: 720 }}>
              {renderMarkdown(open.body || "_This note is empty._")}
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="page scroll">
      <div className="page-head">
        <div>
          <h1>Notes</h1>
          <p>Written by ASTRO from your chats, lectures, PDFs and screenshots.</p>
        </div>
        <span className="spacer" />
        <button
          className="btn"
          onClick={() => {
            setUi((u) => ({ ...u, panel: "chat" }))
            send({
              text: "Turn our conversation so far into one clean revision note with a summary, key points and 5 self-test questions, then save it.",
            })
          }}
        >
          <Icon.spark size={15} /> Ask ASTRO for notes
        </button>
        <button
          className="btn primary"
          onClick={() => {
            const n = addNote({ title: "Untitled note", body: "" })
            setOpenId(n.id)
            setEditing(true)
          }}
        >
          <Icon.plus size={15} /> New note
        </button>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <input
          className="input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search notes, tags and content…"
          aria-label="Search notes"
        />
      </div>

      {visible.length ? (
        <div className="note-grid">
          {visible.map((n) => (
            <button className="note-card" key={n.id} onClick={() => setOpenId(n.id)}>
              <h4>{n.title}</h4>
              <p>{stripMarkdown(n.body).slice(0, 190) || "Empty note"}</p>
              <div className="chips">
                {(n.tags || []).slice(0, 3).map((t) => (
                  <span className="chip" key={t}>
                    #{t}
                  </span>
                ))}
                <span className="chip">
                  {new Date(n.createdAt).toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="blank">
          <Icon.note size={22} />
          <b>No notes yet</b>
          <p>
            Paste a lecture, drop a PDF or say “make notes from this” — ASTRO writes
            them and files them here.
          </p>
        </div>
      )}
    </div>
  )
}
