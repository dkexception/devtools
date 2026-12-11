# DevTools

A fast, **100% offline** localhost suite of daily developer utilities powered by a plain Node.js + Express server on port **`2611`**.

No authentication, no external CDNs, and no internet calls—just launch the server, open `http://localhost:2611`, paste or drop your content, and go.

---

## What Has Been Built

- **Scalable Express Server (`index.js`)**
  - Runs locally on port `2611` (`http://localhost:2611`).
  - Dynamic home dashboard (`/`) generated automatically from a central `tools` registry in `index.js`.
  - Shared offline styling (`public/css/main.css`), shared navigation header with automatic tool switcher (`views/partials/header.ejs`), and `404` handling.
- **JSON Prettifier (`/json-prettifier`)**
  - Full-screen editor ready for immediate JSON pasting.
  - Auto-formats once on `paste` using JavaScript's built-in `JSON.parse()` / `JSON.stringify()`.
  - Supports manual editing without interrupting typing, plus a **Format** button (`Ctrl/Cmd + Enter`), **Copy** to clipboard, **Clear**, and indentation options (`2 spaces`, `4 spaces`, `Tab`).
  - Preserves invalid JSON as-is while highlighting the editor border in red and showing the syntax error message.
  - Includes a local `POST /json-prettifier/api/format` endpoint.
- **Markdown Renderer (`/markdown-render`)**
  - Full-screen 2-pane split workspace: editable Markdown editor on the left, read-only live preview on the right.
  - Supports GitHub Flavored Markdown (headings, tables, task lists, strikethrough, fenced code blocks, autolinks) using local `marked` + `DOMPurify` with zero external calls.
  - Includes **Copy** (rich rendered content), **Copy Text** (plain text), **Copy HTML** (raw sanitized HTML), and **Clear**, plus a local `POST /markdown-render/api/render` endpoint.
- **Automated Test Suite (`test/app.test.js`)**
  - Covers default port config, JSON formatting, GFM Markdown rendering & sanitization, and Express route responses using Node's built-in `node --test` runner.
- **Architecture & Agent Context (`docs/architecture-and-context.md`)**
  - Documents architecture, Mermaid flow diagram, design decisions, and instructions for adding future tools.

---

## Getting Started

### Prerequisites
- **Node.js** (tested on `v24.14.0`) and **npm**

### Installation & Running

1. Install dependencies (if not already installed):
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   npm start
   ```
   Or run with auto-reload during development (`node --watch`):
   ```bash
   npm run dev
   ```

3. Open in your browser:
   ```text
   http://localhost:2611
   ```

### Running Tests

```bash
npm test
```

---

## Adding a New Tool

Each tool lives in its own folder under `tools/<tool-name>/` with its own Express router, view(s), and static assets, and is registered in `index.js`:

1. Create `tools/<tool-name>/index.js` exporting an Express `router`.
2. Add an entry to the `tools` array in `index.js` with `id`, `name`, `description`, `route`, `badge`, and `router`.
3. Restart the server—the route is mounted automatically and appears on the home page.

See [`docs/architecture-and-context.md`](docs/architecture-and-context.md) for full details and conventions.
