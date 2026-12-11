const path = require('path');
const express = require('express');
const { renderMarkdown } = require('./renderer');

const router = express.Router();

const markedUmdPath = path.join(
  path.dirname(require.resolve('marked/package.json')),
  'lib',
  'marked.umd.js'
);
const domPurifyMinPath = path.join(
  path.dirname(require.resolve('dompurify')),
  'purify.min.js'
);

router.use('/static', express.static(path.join(__dirname, 'public')));

router.get('/static/vendor/marked.umd.js', (req, res) => {
  res.sendFile(markedUmdPath);
});

router.get('/static/vendor/purify.min.js', (req, res) => {
  res.sendFile(domPurifyMinPath);
});

router.get('/static/renderer.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'renderer.js'));
});

router.get('/', (req, res) => {
  res.render(path.join(__dirname, 'views', 'index.ejs'));
});

router.post('/api/render', (req, res) => {
  const { text = '' } = req.body || {};
  const result = renderMarkdown(text);
  res.status(result.ok ? 200 : 400).json(result);
});

module.exports = router;
