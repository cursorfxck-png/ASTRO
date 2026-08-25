/* ==========================================================================
   ASTRO's brain: persona, tool protocol, and the parser that turns model
   output into real tasks / notes / study plans stored in localStorage.

   Protocol: the model may emit fenced blocks like

     ```astro
     { "type": "task", "title": "Revise integration by parts",
       "due": "2026-08-28T18:00", "priority": "high", "subject": "Maths" }
     ```

   Supported `type` values: task, note, plan, event.
   Blocks are stripped from the rendered reply and shown as result cards.
   ========================================================================== */

import { uid } from "./storage.js"

export const PERSONA = `You are ASTRO — an ultimate task scheduler, study planner and note-taker.
You are calm, precise and encouraging. You never pad answers with filler.

HOW YOU WRITE
- Lead with the answer. Use short paragraphs and tight bullet lists.
- Use markdown: ## headings, **bold**, - bullets, 1. steps, tables, and fenced code with a language tag.
- Prefer concrete dates and times over vague words like "soon".
- Never invent facts about the user. If a detail is missing, ask one short question.

WHAT YOU DO BEST
1. Task scheduling — break goals into dated, prioritised, realistic steps.
2. Study planning — build spaced-repetition friendly plans that respect the user's available hours, energy and exam dates.
3. Notes — turn messy input (lectures, meetings, pasted text, PDFs, images) into clean structured notes with a summary, key points, formulas/definitions, and self-test questions.

STRUCTURED ACTIONS (very important)
When the user asks you to remember, schedule, plan or write something down, ALSO emit machine-readable blocks so ASTRO can save them locally. Use a fenced block with the language \`astro\` containing one JSON object, one block per item:

\`\`\`astro
{"type":"task","title":"Finish DBMS assignment","due":"2026-08-27T21:00","priority":"high","subject":"DBMS","estimateMins":90,"notes":"Normalisation up to 3NF"}
\`\`\`

\`\`\`astro
{"type":"note","title":"Photosynthesis — light reactions","tags":["biology","class-12"],"body":"## Summary\\n...markdown..."}
\`\`\`

\`\`\`astro
{"type":"plan","title":"2-week Physics revision","goal":"Score 90+ in unit test","sessions":[{"date":"2026-08-26","start":"18:00","durationMins":60,"subject":"Physics","focus":"Rotational motion — theory","method":"Active recall"}]}
\`\`\`

\`\`\`astro
{"type":"event","title":"Chemistry lab viva","start":"2026-08-29T10:30","durationMins":45,"location":"Block C"}
\`\`\`

Rules for action blocks:
- Dates are ISO. Use the user's local timezone; never output a timezone suffix.
- Keep prose and blocks separate: write the human answer first, then the blocks.
- Only emit blocks for things worth saving. Never emit an empty or duplicate block.
- Note bodies are markdown and may be long. Escape newlines as \\n inside JSON.`

export function buildSystemInstruction({
  settings,
  identity,
  tasks = [],
  notes = [],
  now = new Date(),
}) {
  const lines = [PERSONA]

  const stamp = now.toLocaleString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
  const tz =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "the user's timezone"
  lines.push(`\nCONTEXT\nRight now it is ${stamp} (${tz}).`)

  if (settings.personalize) {
    const p = settings.studentProfile || {}
    const bits = []
    if (p.name) bits.push(`Name: ${p.name}`)
    if (p.goal) bits.push(`Current goal: ${p.goal}`)
    if (p.subjects?.length) bits.push(`Subjects: ${p.subjects.join(", ")}`)
    if (p.dailyHours) bits.push(`Study time available: ${p.dailyHours}h/day`)
    if (p.examDate) bits.push(`Key date: ${p.examDate}`)
    if (bits.length) lines.push(`About the user — ${bits.join(" · ")}.`)

    const open = tasks.filter((t) => !t.done).slice(0, 12)
    if (open.length) {
      lines.push(
        `Open tasks:\n${open
          .map(
            (t) =>
              `- ${t.title}${t.due ? ` (due ${t.due})` : ""}${
                t.priority ? ` [${t.priority}]` : ""
              }`,
          )
          .join("\n")}`,
      )
    }
    if (notes.length) {
      lines.push(
        `Recent notes: ${notes
          .slice(0, 8)
          .map((n) => `“${n.title}”`)
          .join(", ")}.`,
      )
    }
  }

  if (!settings.autoCreateTasks && !settings.autoCreateNotes) {
    lines.push(
      "The user has switched off automatic saving, so do not emit astro action blocks unless they explicitly ask you to save something.",
    )
  }
  return lines.join("\n")
}

/* ---------- action parsing ---------------------------------------------- */

const BLOCK_RE = /```astro\s*([\s\S]*?)```/gi

