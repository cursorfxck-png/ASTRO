import { useRef, useState } from "react"
import Icon from "./Icons.jsx"
import { useAstro } from "../store/AstroProvider.jsx"
import { APP } from "../lib/config.js"

function Row({ title, hint, on, onToggle }) {
  return (
    <div className="toggle-row">
      <div className="body">
        <b>{title}</b>
        <span>{hint}</span>
      </div>
      <button
        className={`switch${on ? " on" : ""}`}
        onClick={onToggle}
        role="switch"
        aria-checked={on}
        aria-label={title}
      />
    </div>
  )
}

export default function SettingsModal() {
  const {
    ui,
    setUi,
    settings,
    setSettings,
    apiKey,
    setApiKey,
    keyKind,
    identity,
    models,
    chats,
    tasks,
    notes,
    plans,
    exportAll,
    importAll,
    resetAll,
    refreshModels,
    storageAvailable,
  } = useAstro()

  const [tab, setTab] = useState("key")
  const [keyDraft, setKeyDraft] = useState(apiKey)
  const [reveal, setReveal] = useState(false)
  const fileRef = useRef(null)
  const close = () => setUi((u) => ({ ...u, modal: null }))
  const profile = settings.studentProfile || {}
  const setProfile = (patch) =>
    setSettings((s) => ({
      ...s,
      studentProfile: { ...s.studentProfile, ...patch },
    }))

  const bytes = new Blob([
    JSON.stringify({ chats, tasks, notes, plans, settings, identity }),
  ]).size

  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Settings">
        <header>
          <Icon.settings size={17} />
          <h3>Settings</h3>
          <div className="seg settings-tabs">
            {[
              ["key", "API key", "Key"],
              ["you", "About you", "Profile"],
              ["model", "Model", "Model"],
              ["data", "Data", "Data"],
            ].map(([id, label, short]) => (
              <button
                key={id}
                className={tab === id ? "on" : ""}
                onClick={() => setTab(id)}
              >
                <span className="tab-long">{label}</span>
                <span className="tab-short">{short}</span>
              </button>
            ))}
          </div>
          <button className="icon-btn" onClick={close} aria-label="Close settings">
            <Icon.close size={17} />
          </button>
        </header>

        <div className="mbody scroll">
          {tab === "key" && (
            <>
              <label className="field">
                <span>Gemini API key</span>
                <div className="key-actions">
                  <input
                    className="input"
                    type={reveal ? "text" : "password"}
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    placeholder="AIza…"
                    spellCheck={false}
                    autoComplete="off"
                  />
                  <button
                    className="btn ghost"
                    onClick={() => setReveal((r) => !r)}
                    type="button"
                  >
                    {reveal ? "Hide" : "Show"}
                  </button>
                  <button
                    className="btn primary"
                    onClick={() => setApiKey(keyDraft)}
                    type="button"
                  >
                    Save
                  </button>
                </div>
                <small>
                  Stored only in this browser under <code>astro.v1.apiKey</code>. Get a
                  free key at{" "}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    aistudio.google.com/apikey
                  </a>
                  .
                </small>
              </label>

              {keyKind !== "api-key" && (
                <div className="error-note" style={{ marginBottom: 14 }}>
                  <Icon.alert size={16} style={{ flex: "none", marginTop: 1 }} />
                  <div>
                    <b>This does not look like an AI Studio key.</b> Gemini API keys
                    start with <code>AIza</code>. ASTRO will send{" "}
                    {keyKind === "oauth"
                      ? "it as an OAuth bearer token"
                      : "it as a key"}
                    , but if requests fail with 401/403, paste a key from AI Studio
                    instead.
                  </div>
                </div>
              )}

              <div className="kv">
                <span>Models visible to this key</span>
                <b>{models.filter((m) => m.live).length || "—"}</b>
              </div>
              <button
                className="btn"
                style={{ marginTop: 12 }}
                onClick={() => refreshModels({ silent: false })}
              >
                <Icon.refresh size={15} /> Test key &amp; refresh models
              </button>
            </>
          )}

          {tab === "you" && (
            <>
              <div className="row-2">
                <label className="field">
                  <span>Your name</span>
                  <input
                    className="input"
                    value={profile.name || ""}
                    onChange={(e) => setProfile({ name: e.target.value })}
                    placeholder="Prakhar"
                  />
                </label>
                <label className="field">
                  <span>Key date (exam, deadline)</span>
                  <input
                    className="input"
                    type="date"
                    value={profile.examDate || ""}
                    onChange={(e) => setProfile({ examDate: e.target.value })}
                  />
                </label>
              </div>
              <label className="field">
                <span>Current goal</span>
                <input
                  className="input"
                  value={profile.goal || ""}
                  onChange={(e) => setProfile({ goal: e.target.value })}
                  placeholder="Clear the semester with a 9 GPA"
                />
              </label>
              <label className="field">
                <span>Subjects (comma separated)</span>
                <input
                  className="input"
                  value={(profile.subjects || []).join(", ")}
                  onChange={(e) =>
                    setProfile({
                      subjects: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="DBMS, Operating Systems, Maths III"
                />
              </label>
              <label className="field">
                <span>Study hours available per day · {profile.dailyHours || 3}h</span>
                <input
                  className="slider"
                  type="range"
                  min="1"
                  max="12"
                  step="0.5"
                  value={profile.dailyHours || 3}
                  onChange={(e) => setProfile({ dailyHours: Number(e.target.value) })}
                />
              </label>

              <Row
                title="Personalize answers"
                hint="Send your profile, open tasks and note titles as context"
                on={settings.personalize}
                onToggle={() =>
                  setSettings((s) => ({ ...s, personalize: !s.personalize }))
                }
              />
              <Row
                title="Auto-save tasks"
                hint="Let ASTRO create tasks and sessions from its answers"
                on={settings.autoCreateTasks}
                onToggle={() =>
                  setSettings((s) => ({ ...s, autoCreateTasks: !s.autoCreateTasks }))
                }
              />
              <Row
                title="Auto-save notes"
                hint="Let ASTRO file notes it writes for you"
                on={settings.autoCreateNotes}
                onToggle={() =>
                  setSettings((s) => ({ ...s, autoCreateNotes: !s.autoCreateNotes }))
                }
              />
            </>
          )}

          {tab === "model" && (
            <>
              <label className="field">
                <span>Default model</span>
                <select
                  className="select"
                  value={settings.model}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, model: e.target.value }))
                  }
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id} disabled={!m.live && models.some((x) => x.live)}>
                      {m.label} — {m.id}
                    </option>
                  ))}
                </select>
              </label>
              <div className="row-2">
                <label className="field">
                  <span>Creativity · {settings.temperature.toFixed(1)}</span>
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
                  />
                </label>
                <label className="field">
                  <span>Max reply length · {settings.maxOutputTokens} tokens</span>
                  <input
                    className="slider"
                    type="range"
                    min="512"
                    max="8192"
                    step="256"
                    value={settings.maxOutputTokens}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        maxOutputTokens: Number(e.target.value),
                      }))
                    }
                  />
                </label>
              </div>
              <Row
                title="Deep thinking"
                hint="Give thinking-capable models room to reason before answering"
                on={settings.thinking}
                onToggle={() => setSettings((s) => ({ ...s, thinking: !s.thinking }))}
              />
              <Row
                title="Google Search grounding"
                hint="Let the model look things up and cite sources"
                on={settings.webGrounding}
                onToggle={() =>
                  setSettings((s) => ({ ...s, webGrounding: !s.webGrounding }))
                }
              />
              <Row
                title="Stream replies"
                hint="Show words as they are generated"
                on={settings.streaming}
                onToggle={() =>
                  setSettings((s) => ({ ...s, streaming: !s.streaming }))
                }
              />
              <Row
                title="Enter sends"
                hint="Off means Enter makes a new line and ⌘/Ctrl+Enter sends"
                on={settings.sendOnEnter}
                onToggle={() =>
                  setSettings((s) => ({ ...s, sendOnEnter: !s.sendOnEnter }))
                }
              />
            </>
          )}

          {tab === "data" && (
            <>
              <div className="kv">
                <span>User ID</span>
                <b>{identity.userId}</b>
              </div>
              <div className="kv">
                <span>Interface ID (this session)</span>
                <b>{identity.interfaceId}</b>
              </div>
              <div className="kv">
                <span>Device ID</span>
                <b>{identity.deviceId}</b>
              </div>
              <div className="kv">
                <span>Sessions</span>
                <b>{identity.sessions}</b>
              </div>
              <div className="kv">
                <span>First seen</span>
                <b>{new Date(identity.createdAt).toLocaleString()}</b>
              </div>
              <div className="kv">
                <span>Stored</span>
                <b>
                  {chats.length} chats · {tasks.length} tasks · {notes.length} notes ·{" "}
                  {plans.length} plans · {(bytes / 1024).toFixed(1)} KB
                </b>
              </div>
              <div className="kv">
                <span>localStorage</span>
                <b>{storageAvailable ? "available" : "blocked — memory only"}</b>
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
                <button className="btn" onClick={exportAll}>
                  <Icon.download size={15} /> Export JSON
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json"
                  hidden
                  onChange={(e) => e.target.files[0] && importAll(e.target.files[0])}
                />
                <button className="btn" onClick={() => fileRef.current?.click()}>
                  <Icon.upload size={15} /> Import JSON
                </button>
                <button
                  className="btn danger"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Delete every chat, task, note and plan stored in this browser?",
                      )
                    )
                      resetAll()
                  }}
                >
                  <Icon.trash size={15} /> Reset workspace
                </button>
              </div>
            </>
          )}
        </div>

        <footer>
          <span style={{ fontSize: 12, color: "var(--txt-3)", alignSelf: "center" }}>
            {APP.name} v{APP.version} · no account, no server
          </span>
          <span className="spacer" />
          <button className="btn primary" onClick={close}>
            Done
          </button>
        </footer>
      </div>
    </div>
  )
}
