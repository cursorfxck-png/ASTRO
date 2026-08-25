import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Icon from "./Icons.jsx"
import Message from "./Message.jsx"
import Composer from "./Composer.jsx"
import { useAstro } from "../store/AstroProvider.jsx"
import { STARTERS, suggestFollowUps } from "../lib/astro.js"
import { firstLine, stripMarkdown } from "../lib/markdown.jsx"
import { uid } from "../lib/storage.js"

const STARTER_ICONS = {
  calendar: Icon.calendar,
  note: Icon.note,
  target: Icon.target,
  spark: Icon.spark,
}

/** Headings shown next to each answer, like “Shaping the AI Chat Experience”. */
function headingFor(msg, prevUser) {
  const h = String(msg.text || "").match(/^\s*#{1,4}\s+(.+)$/m)
  if (h) return h[1].trim().slice(0, 72)
  const q = stripMarkdown(prevUser?.text || "")
  if (q) {
    const t = firstLine(q, 60)
    return t.charAt(0).toUpperCase() + t.slice(1)
  }
  return "ASTRO"
}

export default function ChatView() {
  const { activeChat, busy, send, tasks } = useAstro()
  const [quote, setQuote] = useState(null)
  const [pill, setPill] = useState(null)
  const threadRef = useRef(null)
  const stick = useRef(true)

  const messages = activeChat?.messages || []
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")

  /* ----- keep the newest turn in view unless the user scrolled up ----- */
  useEffect(() => {
    const el = threadRef.current
    if (!el || !stick.current) return
    el.scrollTop = el.scrollHeight
  }, [messages, busy])

  const onScroll = () => {
    const el = threadRef.current
    if (!el) return
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90
  }

  /* ----- “Reply” pill on text selection inside an answer ----- */
  const readSelection = useCallback(() => {
    const sel = window.getSelection?.()
    const text = sel?.toString().trim()
    if (!text || text.length < 3 || !sel.rangeCount) return setPill(null)
    const node =
      sel.anchorNode?.nodeType === 1 ? sel.anchorNode : sel.anchorNode?.parentElement
    if (!node?.closest?.("[data-astro-selectable]")) return setPill(null)
    const r = sel.getRangeAt(0).getBoundingClientRect()
    if (!r.width && !r.height) return setPill(null)
    setPill({ text, x: r.left + r.width / 2, y: Math.max(r.top - 16, 52) })
  }, [])

  useEffect(() => {
    const up = () => setTimeout(readSelection, 10)
    document.addEventListener("mouseup", up)
    document.addEventListener("keyup", up)
    return () => {
      document.removeEventListener("mouseup", up)
      document.removeEventListener("keyup", up)
    }
  }, [readSelection])

  const suggestions = useMemo(
    () =>
      suggestFollowUps({
        quote,
        lastReply: lastAssistant?.text,
        tasks,
      }),
    [quote, lastAssistant?.text, tasks],
  )

  const empty = messages.length === 0

  return (
    <>
      <div
        className={`thread scroll${quote ? " masked" : ""}`}
        ref={threadRef}
        onScroll={onScroll}
      >
        {empty ? (
          <div className="empty">
            <span className="mark">
              <Icon.logo size={24} style={{ color: "#fff" }} />
            </span>
            <h2>What are we getting done today?</h2>
            <p>
              ASTRO plans your week, schedules your revision and turns anything you
              paste into clean, searchable notes.
            </p>
            <div className="starters">
              {STARTERS.map((s) => {
                const I = STARTER_ICONS[s.icon] || Icon.spark
                return (
                  <button
                    className="starter"
                    key={s.title}
                    onClick={() => send({ text: s.prompt })}
                  >
                    <span className="si">
                      <I size={15} />
                    </span>
                    {s.title}
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <Message
              key={m.id}
              msg={m}
              highlight={quote?.text}
              heading={headingFor(m, messages[i - 1])}
            />
          ))
        )}
      </div>

      {pill && (
        <button
          className="reply-pill"
          style={{ left: pill.x, top: pill.y }}
          onClick={() => {
            setQuote({ id: uid("q"), text: pill.text })
            setPill(null)
            window.getSelection?.()?.removeAllRanges()
          }}
        >
          <Icon.quote size={13} />
          Reply
        </button>
      )}

      <Composer
        suggestions={suggestions}
        quote={quote}
        onClearQuote={() => setQuote(null)}
      />
    </>
  )
}
