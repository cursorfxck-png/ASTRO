# ASTRO — AI task scheduler, study planner & notes

A pixel-faithful recreation of the reference AI-chat interface, wired to the
**Gemini API** and rebuilt around one job: getting your work planned, scheduled
and written down.

- **JSX + React 19 + Vite** — plain JavaScript, no TypeScript, no build magic.
- **No login, no server, no database.** Chats, tasks, notes, plans, settings,
  user ID and interface ID all live in `localStorage` and are pre-loaded on boot.
- **Every Gemini model.** A curated catalogue plus a live `models.list` call, so
  new models show up the moment your key can see them.
- **Streaming answers**, Google Search grounding, image/PDF/text attachments,
  dictation, light/dark themes and full keyboard control.

---

## 1. Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

No Node installed? Open **`prebuilt/index.html`** straight from the file system —
it is the same app, already bundled.

```bash
npm run build         # production build in dist/
npm run preview       # serve the production build
```

## 2. Your API key

A key is already bundled so the app works on first launch. To change it:

- **In the app:** Settings (`⌘,`) → *API key* → paste → Save. Stored under
  `astro.v1.apiKey` in your browser only.
- **At build time:** copy `.env.example` to `.env.local` and set
  `VITE_GEMINI_API_KEY=...`

> ⚠️ **Read this.** A front-end-only app cannot hide a key — anyone who opens
> DevTools on a deployed copy can read it. Keep this build local/personal, and
> rotate the bundled key at <https://aistudio.google.com/apikey> before you host
> it anywhere public.
>
> Keys from AI Studio look like `AIza...`. If yours starts with `AQ.` or `ya29.`
> it is an OAuth access token: ASTRO will automatically send it as a
> `Bearer` token, but those expire in about an hour, so grab a real API key for
> day-to-day use.

## 3. What ASTRO does with your requests

Ask for a plan, a schedule or notes and the model answers **and** emits hidden
action blocks that ASTRO turns into real, local records:

````text
```astro
{"type":"task","title":"Revise 3NF","due":"2026-08-27T21:00","priority":"high"}
```
````

| Block  | Becomes                                            |
| ------ | -------------------------------------------------- |
| `task` | a row in **Tasks** with due date, priority, subject |
| `note` | a markdown note in **Notes**                        |
| `plan` | a **Study planner** plan + one task per session      |
| `event`| a time-boxed task                                   |

Toggle this off in Settings → *About you* → auto-save switches.

## 4. Interface tour

| Area | What to try |
| --- | --- |
| Top bar | Rename the chat, flip **Personalize**, toggle deep thinking, light/dark, wide mode |
| Answer block | Collapse it with the chevron, copy or retry from the hover tools |
| Any answer text | **Select it** → a blue **Reply** pill appears → the quote lands in the composer and stays highlighted in the transcript |
| Composer | `/` opens the suggestion palette · `↑` `↓` navigate · `↵` select · `esc` close |
| Model pill | Search every Gemini model, refresh the live list, nudge creativity |
| Sidebar | Grouped history (Today / Yesterday / …), search, Tasks, Study planner, Notes |

Shortcuts: `⌘K` new chat · `⌘B` sidebar · `⌘,` settings · `esc` clear quote.

## 5. What is stored locally

| Key | Contents |
| --- | --- |
| `astro.v1.identity` | `userId`, `deviceId`, fresh `interfaceId` per session, session count |
| `astro.v1.settings` | model, temperature, toggles, theme, student profile |
| `astro.v1.apiKey` | your Gemini key (separate slot, so resetting data keeps it) |
| `astro.v1.chats` | every chat with full message history, sources and saved-item links |
| `astro.v1.tasks` / `.notes` / `.plans` | your work |
| `astro.v1.ui` | active chat, open panel, sidebar state |

Settings → *Data* shows all of it, and exports/imports the whole workspace as
JSON. If localStorage is blocked (hard private mode), ASTRO falls back to memory
for the session instead of crashing.

## 6. Project layout

```
src/
  main.jsx                 React entry
  App.jsx                  shell, routing between panels, shortcuts, toasts
  store/AstroProvider.jsx  all state + persistence + the send loop
  lib/
    gemini.js              REST client: listModels, SSE streaming, countTokens
    models.js              model catalogue + live merge
    astro.js               persona, action protocol, parser, suggestions
    storage.js             localStorage engine, identity, export/import
    markdown.jsx           tiny markdown → React renderer with highlighting
    config.js              bundled key / env plumbing
  components/
    TopBar, Sidebar, ChatView, Message, Composer, ModelPicker,
    SettingsModal, Icons, panels/{TasksPanel,PlannerPanel,NotesPanel}
  styles/theme.css         design tokens (dark + light)
  styles/app.css           layout and components
prebuilt/                  zero-install bundled build (open index.html)
```

## 7. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `401` / `403` | Key is wrong, expired or an OAuth token — paste an `AIza...` key |
| `429` | Free-tier rate limit; switch to Flash or wait a minute |
| Model missing | Settings → *API key* → **Test key & refresh models** |
| Nothing streams | Some corporate proxies strip SSE — turn off *Stream replies* |
| Dictation silent | Web Speech API needs Chrome or Edge |

MIT licensed. Built to be edited — start in `src/styles/app.css` for looks and
`src/lib/astro.js` for behaviour.

