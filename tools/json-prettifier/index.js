const path = require('path');
const express = require('express');
const { prettifyJson } = require('./prettifier');

const router = express.Router();

router.use('/static', express.static(path.join(__dirname, 'public')));

router.get('/static/prettifier.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'prettifier.js'));
});

router.get('/', (req, res) => {
  res.render(path.join(__dirname, 'views', 'index.ejs'));
});

router.post('/api/format', (req, res) => {
  const { text = '', indent = '2' } = req.body || {};
  const result = prettifyJson(text, indent);
  res.status(result.ok ? 200 : 400).json(result);
});

module.exports = router;
