/* ==========================================================================
   A small, dependency-free markdown renderer that outputs React nodes.

   Supports: #–#### headings, **bold**, *italic*, `code`, ~~strike~~, links,
   - / * bullets (one level of nesting), 1. ordered lists, > quotes,
   ``` fenced code, --- rules, and GFM pipe tables.
   Plus `highlight`: any occurrence of that string is wrapped in <mark class="hl">
   so a passage the user selected stays visibly highlighted.
   ========================================================================== */

let key = 0
const k = () => `md${key++}`

/* ---------- inline ---------- */

function withHighlight(text, highlight) {
  if (!highlight || highlight.length < 4 || !text.includes(highlight))
    return [text]
  const out = []
  let rest = text
  while (true) {
    const at = rest.indexOf(highlight)
    if (at === -1) {
      if (rest) out.push(rest)
      break
    }
    if (at > 0) out.push(rest.slice(0, at))
    out.push(
      <mark className="hl" key={k()}>
        {highlight}
      </mark>,
    )
    rest = rest.slice(at + highlight.length)
  }
  return out
}

const INLINE =
  /(\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|`[^`]+`|\*[^*\n]+\*|_[^_\n]+_|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s<)]+)/g

export function inline(src = "", highlight) {
  const nodes = []
  let last = 0
  const text = String(src)

  for (const m of text.matchAll(INLINE)) {
    if (m.index > last)
      nodes.push(...withHighlight(text.slice(last, m.index), highlight))
    const t = m[0]

    if (t.startsWith("**") || t.startsWith("__"))
      nodes.push(<strong key={k()}>{inline(t.slice(2, -2), highlight)}</strong>)
    else if (t.startsWith("~~"))
      nodes.push(<s key={k()}>{inline(t.slice(2, -2), highlight)}</s>)
    else if (t.startsWith("`")) nodes.push(<code key={k()}>{t.slice(1, -1)}</code>)
    else if (t.startsWith("[")) {
      const label = t.slice(1, t.indexOf("]"))
      const href = t.slice(t.indexOf("](") + 2, -1)
      nodes.push(
        <a key={k()} href={href} target="_blank" rel="noreferrer noopener">
          {inline(label, highlight)}
        </a>,
      )
    } else if (t.startsWith("http"))
      nodes.push(
        <a key={k()} href={t} target="_blank" rel="noreferrer noopener">
          {t.replace(/^https?:\/\//, "").slice(0, 48)}
        </a>,
      )
    else nodes.push(<em key={k()}>{inline(t.slice(1, -1), highlight)}</em>)

    last = m.index + t.length
  }
  if (last < text.length) nodes.push(...withHighlight(text.slice(last), highlight))
  return nodes
}

/* ---------- blocks ---------- */

export function renderMarkdown(src = "", { highlight, cursor } = {}) {
  const lines = String(src).replace(/\r\n/g, "\n").split("\n")
  const out = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    /* fenced code */
    if (/^\s*```/.test(line)) {
      const lang = line.replace(/^\s*```/, "").trim()
      const body = []
      i++
      while (i < lines.length && !/^\s*```/.test(lines[i])) body.push(lines[i++])
      i++
      out.push(
        <pre key={k()} data-lang={lang || undefined}>
          <code>{body.join("\n")}</code>
        </pre>,
      )
      continue
    }

    /* table */
    if (
      line.includes("|") &&
      /^\s*\|?[\s:-]*-[\s:|-]*\|?\s*$/.test(lines[i + 1] || "")
    ) {
      const cells = (row) =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim())
      const head = cells(line)
      i += 2
      const rows = []
      while (i < lines.length && lines[i].includes("|")) rows.push(cells(lines[i++]))
      out.push(
        <table key={k()}>
          <thead>
            <tr>
              {head.map((c) => (
                <th key={k()}>{inline(c, highlight)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={k()}>
                {r.map((c) => (
                  <td key={k()}>{inline(c, highlight)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>,
      )
      continue
    }

    /* heading */
    const h = line.match(/^\s*(#{1,4})\s+(.*)$/)
    if (h) {
      const Tag = `h${Math.min(h[1].length + 1, 4)}`
      out.push(<Tag key={k()}>{inline(h[2], highlight)}</Tag>)
      i++
      continue
    }

    /* rule */
    if (/^\s*([-*_]\s*){3,}$/.test(line)) {
      out.push(<hr key={k()} />)
      i++
      continue
    }

    /* quote */
    if (/^\s*>\s?/.test(line)) {
      const body = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i]))
        body.push(lines[i++].replace(/^\s*>\s?/, ""))
      out.push(
        <blockquote key={k()}>{renderMarkdown(body.join("\n"), { highlight })}</blockquote>,
      )
      continue
    }

    /* lists (supports one nested level via two-space indent) */
    const bullet = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
    if (bullet.test(line)) {
      const ordered = /^\s*\d/.test(line)
      const items = []
      while (i < lines.length && bullet.test(lines[i])) {
        const [, indent, , text] = lines[i].match(bullet)
        const node = { depth: indent.length >= 2 ? 1 : 0, text, children: [] }
        if (node.depth && items.length) items[items.length - 1].children.push(node)
        else items.push(node)
        i++
        // paragraph continuation lines belong to the current item
        while (
          i < lines.length &&
          lines[i].trim() &&
          !bullet.test(lines[i]) &&
          !/^\s*(#{1,4}\s|```|>)/.test(lines[i])
        ) {
          const target = items[items.length - 1]
          target.text += ` ${lines[i].trim()}`
          i++
        }
      }
      const List = ordered ? "ol" : "ul"
      out.push(
        <List key={k()}>
          {items.map((it) => (
            <li key={k()}>
              {inline(it.text, highlight)}
              {it.children.length ? (
                <ul>
                  {it.children.map((c) => (
                    <li key={k()}>{inline(c.text, highlight)}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </List>,
      )
      continue
    }

    /* blank */
    if (!line.trim()) {
      i++
      continue
    }

    /* paragraph */
    const para = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^\s*(#{1,4}\s|```|>|([-*+]|\d+[.)])\s)/.test(lines[i])
    )
      para.push(lines[i++])
    out.push(<p key={k()}>{inline(para.join(" "), highlight)}</p>)
  }

  if (cursor) out.push(<span className="cursor" key={k()} />)
  return out
}

/** First meaningful line, used for chat titles and note previews. */
export function firstLine(src = "", max = 60) {
  const line =
    String(src)
      .split("\n")
      .map((l) => l.replace(/^[#>\-*\s]+/, "").trim())
      .find((l) => l.length > 1) || ""
  return line.length > max ? `${line.slice(0, max - 1)}…` : line
}

export function stripMarkdown(src = "") {
  return String(src)
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`~|]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
}
