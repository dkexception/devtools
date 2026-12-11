# DevTools Architecture & Project Context

> **Last updated:** 2026-12-11  
> **Purpose:** Complete engineering context, architecture reference, design decisions, and instructions for future developers or AI agents extending this repository.

---

## 1. Original Vision & Planned Scope

**DevTools** is a personal, **100% offline** localhost web application designed to host everyday developer utilities behind simple routes on port **`2611`** (`http://localhost:2611`) with **no authentication** and **zero internet calls**.

### Core Principles
- **Simple, local-first stack:** Plain Node.js + Express backend serving local views, static assets, and local processing endpoints.
- **Direct paste/upload workflow:** Open a tool route, paste or upload content, and get the formatted/processed result immediately.
- **Offline execution:** No external CDNs, no Google Fonts, no external analytics, and no remote API calls. Tools rely purely on local JavaScript (Node or browser) and/or local Python (`python3`) scripts.
- **Easy scalability:** Adding a new tool should be as simple as creating a self-contained tool module and registering it in `index.js`.

### Planned Tool Roadmap
1. **JSON Prettifier** (`/json-prettifier`) — **Implemented**
2. **Markdown Renderer** (`/markdown-render`) — **Implemented**
3. **Quick Text File Generator** — *Planned* (pending clarification on browser download vs. saving directly to disk)
4. Future daily utilities (each mounted under its own route and registered in `index.js`).

---

## 2. What Has Been Built So Far

- **Project scaffolding & Git setup**
  - Initialized Node project (`package.json`, `type: commonjs`) and Git repository on `main`.
  - Configured `.gitignore` to ignore `node_modules/`, `.DS_Store`, `*.log`, and `.env`.
  - Installed `express` (`^5.3.0`), `ejs` (`^7.0.2`), `marked` (`^18.4.1`), and `dompurify` (`^3.5.1`).
  - Configured `npm start` (`node index.js`), `npm run dev` (`node --watch index.js`), and `npm test` (`node --test test/*.test.js`).
- **Scalable Express Server & Shared UI**
  - `index.js` runs on port `2611` (`process.env.PORT` override supported), exposes tool metadata and `currentPath` via `res.locals`, mounts every registered tool router automatically, renders the home page (`/`), and handles unknown routes (`404`).
  - Shared dark-mode developer CSS (`public/css/main.css`) using system UI & system monospace font stacks (zero external assets).
  - Shared navigation bar (`views/partials/header.ejs`) with a home link, active tool breadcrumb, an automatic tool-switcher dropdown (shown once 2+ tools are registered), and an offline port indicator pill.
- **Tool 1: JSON Prettifier (`/json-prettifier`)**
  - Full-viewport `<textarea>` ready for immediate paste.
  - Auto-formats once on `paste` using JavaScript's built-in `JSON.parse()` + `JSON.stringify()`.
  - Does **not** auto-format on every keystroke while editing manually; provides a **Format** button (and `Ctrl/Cmd + Enter` shortcut) above the textarea for reformatting edited JSON.
  - **Copy** button (uses `navigator.clipboard.writeText` with a `document.execCommand('copy')` fallback) and **Clear** button (resets text, error state, and refocuses the textarea).
  - Indentation selector (`2 spaces`, `4 spaces`, `Tab`).
  - Invalid JSON stays untouched in the textarea with a red border/glow (`.has-error`) and an inline error status indicator showing the syntax error message.
  - Exposes `POST /json-prettifier/api/format` backed by the same shared `prettifier.js` module.
- **Tool 2: Markdown Renderer (`/markdown-render`)**
  - Full-viewport 2-pane split workspace (`.split-editor-shell`): editable raw Markdown `<textarea>` on the left, read-only live rendered preview on the right.
  - Live-renders as you type or paste using a local UMD module (`renderer.js`) powered by `marked` (GFM enabled: headings, tables, task lists, strikethrough, fenced code blocks, autolinks) and sanitized via `DOMPurify` (browser) / fallback HTML sanitizer (Node).
  - External `http(s)://` links in preview open safely with `target="_blank" rel="noopener noreferrer"`.
  - Toolbar includes **Copy** (rich rendered `text/html` via `ClipboardItem` / DOM selection fallback), **Copy Text** (plain text), **Copy HTML** (raw sanitized HTML markup), and **Clear**, plus live word/character status.
  - Exposes `POST /markdown-render/api/render` and serves local vendor bundles (`/markdown-render/static/vendor/marked.umd.js`, `/markdown-render/static/vendor/purify.min.js`) directly from `node_modules/` with zero network calls.
