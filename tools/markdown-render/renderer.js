(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('marked'), null);
  } else {
    root.MarkdownRenderer = factory(root.marked, root.DOMPurify);
  }
})(typeof self !== 'undefined' ? self : this, function (markedLib, domPurifyLib) {
  function createMarkdownEngine() {
    const MarkedClass = markedLib && markedLib.Marked;
    const BaseRenderer = markedLib && markedLib.Renderer;

    if (!MarkedClass || !BaseRenderer) {
      throw new Error('marked library is required to render Markdown');
    }

    const renderer = new BaseRenderer();
    const baseLink = BaseRenderer.prototype.link;

    renderer.link = function (linkArg) {
      const html = baseLink.call(this, linkArg);
      const href = linkArg && typeof linkArg.href === 'string' ? linkArg.href : '';
      if (/^https?:\/\//i.test(href)) {
        return html.replace(/^<a /, '<a target="_blank" rel="noopener noreferrer" ');
      }
      return html;
    };

    return new MarkedClass({
      gfm: true,
      breaks: false,
      renderer,
    });
  }

  /**
   * Fallback sanitizer used in non-DOM environments (such as Node.js API/tests)
   * when DOMPurify does not have a browser Document instance.
   */
  function sanitizeFallbackHtml(html) {
    return String(html || '')
      .replace(/<\s*(script|style|iframe|object|embed|form|meta|link|base)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
      .replace(/<\s*(script|style|iframe|object|embed|form|meta|link|base)\b[^>]*\/?>/gi, '')
      .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\s+(href|src|action|formaction)\s*=\s*(['"]?)\s*(?:javascript|vbscript|data:text\/html):[^'">\s]*\2/gi, '');
  }

  function sanitizeHtml(rawHtml) {
    const purifier =
      domPurifyLib ||
      (typeof globalThis !== 'undefined' ? globalThis.DOMPurify : null);

    if (purifier && purifier.isSupported && typeof purifier.sanitize === 'function') {
      return purifier.sanitize(rawHtml, {
        USE_PROFILES: { html: true },
        ADD_ATTR: ['target', 'rel'],
      });
    }

    return sanitizeFallbackHtml(rawHtml);
  }

  let engine = null;

  function getEngine() {
    if (!engine) {
      engine = createMarkdownEngine();
    }
    return engine;
  }

  /**
   * Parses GitHub Flavored Markdown into sanitized HTML.
   * Returns { ok: true, empty, html } or { ok: false, empty: false, error }.
   */
  function renderMarkdown(rawText) {
    if (typeof rawText !== 'string' || rawText.trim().length === 0) {
      return { ok: true, empty: true, html: '' };
    }

    try {
      const rawHtml = getEngine().parse(rawText);
      const html = sanitizeHtml(rawHtml);
      return {
        ok: true,
        empty: false,
        html,
      };
    } catch (err) {
      return {
        ok: false,
        empty: false,
        error: err && err.message ? err.message : 'Unable to render Markdown',
      };
    }
  }

  return { renderMarkdown, sanitizeHtml };
});
