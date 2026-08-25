import { useEffect, useMemo, useRef, useState } from "react"
import Icon from "./Icons.jsx"
import { groupByFamily } from "../lib/models.js"
import { useAstro } from "../store/AstroProvider.jsx"

/** The “✦ Gemini 3 Pro” pill in the composer, plus its model list popover. */
export default function ModelPicker() {
  const { models, model, settings, setSettings, refreshModels } = useAstro()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const wrap = useRef(null)

  useEffect(() => {
    if (!open) return
    const away = (e) => !wrap.current?.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", away)
    document.addEventListener("keydown", esc)
    return () => {
      document.removeEventListener("mousedown", away)
      document.removeEventListener("keydown", esc)
    }
  }, [open])

  // Only call a model "offline" once a live list actually came back, otherwise a
  // dropped network would brand every model offline.
  const liveKnown = useMemo(() => models.some((m) => m.live), [models])

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase()
    const list = term
      ? models.filter(
          (m) =>
            m.label.toLowerCase().includes(term) ||
            m.id.toLowerCase().includes(term),
        )
      : models
    return groupByFamily(list)
  }, [models, q])

  return (
    <div className="model-wrap" ref={wrap}>
      <button
        className="model-pill"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={`${model.label} — click to switch model`}
      >
        <span className="spark" style={{ color: "var(--blue-bright)" }}>
          <Icon.spark size={14} />
        </span>
        <span className="label">{model.label}</span>
        <Icon.chevronDown size={13} style={{ opacity: 0.55, flex: "none" }} />
      </button>

      {open && (
        <div
          className="pop scroll model-pop"
          style={{ bottom: 34, left: 0 }}
          role="listbox"
        >
          <div style={{ padding: 4 }}>
            <input
              className="input"
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search Gemini models…"
              aria-label="Search models"
            />
          </div>

          {groups.map(({ family, items }) => (
            <div key={family}>
              <div className="pop-label">{family}</div>
              {items.map((m) => (
                <button
                  className="pop-row"
                  key={m.id}
                  role="option"
                  aria-selected={m.id === model.id}
                  disabled={liveKnown && !m.live}
                  title={
                    liveKnown && !m.live
                      ? "This model is not available to the current key"
                      : m.id
                  }
                  onClick={() => {
                    setSettings((s) => ({ ...s, model: m.id }))
                    setOpen(false)
                  }}
                >
                  <span className="check">
                    {m.id === model.id ? <Icon.check size={15} /> : null}
                  </span>
                  <span className="body">
                    <b>
                      {m.label}
                      {m.badge ? <span className="badge">{m.badge}</span> : null}
                      {liveKnown && !m.live ? (
                        <span
                          className="badge"
                          style={{
                            background: "rgba(255,255,255,.07)",
                            color: "var(--txt-3)",
                          }}
                        >
                          offline
                        </span>
                      ) : null}
                    </b>
                    <p>{m.blurb || m.id}</p>
                  </span>
                </button>
              ))}
            </div>
          ))}

          {!groups.length && (
            <p style={{ padding: "10px 10px 14px", color: "var(--txt-3)", fontSize: 12.5 }}>
              No model matches “{q}”.
            </p>
          )}

          <div className="pop-sep" />
          <button
            className="pop-row"
            onClick={() => {
              refreshModels({ silent: false })
              setOpen(false)
            }}
          >
            <span className="check">
              <Icon.refresh size={15} />
            </span>
            <span className="body">
              <b>Refresh model list</b>
              <p>Ask the API which models this key can use</p>
            </span>
          </button>
          <div className="pop-row" style={{ cursor: "default" }}>
            <span className="check">
              <Icon.flame size={15} />
            </span>
            <span className="body">
              <b>Creativity · {settings.temperature.toFixed(1)}</b>
              <input
                className="slider"
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={settings.temperature}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    temperature: Number(e.target.value),
                  }))
                }
                aria-label="Temperature"
              />
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
