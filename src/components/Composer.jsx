import { useEffect, useRef, useState } from "react"
import Icon from "./Icons.jsx"
import ModelPicker from "./ModelPicker.jsx"
import { useAstro } from "../store/AstroProvider.jsx"
import { fileToInlinePart } from "../lib/gemini.js"

const TEXTY = /\.(txt|md|markdown|csv|json|ts|tsx|js|jsx|py|html|css|xml|yml|yaml)$/i

/**
 * The dock: suggestion palette + input surface.
 * Palette keys: ↑↓ navigate · ↵ select · esc close (exactly as the design).
 */
export default function Composer({ suggestions = [], quote, onClearQuote }) {
  const { send, busy, stop, settings, setSettings, toast } = useAstro()
  const [value, setValue] = useState("")
  const [files, setFiles] = useState([])
  const [focused, setFocused] = useState(false)
  const [palette, setPalette] = useState(false)
  const [cursor, setCursor] = useState(0)
  const [listening, setListening] = useState(false)
  const ta = useRef(null)
  const fileInput = useRef(null)
  const recog = useRef(null)

  /* auto-grow */
  useEffect(() => {
    const el = ta.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 208)}px`
  }, [value])

  /* a fresh quote opens the palette with quote-aware suggestions */
  useEffect(() => {
    if (quote?.text) {
      setPalette(true)
      setCursor(0)
      ta.current?.focus()
    }
  }, [quote?.id])

  const rows = suggestions.slice(0, 4)

  const submit = (text = value) => {
    const body = text.trim()
    if ((!body && !files.length) || busy) return
    send({ text: body, attachments: files, quote })
    setValue("")
    setFiles([])
    setPalette(false)
    onClearQuote?.()
  }

  const onKeyDown = (e) => {
    if (palette && rows.length) {
      if (e.key === "ArrowDown") {
        e.preventDefault()
        setCursor((c) => (c + 1) % rows.length)
        return
      }
      if (e.key === "ArrowUp") {
        e.preventDefault()
        setCursor((c) => (c - 1 + rows.length) % rows.length)
        return
      }
      if (e.key === "Enter" && !e.shiftKey && !value.trim()) {
        e.preventDefault()
        submit(rows[cursor])
        return
      }
      if (e.key === "Escape") {
        e.preventDefault()
        setPalette(false)
        return
      }
    }
    if (e.key === "Escape" && quote) onClearQuote?.()
    if (e.key === "/" && !value) setPalette(true)
    if (e.key === "Enter" && !e.shiftKey && settings.sendOnEnter) {
      e.preventDefault()
      submit()
    }
  }

  const pickFiles = async (list) => {
    const picked = []
    for (const f of [...list].slice(0, 6)) {
      if (f.size > 18 * 1024 * 1024) {
        toast(`${f.name} is over 18 MB`, "err")
        continue
      }
      if (TEXTY.test(f.name)) {
        picked.push({
          name: f.name,
          size: f.size,
          mimeType: "text/plain",
          text: (await f.text()).slice(0, 200000),
        })
      } else {
        picked.push(await fileToInlinePart(f))
      }
    }
    setFiles((prev) => [...prev, ...picked].slice(0, 6))
  }

  const dictate = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return toast("Dictation needs Chrome or Edge", "err")
    if (listening) {
      recog.current?.stop()
      return
    }
    const r = new SR()
    recog.current = r
    r.lang = navigator.language || "en-US"
    r.interimResults = true
    r.continuous = true
    let base = value ? `${value} ` : ""
    r.onresult = (e) => {
      let text = ""
      for (let i = e.resultIndex; i < e.results.length; i++)
        text += e.results[i][0].transcript
      setValue(base + text)
    }
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    r.start()
    setListening(true)
  }

  return (
    <div className="dock">
      {palette && rows.length > 0 && (
        <div className="palette" role="listbox" aria-label="Suggested follow-ups">
          <div className="pal-hints">
            <span className="hint">
              <span className="kbd-group">
                <kbd className="kbd">▲</kbd>
                <kbd className="kbd">▼</kbd>
              </span>
              to navigate
            </span>
            <span className="hint">
              <kbd className="kbd">↵</kbd>
              to select
            </span>
            <span className="spacer" />
            <span className="hint">
              <kbd className="kbd">esc</kbd>
              to close
            </span>
          </div>
          {rows.map((s, i) => (
            <button
              key={s}
              className={`pal-row${i === cursor ? " active" : ""}`}
              role="option"
              aria-selected={i === cursor}
              onMouseEnter={() => setCursor(i)}
              onClick={() => submit(s)}
            >
              <span className="pal-ico">
                <Icon.arrowRight size={15} />
              </span>
              <span className="label">{s}</span>
            </button>
          ))}
        </div>
      )}

      <div
        className={`composer${focused ? " focused" : ""}${busy ? " busy" : ""}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (e.dataTransfer.files?.length) pickFiles(e.dataTransfer.files)
        }}
      >
        {quote?.text && (
          <div className="quote-chip">
            <span className="qi">
              <Icon.reply size={14} />
            </span>
            <span className="qt">{quote.text}</span>
            <button className="icon-btn" onClick={onClearQuote} aria-label="Remove quote">
              <Icon.close size={14} />
            </button>
          </div>
        )}

        {files.length > 0 && (
          <div className="attach-stack" style={{ maxWidth: "100%", margin: "2px 0 6px" }}>
            {files.map((f, i) => (
              <div className="attach-card" key={f.name + i} style={{ width: "100%" }}>
                <span className={`attach-ico ${f.mimeType?.startsWith("image/") ? "img" : f.mimeType?.includes("pdf") ? "pdf" : "doc"}`}>
                  <Icon.clip size={13} />
                </span>
                <span className="attach-meta" style={{ flex: 1 }}>
                  <b>{f.name}</b>
                  <span>{f.mimeType}</span>
                </span>
                <button
                  className="row-act"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                >
                  <Icon.close size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        <textarea
          ref={ta}
          className="ta scroll"
          rows={1}
          value={value}
          placeholder="Ask AI anything"
          aria-label="Ask ASTRO anything"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onPaste={(e) => {
            const f = [...(e.clipboardData?.files || [])]
            if (f.length) {
              e.preventDefault()
              pickFiles(f)
            }
          }}
        />

        <div className="comp-bar">
          <input
            ref={fileInput}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              pickFiles(e.target.files)
              e.target.value = ""
            }}
          />
          <button
            className="icon-btn"
            onClick={() => fileInput.current?.click()}
            aria-label="Attach files"
            title="Attach images, PDFs or text"
          >
            <Icon.clip size={17} />
          </button>

          <ModelPicker />

          <button
            className={`icon-btn${settings.webGrounding ? " on" : ""}`}
            onClick={() =>
              setSettings((s) => ({ ...s, webGrounding: !s.webGrounding }))
            }
            aria-pressed={settings.webGrounding}
            aria-label="Search the web"
            title={`Google Search grounding ${settings.webGrounding ? "on" : "off"}`}
          >
            <Icon.globe size={17} />
          </button>
          <button
            className={`icon-btn${palette ? " on" : ""}`}
            onClick={() => setPalette((p) => !p)}
            aria-label="Suggestions"
            title="Suggested follow-ups (/)"
          >
            <Icon.dots size={17} />
          </button>

          <span className="spacer" />

          <button
            className={`icon-btn${listening ? " on" : ""}`}
            onClick={dictate}
            aria-label="Dictate"
            title="Dictate"
          >
            <Icon.wave size={17} />
          </button>

          {busy ? (
            <button className="send stop" onClick={stop} aria-label="Stop generating" title="Stop">
              <Icon.stop size={13} />
            </button>
          ) : (
            <button
              className="send"
              onClick={() => submit()}
              disabled={!value.trim() && !files.length}
              aria-label="Send"
              title="Send (↵)"
            >
              <Icon.arrowUp size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="dock-foot">
        <Icon.alert size={11} />
        ASTRO can make mistakes
      </div>
    </div>
  )
}
