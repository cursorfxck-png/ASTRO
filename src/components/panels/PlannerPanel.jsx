import { useMemo } from "react"
import Icon from "../Icons.jsx"
import { useAstro } from "../../store/AstroProvider.jsx"

const dayLabel = (iso) => {
  const d = new Date(iso)
  if (Number.isNaN(+d)) return iso || "Unscheduled"
  const today = new Date().toDateString() === d.toDateString()
  return `${today ? "Today · " : ""}${d.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "short",
  })}`
}

export default function PlannerPanel() {
  const { plans, deletePlan, send, setUi, tasks } = useAstro()

  const upcoming = useMemo(
    () =>
      tasks
        .filter((t) => !t.done && t.due)
        .sort((a, b) => new Date(a.due) - new Date(b.due))
        .slice(0, 5),
    [tasks],
  )

  return (
    <div className="page scroll">
      <div className="page-head">
        <div>
          <h1>Study planner</h1>
          <p>Spaced-repetition friendly plans, broken into sessions you can tick off.</p>
        </div>
        <span className="spacer" />
        <button
          className="btn primary"
          onClick={() => {
            setUi((u) => ({ ...u, panel: "chat" }))
            send({
              text: "Build me a two-week study plan. Ask me for my subjects and exam date first if you do not have them, then save every session.",
            })
          }}
        >
          <Icon.spark size={15} /> Build a plan
        </button>
      </div>

      {upcoming.length > 0 && (
        <>
          <div className="side-label" style={{ padding: "0 0 8px" }}>
            Next up
          </div>
          <div className="stat-row">
            {upcoming.map((t) => (
              <div className="stat" key={t.id}>
                <b style={{ fontSize: 14, fontWeight: 600 }}>{t.title}</b>
                <span>
                  {new Date(t.due).toLocaleString(undefined, {
                    weekday: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {plans.length ? (
        plans.map((plan) => {
          const byDay = new Map()
          for (const s of plan.sessions) {
            const key = s.date || "Unscheduled"
            if (!byDay.has(key)) byDay.set(key, [])
            byDay.get(key).push(s)
          }
          const totalMins = plan.sessions.reduce(
            (n, s) => n + (s.durationMins || 0),
            0,
          )
          return (
            <section key={plan.id} style={{ marginBottom: 26 }}>
              <div className="page-head" style={{ padding: "0 0 12px" }}>
                <div>
                  <h1 style={{ fontSize: 19 }}>{plan.title}</h1>
                  <p>
                    {plan.goal ? `${plan.goal} · ` : ""}
                    {plan.sessions.length} sessions ·{" "}
                    {Math.round((totalMins / 60) * 10) / 10}h total
                  </p>
                </div>
                <span className="spacer" />
                <button
                  className="btn ghost"
                  onClick={() => deletePlan(plan.id)}
                  aria-label="Delete plan"
                >
                  <Icon.trash size={15} />
                </button>
              </div>

              {[...byDay.entries()]
                .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
                .map(([day, sessions]) => (
                  <div className="plan-day" key={day}>
                    <header>
                      <Icon.calendar size={14} />
                      {dayLabel(day)}
                      <span className="spacer" />
                      <small>
                        {sessions.reduce((n, s) => n + (s.durationMins || 0), 0)} min
                      </small>
                    </header>
                    {sessions
                      .sort((a, b) => String(a.start).localeCompare(String(b.start)))
                      .map((s) => (
                        <div className="sess" key={s.id}>
                          <time>{s.start || "—"}</time>
                          <span className="bar" />
                          <div className="body">
                            <b>{s.focus || s.subject || "Study session"}</b>
                            <span>
                              {[s.subject, s.method, `${s.durationMins} min`]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                ))}
            </section>
          )
        })
      ) : (
        <div className="blank">
          <Icon.calendar size={22} />
          <b>No study plans yet</b>
          <p>
            Tell ASTRO your exam date and daily hours. It will lay out sessions,
            revision days and save each one as a task.
          </p>
        </div>
      )}
    </div>
  )
}