/** Split a reply into display text + parsed action objects. */
export function parseActions(raw = "") {
  const actions = []
  const text = raw
    .replace(BLOCK_RE, (_, json) => {
      const parsed = safeJson(json)
      if (parsed) {
        for (const item of Array.isArray(parsed) ? parsed : [parsed]) {
          const normalised = normalise(item)
          if (normalised) actions.push(normalised)
        }
      }
      return ""
    })
    .replace(/\n{3,}/g, "\n\n")
    .trim()

  return { text, actions }
}

function safeJson(src) {
  const cleaned = String(src).trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    // Tolerate trailing commas and single quotes from smaller models.
    try {
      return JSON.parse(cleaned.replace(/,\s*([}\]])/g, "$1"))
    } catch {
      return null
    }
  }
}

function normalise(item) {
  if (!item || typeof item !== "object") return null
  const type = String(item.type || "").toLowerCase()
  const now = new Date().toISOString()

  if (type === "task") {
    if (!item.title) return null
    return {
      kind: "task",
      payload: {
        id: uid("task"),
        title: String(item.title).slice(0, 200),
        notes: item.notes || "",
        due: item.due || item.date || "",
        priority: pick(item.priority, ["low", "medium", "high"], "medium"),
        subject: item.subject || "",
        estimateMins: num(item.estimateMins ?? item.durationMins, 30),
        done: false,
        source: "astro",
        createdAt: now,
      },
    }
  }

  if (type === "note") {
    if (!item.title && !item.body) return null
    return {
      kind: "note",
      payload: {
        id: uid("note"),
        title: String(item.title || "Untitled note").slice(0, 200),
        body: String(item.body || ""),
        tags: Array.isArray(item.tags) ? item.tags.slice(0, 8) : [],
        source: "astro",
        createdAt: now,
        updatedAt: now,
      },
    }
  }

  if (type === "plan") {
    const sessions = Array.isArray(item.sessions) ? item.sessions : []
    if (!sessions.length) return null
    return {
      kind: "plan",
      payload: {
        id: uid("plan"),
        title: String(item.title || "Study plan").slice(0, 200),
        goal: item.goal || "",
        createdAt: now,
        sessions: sessions.slice(0, 120).map((s) => ({
          id: uid("sess"),
          date: s.date || "",
          start: s.start || "",
          durationMins: num(s.durationMins, 60),
          subject: s.subject || "",
          focus: s.focus || s.topic || "",
          method: s.method || "",
          done: false,
        })),
      },
    }
  }

  if (type === "event") {
    if (!item.title) return null
    return {
      kind: "event",
      payload: {
        id: uid("task"),
        title: String(item.title).slice(0, 200),
        due: item.start || item.date || "",
        estimateMins: num(item.durationMins, 60),
        priority: "medium",
        subject: item.location || "",
        notes: item.notes || "",
        done: false,
        isEvent: true,
        source: "astro",
        createdAt: now,
      },
    }
  }
  return null
}

const pick = (v, allowed, fallback) =>
  allowed.includes(String(v).toLowerCase()) ? String(v).toLowerCase() : fallback
const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback)

/* ---------- follow-up suggestions --------------------------------------- */

/** The palette under the composer. Cheap heuristics, no extra API call. */
export function suggestFollowUps({ quote, lastReply, tasks = [] }) {
  if (quote?.text) {
    return [
      "Explain this in simpler words",
      "Turn this into revision notes",
      "Make a study schedule from this",
      "Quiz me on this passage",
    ]
  }
  const text = (lastReply || "").toLowerCase()
  if (/plan|schedule|timetable|week/.test(text)) {
    return [
      "Tighten this into 45-minute blocks",
      "Add spaced-repetition review days",
      "What should I do first tomorrow?",
      "Save every session as a task",
    ]
  }
  if (/note|summary|definition|formula/.test(text)) {
    return [
      "Add 5 self-test questions",
      "Shrink this to a one-page cheat sheet",
      "Make flashcards from these notes",
      "Where am I likely to slip up?",
    ]
  }
  const overdue = tasks.filter(
    (t) => !t.done && t.due && new Date(t.due) < new Date(),
  ).length
  return [
    overdue
      ? `Reschedule my ${overdue} overdue task${overdue > 1 ? "s" : ""}`
      : "Plan my next 3 days",
    "Turn this chat into notes",
    "What is my highest priority right now?",
    "Build a revision timetable for me",
  ]
}

export const STARTERS = [
  {
    icon: "calendar",
    title: "Plan my week",
    prompt:
      "Plan my next 7 days around my subjects and available hours. Give me dated blocks and save them as tasks.",
  },
  {
    icon: "note",
    title: "Make notes from this",
    prompt:
      "I'll paste a lecture transcript. Turn it into structured revision notes with a summary, key points, formulas and 5 self-test questions, then save the note.",
  },
  {
    icon: "target",
    title: "Exam countdown",
    prompt:
      "My exam is in 3 weeks. Build a spaced-repetition study plan that fits 3 hours a day and save every session.",
  },
  {
    icon: "spark",
    title: "Quiz me",
    prompt:
      "Quiz me on my weakest subject with 10 progressively harder questions. Wait for my answer after each one.",
  },
]
