const path = require('path');
const express = require('express');

const PORT = Number(process.env.PORT) || 2611;

/**
 * Central tool registry.
 * To add a new tool:
 * 1. Create a router module in ./tools/<tool-name>/index.js
 * 2. Register an entry below with its metadata and router
 */
const tools = [
  {
    id: 'json-prettifier',
    name: 'JSON Prettifier',
    description: 'Paste or edit raw JSON to auto-format, validate syntax, and copy to clipboard.',
    route: '/json-prettifier',
    badge: 'JSON',
    router: require('./tools/json-prettifier'),
  },
  {
    id: 'markdown-render',
    name: 'Markdown Renderer',
    description: 'Write or paste Markdown for live GFM preview and copy as rich text, plain text, or HTML.',
    route: '/markdown-render',
    badge: 'MD',
    router: require('./tools/markdown-render'),
  },
];

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const toolMeta = tools.map(({ router, ...meta }) => meta);

app.use((req, res, next) => {
  res.locals.tools = toolMeta;
  res.locals.currentPath = req.path;
  res.locals.port = PORT;
  next();
});

for (const tool of tools) {
  app.use(tool.route, tool.router);
}

app.get('/', (req, res) => {
  res.render('home');
});

app.use((req, res) => {
  res.status(404).render('not-found', { requestedPath: req.path });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`DevTools running offline at http://localhost:${PORT}`);
  });
}

module.exports = { app, tools, PORT };