---

## Design system — liquid glass + multichrome icons

The second design pass adds an iOS 26/27 style material layer on top of the
original interface. It lives in one file, `src/styles/liquid.css`, which loads
after `app.css` in `src/main.jsx`. Delete that single import and the app falls
back to the flat original look — nothing else depends on it.

**Liquid glass on the chat box**

- Translucent tint + `backdrop-filter: blur(26px) saturate(190%)`, so whatever
  scrolls behind the composer is smeared into colour rather than hidden.
- A specular highlight sweeps the top-left corner, a 1px inner rim traces the
  edge, and a soft blue bloom refracts out of the bottom edge.
- The dock paints an ambient blue/violet glow *behind* the composer, because
  glass needs something coloured to bend. Without it, blur has nothing to work
  with on a flat page.
- Focus lifts the composer 1px and swaps the rim for a blue halo.
- Menus, popovers, modals and toasts keep the same rim, specular and shadow but
  use a near-opaque fill. They float over live text, and legibility wins over
  translucency.

**Multichrome icons**

- `src/components/Icons.jsx` is a set of 42 hand-drawn 24x24 glyphs. Every icon
  is unique — no icon is reused with a different label.
- Each glyph is painted with two gradient ramps: a primary ramp for the
  silhouette and a contrasting accent ramp for the one detail that identifies it
  (red calendar header, orange clock hands, gold note rules, mint refresh arrow).
- Gradient ids are minted per instance with `useId()`, so the same icon can be
  rendered many times on a page without id collisions.
- The settings glyph is an Apple-style cog: eight rounded teeth on a brushed
  silver ramp, punched with a real centre hole via an SVG mask, with a blue ring
  in the bore.

**iOS 27 curvature and controls**

- Every radius token grows (`--r-12` goes 12px -> 20px); the composer is 28px,
  modals 30px, cards 18px, pills fully round.
- Motion uses the iOS spring curve `cubic-bezier(0.32, 0.72, 0, 1)`; buttons
  scale down on press instead of changing colour.
- Controls were rebuilt to match: a 40x25 switch with a 21px knob and real knob
  shadow, a segmented control with a glass thumb, and a 5px slider track with a
  floating 19px white thumb.

**Accessibility and fallbacks**

- `@supports not (backdrop-filter: ...)` swaps every glass surface to a solid
  fill, so older browsers get an opaque, readable interface.
- `prefers-reduced-motion` removes the hover lifts and focus translation.
- Keyboard focus rings are scoped to buttons and links; text fields keep their
  own focus treatment so nothing double-rings.
- Phones tighten the curvature, square off the panel edges, and pad the dock by
  `env(safe-area-inset-bottom)` for the home indicator.

---

## v1.1 correction pass

### Errors and Gemini reliability

- Every error is converted to a short, human-readable toast. Long provider
  messages are word-clamped, the original remains in the tooltip, and every
  toast has a visible **Cancel** control plus an accessible dismiss label.
- API keys now travel in the `x-goog-api-key` request header instead of the URL.
  Failed network entries no longer expose a key in DevTools, history or logs.
- `models.list` is authoritative after it succeeds. ASTRO only shows
  conversational models supported by the current key; image, Imagen, Veo, TTS,
  embedding, native-audio and live-only models are removed from the chat picker.
- A stale model returning 404 causes one live-catalogue refresh and one safe
  fallback to an available chat model. 429 responses start a local cooldown so
  repeated clicks do not create a burst of more failed requests.
- Conversation titles are now generated locally from the first prompt. The old
  second request to a hard-coded Flash-Lite model was removed, saving latency,
  quota and a possible second 404.
- No key is bundled in this release. Paste a fresh key in Settings, or use
  `VITE_GEMINI_API_KEY` for a private local build. Rotate any key that has been
  visible in screenshots or console output.

### Navigation and responsive repair

- Desktop sidebar visibility and mobile drawer visibility are separate states.
  Closing the drawer on a phone can no longer hide navigation after resizing or
  reopening on desktop. Existing v1 state migrates once and restores the desktop
  sidebar automatically.
- Settings becomes an iOS-style bottom sheet on phones, with compact Key,
  Profile, Model and Data tabs; key actions stack below 380px.
- Task input, Add button, filters, stats, cards, model picker and composer are
  constrained down to 320px with no horizontal scroll.
- The Settings glyph is the supplied graphite circular design (`#616161` shell,
  layered `#d1d1d1`/`#bdbdbd` turbine gear) everywhere Settings appears.

### Adaptive performance and micro-interactions

`src/lib/performance.js` is a zero-rerender performance governor. It scores
memory, CPU, Save-Data/effective connection, reduced-motion preference, battery,
measured frame rate and long tasks, then sets `data-performance` to `high`,
`balanced` or `lite`. CSS dynamically scales blur, saturation, glow, shadow and
animation cost. Specular light follows a fine pointer through one throttled
animation frame, effects pause when the tab is hidden, and constrained devices
turn off secondary backdrop filters while preserving layout and readability.

### Visual/accessibility QA

The release was rendered and asserted at 1440, 1114, 390 and 320 CSS pixels.
Covered states: desktop chat, light mode, 320px Settings, 320px Tasks, 429 toast,
model filtering and phone-drawer-to-desktop resize. All true overflow audits,
page-error checks and functional assertions pass.
