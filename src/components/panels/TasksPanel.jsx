import { useMemo, useState } from "react"
import Icon from "../Icons.jsx"
import { useAstro } from "../../store/AstroProvider.jsx"

const fmtDue = (iso) => {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(+d)) return iso
  const today = new Date()
  const sameDay = d.toDateString() === today.toDateString()
  const time = /T\d\d:/.test(iso)
    ? d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : ""
  if (sameDay) return `Today${time ? ` · ${time}` : ""}`
  return `${d.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  })}${time ? ` · ${time}` : ""}`
}

export default function TasksPanel() {
  const { tasks, addTask, toggleTask, deleteTask, updateTask, send, setUi } =
    useAstro()
  const [filter, setFilter] = useState("open")
  const [draft, setDraft] = useState("")

  const now = new Date()
  const stats = useMemo(() => {
    const open = tasks.filter((t) => !t.done)
    const overdue = open.filter((t) => t.due && new Date(t.due) < now)
    const today = open.filter(
      (t) => t.due && new Date(t.due).toDateString() === now.toDateString(),
    )
    const mins = open.reduce((s, t) => s + (t.estimateMins || 0), 0)
    return { open: open.length, overdue: overdue.length, today: today.length, mins }
  }, [tasks])

  const visible = useMemo(() => {
    const list = tasks.filter((t) =>
      filter === "all" ? true : filter === "done" ? t.done : !t.done,
    )
    return list.sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1
      if (a.due && b.due) return new Date(a.due) - new Date(b.due)
      if (a.due) return -1
      if (b.due) return 1
      return new Date(b.createdAt) - new Date(a.createdAt)
    })
  }, [tasks, filter])

  const quickAdd = (e) => {
    e.preventDefault()
    if (!draft.trim()) return
    addTask({ title: draft.trim() })
    setDraft("")
  }

  return (
    <div className="page scroll">
      <div className="page-head">
        <div>
          <h1>Tasks</h1>
          <p>Everything ASTRO scheduled for you, plus anything you add yourself.</p>
        </div>
        <span className="spacer" />
        <button
          className="btn"
          onClick={() => {
            setUi((u) => ({ ...u, panel: "chat" }))
            send({
              text: "Look at my open tasks and rebuild a realistic schedule for the next 3 days. Save the new sessions.",
            })
          }}
        >
          <Icon.spark size={15} /> Ask ASTRO to reschedule
        </button>
      </div>

      <div className="stat-row">
        <div className="stat">
          <b>{stats.open}</b>
          <span>Open</span>
        </div>
        <div className="stat">
          <b>{stats.today}</b>
          <span>Due today</span>
        </div>
        <div className={`stat${stats.overdue ? " warn" : ""}`}>
          <b>{stats.overdue}</b>
          <span>Overdue</span>
        </div>
        <div className="stat good">
          <b>{Math.round((stats.mins / 60) * 10) / 10}h</b>
          <span>Work left</span>
        </div>
      </div>

      <form onSubmit={quickAdd} className="task-tools">
        <input
          className="input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a task and press Enter…"
          aria-label="New task"
        />
        <button className="btn primary" type="submit">
          <Icon.plus size={15} /> Add
        </button>
        <div className="seg">
          {["open", "done", "all"].map((f) => (
            <button
              type="button"
              key={f}
              className={filter === f ? "on" : ""}
              onClick={() => setFilter(f)}
            >
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </form>

      {visible.length ? (
        <div className="list">
          {visible.map((t) => {
            const overdue = !t.done && t.due && new Date(t.due) < now
            return (
              <div className={`row-card${t.done ? " done" : ""}`} key={t.id}>
                <button
                  className={`check-box${t.done ? " on" : ""}`}
                  onClick={() => toggleTask(t.id)}
                  aria-label={t.done ? "Mark as not done" : "Mark as done"}
                >
                  <Icon.check size={12} />
                </button>
                <div className="rc-body">
                  <div className="rc-title">{t.title}</div>
                  <div className="rc-sub">
                    {t.priority && (
                      <span className={`pri ${t.priority}`}>{t.priority}</span>
                    )}
                    {t.due && (
                      <span className={overdue ? "overdue" : ""}>
                        <Icon.clock size={11} style={{ verticalAlign: -2 }} />{" "}
                        {fmtDue(t.due)}
                      </span>
                    )}
                    {t.subject && (
                      <>
                        <i className="dot-sep" />
                        <span>{t.subject}</span>
                      </>
                    )}
                    {t.estimateMins ? (
                      <>
                        <i className="dot-sep" />
                        <span>{t.estimateMins} min</span>
                      </>
                    ) : null}
                    {t.source !== "manual" && (
                      <>
                        <i className="dot-sep" />
                        <span>by ASTRO</span>
                      </>
                    )}
                  </div>
                  {t.notes && (
                    <div className="rc-sub" style={{ color: "var(--txt-2)" }}>
                      {t.notes}
                    </div>
                  )}
                </div>
                <div className="rc-acts">
                  <button
                    className="icon-btn"
                    title="Bump priority"
                    aria-label="Bump priority"
                    onClick={() =>
                      updateTask(t.id, {
                        priority:
                          t.priority === "high"
                            ? "low"
                            : t.priority === "medium"
                              ? "high"
                              : "medium",
                      })
                    }
                  >
                    <Icon.flame size={15} />
                  </button>
                  <button
                    className="icon-btn"
                    title="Delete"
                    aria-label="Delete task"
                    onClick={() => deleteTask(t.id)}
                  >
                    <Icon.trash size={15} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="blank">
          <Icon.task size={22} />
          <b>No {filter === "done" ? "completed" : "open"} tasks</b>
          <p>
            Ask ASTRO something like “plan my week around my exams” and every session
            lands here automatically.
          </p>
        </div>
      )}
    </div>
  )
}