- **Automated Tests**
  - `test/app.test.js` using Node's built-in `node:test` and `node:assert/strict` verifies default port `2611`, `prettifyJson` and `renderMarkdown` unit behavior (including GFM and XSS sanitization), and HTTP responses for `/`, `/json-prettifier`, `/markdown-render`, static/vendor assets, API endpoints, and `404` handling.

---

## 3. Architecture Overview

```mermaid
flowchart TD
    Client["Browser at http://localhost:2611"] --> ExpressApp["Express 5 App (index.js :2611)"]

    ExpressApp --> SharedLocals["res.locals middleware (tools, currentPath, port)"]
    SharedLocals --> StaticPublic["/css, /js (public/)"]
    SharedLocals --> HomeRoute["GET / -> views/home.ejs"]
    SharedLocals --> Registry["Central tools array in index.js"]
    SharedLocals --> NotFound["404 Catch-all -> views/not-found.ejs"]

    Registry --> JsonTool["/json-prettifier Router (tools/json-prettifier/index.js)"]
    Registry --> MdTool["/markdown-render Router (tools/markdown-render/index.js)"]
    Registry -. "Future tool registration" .-> FutureTool["/new-tool Router (tools/new-tool/index.js)"]

    JsonTool --> JsonView["GET / -> tools/json-prettifier/views/index.ejs"]
    JsonTool --> JsonStatic["GET /static/* -> tool public/ & prettifier.js"]
    JsonTool --> JsonApi["POST /api/format -> prettifier.js"]
    JsonView --> SharedHeader["views/partials/header.ejs"]
    JsonView --> PrettifierUMD["Shared UMD Logic (prettifier.js)"]
    JsonApi --> PrettifierUMD

    MdTool --> MdView["GET / -> tools/markdown-render/views/index.ejs"]
    MdTool --> MdStatic["GET /static/* -> public/, vendor/, renderer.js"]
    MdTool --> MdApi["POST /api/render -> renderer.js"]
    MdView --> SharedHeader
    MdView --> RendererUMD["Shared UMD Logic (renderer.js)"]
    MdApi --> RendererUMD
```

### Directory Structure

```text
devtools/
├── .gitignore
├── index.js                              # Entry point, port 2611, central tool registry
├── package.json
├── package-lock.json
├── docs/
│   └── architecture-and-context.md       # This document
├── public/
│   └── css/
│       └── main.css                      # Shared offline theme & layout styles
├── views/
│   ├── partials/
│   │   └── header.ejs                    # Shared top bar & automatic tool switcher
│   ├── home.ejs                          # Dynamic grid of all registered tools
│   └── not-found.ejs                     # 404 page
├── tools/
│   ├── json-prettifier/
│   │   ├── index.js                      # Tool Express router (UI + API + static)
│   │   ├── prettifier.js                 # UMD JS formatter shared by Node & browser
│   │   ├── views/
│   │   │   └── index.ejs                 # Tool UI (includes shared header partial)
│   │   └── public/
│   │       └── app.js                    # Client DOM & clipboard event handlers
│   └── markdown-render/
│       ├── index.js                      # Tool Express router (UI + API + vendor/static)
│       ├── renderer.js                   # UMD Markdown renderer + sanitizer (marked + DOMPurify)
│       ├── views/
│       │   └── index.ejs                 # Split-pane UI (includes shared header partial)
│       └── public/
│           └── app.js                    # Live preview & rich/plain/HTML copy handlers
└── test/
    └── app.test.js                       # Node test suite (unit + HTTP route tests)
```

---

## 4. Key Engineering Decisions & Rationale

