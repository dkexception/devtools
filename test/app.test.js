const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { app, PORT } = require('../index');
const { prettifyJson } = require('../tools/json-prettifier/prettifier');
const { renderMarkdown } = require('../tools/markdown-render/renderer');

function request(server, method, reqPath, body) {
  return new Promise((resolve, reject) => {
    const address = server.address();
    const options = {
      hostname: '127.0.0.1',
      port: address.port,
      path: reqPath,
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve({ status: res.statusCode, headers: res.headers, body: data });
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

test('default server port is configured to 2611', () => {
  assert.equal(PORT, 2611);
});

test('prettifyJson formats valid JSON and preserves error info on invalid JSON', () => {
  const valid = prettifyJson('{"b":1,"a":[2,3]}', '2');
  assert.equal(valid.ok, true);
  assert.equal(valid.empty, false);
  assert.equal(valid.formatted, '{\n  "b": 1,\n  "a": [\n    2,\n    3\n  ]\n}');

  const tabbed = prettifyJson('{"k":"v"}', 'tab');
  assert.equal(tabbed.ok, true);
  assert.equal(tabbed.formatted, '{\n\t"k": "v"\n}');

  const empty = prettifyJson('   \n  ', '2');
  assert.equal(empty.ok, true);
  assert.equal(empty.empty, true);

  const invalid = prettifyJson('{bad json', '2');
  assert.equal(invalid.ok, false);
  assert.equal(invalid.empty, false);
  assert.ok(invalid.error.length > 0);
});

test('Express routes render home, JSON prettifier, static assets, API, and 404', async () => {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const home = await request(server, 'GET', '/');
    assert.equal(home.status, 200);
    assert.match(home.body, /JSON Prettifier/);
    assert.match(home.body, /href="\/json-prettifier"/);

    const toolPage = await request(server, 'GET', '/json-prettifier');
    assert.equal(toolPage.status, 200);
    assert.match(toolPage.body, /id="json-input"/);
    assert.match(toolPage.body, /id="format-btn"/);
    assert.match(toolPage.body, /id="copy-btn"/);
    assert.match(toolPage.body, /id="clear-btn"/);

    const css = await request(server, 'GET', '/css/main.css');
    assert.equal(css.status, 200);

    const prettifierJs = await request(server, 'GET', '/json-prettifier/static/prettifier.js');
    assert.equal(prettifierJs.status, 200);

    const appJs = await request(server, 'GET', '/json-prettifier/static/app.js');
    assert.equal(appJs.status, 200);

    const apiValid = await request(server, 'POST', '/json-prettifier/api/format', {
      text: '{"hello":"world"}',
      indent: '2',
    });
    assert.equal(apiValid.status, 200);
    assert.equal(JSON.parse(apiValid.body).formatted, '{\n  "hello": "world"\n}');

    const apiInvalid = await request(server, 'POST', '/json-prettifier/api/format', {
      text: 'not json',
    });
    assert.equal(apiInvalid.status, 400);
    assert.equal(JSON.parse(apiInvalid.body).ok, false);

    const notFound = await request(server, 'GET', '/does-not-exist');
    assert.equal(notFound.status, 404);
    assert.match(notFound.body, /404/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('renderMarkdown supports GFM features, empty input, and sanitizes unsafe HTML', () => {
  const empty = renderMarkdown('   \n  ');
  assert.equal(empty.ok, true);
  assert.equal(empty.empty, true);
  assert.equal(empty.html, '');

  const gfm = renderMarkdown('# Title\n\n- [x] Task\n\n~~old~~ [link](https://example.com)\n\n| A | B |\n| - | - |\n| 1 | 2 |');
  assert.equal(gfm.ok, true);
  assert.equal(gfm.empty, false);
  assert.match(gfm.html, /<h1>Title<\/h1>/);
  assert.match(gfm.html, /type="checkbox"/);
  assert.match(gfm.html, /<del>old<\/del>/);
  assert.match(gfm.html, /target="_blank" rel="noopener noreferrer"/);
  assert.match(gfm.html, /<table>/);

  const unsafe = renderMarkdown('Hello <script>alert(1)</script><img src="x" onerror="alert(2)"> [bad](javascript:alert(3))');
  assert.equal(unsafe.ok, true);
  assert.doesNotMatch(unsafe.html, /<script/i);
  assert.doesNotMatch(unsafe.html, /onerror/i);
  assert.doesNotMatch(unsafe.html, /javascript:/i);
});

test('Express routes render Markdown Renderer, offline vendor assets, API, and tool switcher', async () => {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const home = await request(server, 'GET', '/');
    assert.equal(home.status, 200);
    assert.match(home.body, /Markdown Renderer/);
    assert.match(home.body, /href="\/markdown-render"/);

    const mdPage = await request(server, 'GET', '/markdown-render');
    assert.equal(mdPage.status, 200);
    assert.match(mdPage.body, /id="markdown-input"/);
    assert.match(mdPage.body, /id="markdown-preview"/);
    assert.match(mdPage.body, /id="copy-rich-btn"/);
    assert.match(mdPage.body, /id="copy-text-btn"/);
    assert.match(mdPage.body, /id="copy-html-btn"/);
    assert.match(mdPage.body, /id="clear-btn"/);
    assert.match(mdPage.body, /aria-label="Switch tool"/);

    const markedJs = await request(server, 'GET', '/markdown-render/static/vendor/marked.umd.js');
    assert.equal(markedJs.status, 200);

    const purifyJs = await request(server, 'GET', '/markdown-render/static/vendor/purify.min.js');
    assert.equal(purifyJs.status, 200);

    const rendererJs = await request(server, 'GET', '/markdown-render/static/renderer.js');
    assert.equal(rendererJs.status, 200);

    const appJs = await request(server, 'GET', '/markdown-render/static/app.js');
    assert.equal(appJs.status, 200);

    const apiRender = await request(server, 'POST', '/markdown-render/api/render', {
      text: '## Hello\n\n**World**',
    });
    assert.equal(apiRender.status, 200);
    const parsed = JSON.parse(apiRender.body);
    assert.equal(parsed.ok, true);
    assert.match(parsed.html, /<h2>Hello<\/h2>/);
    assert.match(parsed.html, /<strong>World<\/strong>/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
