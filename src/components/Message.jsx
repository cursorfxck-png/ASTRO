import { useState } from "react"
import Icon from "./Icons.jsx"
import { renderMarkdown } from "../lib/markdown.jsx"
import { useAstro } from "../store/AstroProvider.jsx"

const fmtSize = (b = 0) =>
  b > 1048576
    ? `${(b / 1048576).toFixed(1)} MB`
    : b > 1024
      ? `${Math.round(b / 1024)} KB`
      : `${b} B`

const kindOf = (mime = "") =>
  mime.startsWith("image/") ? "img" : mime.includes("pdf") ? "pdf" : "doc"

function Attachments({ files }) {
  if (!files?.length) return null
  return (
    <div className={`attach-stack${files.length > 1 ? " stacked" : ""}`}>
      {files.map((f) => (
        <div className="attach-card" key={f.name + f.size}>
          <span className={`attach-ico ${kindOf(f.mimeType)}`}>
            <Icon.note size={13} />
          </span>
          <span className="attach-meta">
            <b>{f.name}</b>
            <span>{fmtSize(f.size)}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

/* ---------- user turn ---------- */

function UserMessage({ msg }) {
  return (
    <div className="msg user">
      <Attachments files={msg.attachments} />
      {msg.text ? (
        <div className="bubble">
          {msg.quote?.text && <span className="quoted">{msg.quote.text}</span>}
          {msg.text}
        </div>
      ) : null}
    </div>
  )
}

/* ---------- assistant turn ---------- */

/** 4.23s stays precise; anything past a minute reads like a stopwatch (1:40). */
function fmtElapsed(ms) {
  if (!ms) return null
  if (ms < 60000) return (ms / 1000).toFixed(2)
  const m = Math.floor(ms / 60000)
  const s = Math.round((ms % 60000) / 1000)
  return `${m}:${String(s).padStart(2, "0")}`
}

/** The answer header already shows the title, so drop it from the body. */
function stripLeadHeading(text = "", heading = "") {
  const m = text.match(/^\s*#{1,4}\s+(.+)$/m)
  if (!m || !heading) return text
  if (text.slice(0, m.index).trim()) return text
  if (m[1].trim().slice(0, 72) !== heading) return text
  return text.slice(m.index + m[0].length).replace(/^\s*\n/, "")
}

const statusCopy = {
  thinking: "Getting a detailed report",
  streaming: "Writing",
}

function AssistantMessage({ msg, highlight, heading }) {
  const { setUi, toast, regenerate, busy } = useAstro()
  const [open, setOpen] = useState(true)
  const thinking = msg.status === "thinking"
  const streaming = msg.status === "streaming"
  const elapsed = fmtElapsed(msg.elapsedMs)
  const body = stripLeadHeading(msg.text, heading)

  return (
    <div className="msg assistant">
      {(thinking || streaming) && (
        <div className="status-line">
          <span className="spinner" />
          <span className="shimmer">{statusCopy[msg.status]}…</span>
        </div>
      )}

      {(msg.text || msg.error) && (
        <div className="answer">
          <div className="ab">
            <span className="ab-dot">
              <i />
            </span>
            <div>
              <div className="ab-head">
                <h3>{heading}</h3>
                {elapsed && (
                  <button
                    className="ab-time"
                    title={`${msg.modelLabel || msg.modelId} · ${elapsed}s`}
                  >
                    {elapsed}
                    <Icon.external size={11} />
                  </button>
                )}
                <button
                  className="ab-collapse"
                  onClick={() => setOpen((o) => !o)}
                  aria-label={open ? "Collapse answer" : "Expand answer"}
                  aria-expanded={open}
                >
                  {open ? (
                    <Icon.chevronUp size={15} />
                  ) : (
                    <Icon.chevronDown size={15} />
                  )}
                </button>
              </div>

              {open && (
                <div className="ab-body">
                  {msg.text && (
                    <div className="prose" data-astro-selectable="true">
                      {renderMarkdown(body, {
                        highlight,
                        cursor: streaming,
                      })}
                    </div>
                  )}

                  {msg.error && (
                    <div className="error-note">
                      <Icon.alert size={16} style={{ flex: "none", marginTop: 1 }} />
                      <div>
                        <b>Gemini could not answer.</b> {msg.error}
                      </div>
                    </div>
                  )}

                  {msg.saved?.length ? (
                    <div className="act-cards">
                      {msg.saved.map((s) => (
                        <button
                          className="act-card"
                          key={s.id}
                          onClick={() =>
                            setUi((u) => ({
                              ...u,
                              panel:
                                s.kind === "note"
                                  ? "notes"
                                  : s.kind === "plan"
                                    ? "planner"
                                    : "tasks",
                            }))
                          }
                        >
                          <span className={`tag ${s.kind}`}>{s.kind}</span>
                          <span className="label">{s.label}</span>
                          <Icon.chevronRight size={13} style={{ opacity: 0.5 }} />
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {msg.sources?.length ? (
                    <div className="sources">
                      {msg.sources.slice(0, 6).map((s) => (
                        <a
                          className="source-chip"
                          href={s.url}
                          key={s.url}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          <Icon.globe size={12} />
                          <span>{s.title || s.url}</span>
                        </a>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          {msg.status !== "thinking" && msg.status !== "streaming" && (
            <div className="msg-tools">
              <button
                className="mini-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(msg.text || "")
                  toast("Answer copied")
                }}
              >
                <Icon.copy size={13} /> Copy
              </button>
              <button className="mini-btn" onClick={regenerate} disabled={busy}>
                <Icon.refresh size={13} /> Retry
              </button>
              {msg.stopped && (
                <span className="mini-btn" style={{ cursor: "default" }}>
                  Stopped
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function Message({ msg, highlight, heading }) {
  return msg.role === "user" ? (
    <UserMessage msg={msg} />
  ) : (
    <AssistantMessage msg={msg} highlight={highlight} heading={heading} />
  )
}