| Decision | Choice Made | Why |
| :--- | :--- | :--- |
| **HTTP Framework** | Express `5.3.0` (`commonjs`) | Simple, familiar, minimal boilerplate, clean sub-router mounting (`app.use(tool.route, tool.router)`). Note: Express 5 requires `/*splat` syntax if wildcard params are ever used; 404 is handled via terminal `app.use(...)`. |
| **Templating** | EJS (`7.0.2`) | Zero build step, keeps shared header/tool-switcher DRY across `/` and every tool page, and renders tool cards directly from `tools` in `index.js`. |
| **Offline Styling & Fonts** | Plain CSS in `public/css/main.css` with system font stacks | Guarantees 100% offline operation with zero external requests or build tools (no Tailwind/Vite/CDN required). |
| **JSON Prettifier Engine** | Native `JSON.parse()` + `JSON.stringify()` in a UMD module (`prettifier.js`) | Zero runtime dependencies, instant formatting on paste, and single-source-of-truth shared between client UI and `POST /json-prettifier/api/format`. Future options discussed: `json5` (comments/trailing commas), `prettier`, or `python3 -m json.tool` for streaming large files. |
| **Paste vs. Edit UX** | Auto-format only on `paste`; manual edits require clicking **Format** (`Ctrl/Cmd + Enter`) | Prevents cursor jumping and broken intermediate states while editing JSON by hand. |
| **Modular Tool Packaging** | Self-contained `tools/<tool-id>/` directories | Keeps each tool's router, backend JS/Python scripts, EJS view, and client static files isolated without polluting global folders. |
| **Test Runner** | Node built-in `node --test` | Zero extra dev dependencies (`v24.14.0` available locally) and exports `{ app, tools, PORT }` from `index.js` without auto-binding port `2611` when imported in tests. |
| **Git State** | Repo initialized on `main` and all initial files staged | `git commit` was left for the user because `user.name` and `user.email` were not configured globally in Git. |

---

## 5. Guide for Future AI Agents Extending This Repo

Follow these conventions when adding new tools or modifying existing ones:

### 5.1 How to Add a New Tool
1. **Create a self-contained folder** under `tools/<tool-slug>/`:
   - `tools/<tool-slug>/index.js`: Export an `express.Router()`.
     - Serve tool-specific static assets with `router.use('/static', express.static(path.join(__dirname, 'public')))`.
     - Render the tool view using `res.render(path.join(__dirname, 'views', 'index.ejs'))`.
     - Add any backend endpoints (e.g., `POST /api/...`) for Node or Python script execution.
   - `tools/<tool-slug>/views/index.ejs`:
     - Link `/css/main.css`.
     - Reuse the shared header: `<%- include('../../../views/partials/header', { toolTitle: 'Tool Name' }) %>`.
     - Load tool scripts from `/<tool-slug>/static/...`.
   - `tools/<tool-slug>/public/`: Tool-specific client JS/CSS.
   - *(Optional)* Python or Node helper scripts inside `tools/<tool-slug>/`:
     - If invoking Python (`python3`), use `child_process.spawn` / `execFile` with explicit argument arrays (no shell interpolation) and stream stdin/stdout safely, with proper error handling and timeouts.
2. **Register the tool in `index.js`**:
   Add one object to the `tools` array:
   ```js
   {
     id: '<tool-slug>',
     name: 'Display Name',
     description: 'Concise 1-line description shown on the home card.',
     route: '/<tool-slug>',
     badge: 'SHORT_TAG',
     router: require('./tools/<tool-slug>'),
   }
   ```
   Everything else—mounting the Express router, displaying the card on `/`, and populating the header switcher dropdown—happens automatically.
3. **Preserve 100% offline guarantees**:
   - Never add `<script src="https://...">`, `<link href="https://...">`, external fonts, or runtime `fetch()` calls to external domains.
   - If an npm package is needed for offline parsing/rendering (e.g., `marked` for Markdown, `json5` for relaxed JSON), install it into `node_modules/` so it runs completely offline at runtime.
4. **Reuse shared CSS classes & avoid duplication**:
   - Use `.tool-page`, `.tool-toolbar`, `.tool-toolbar-actions`, `.editor-shell`, `.code-textarea`, `.btn`, `.btn-primary`, `.select-control`, and `.status-indicator` from `public/css/main.css` so all tools share a cohesive UI.
   - Avoid duplicating validation/formatting logic between server and browser—use shared UMD modules or call the local Express API endpoint.
5. **Update tests & verify**:
   - Add unit and HTTP route tests in `test/app.test.js` (or `test/<tool-slug>.test.js`) and run `npm test` to confirm all tests pass.
   - Note for sandboxed agent runs: loopback socket binding/connections in HTTP tests (`127.0.0.1`) may hit `EPERM` inside restricted sandboxes and require running `npm test` outside the sandbox.
