(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.JsonPrettifier = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  function resolveIndent(indentOption) {
    if (indentOption === 'tab' || indentOption === '\t') return '\t';
    const spaces = Number(indentOption);
    return Number.isInteger(spaces) && spaces > 0 ? spaces : 2;
  }

  /**
   * Parses and formats raw JSON text using JavaScript's built-in JSON parser.
   * Returns { ok: true, empty, formatted } on success or { ok: false, empty: false, error } on invalid JSON.
   */
  function prettifyJson(rawText, indentOption) {
    if (typeof rawText !== 'string' || rawText.trim().length === 0) {
      return { ok: true, empty: true, formatted: '' };
    }

    try {
      const parsed = JSON.parse(rawText);
      const indent = resolveIndent(indentOption);
      return {
        ok: true,
        empty: false,
        formatted: JSON.stringify(parsed, null, indent),
      };
    } catch (err) {
      return {
        ok: false,
        empty: false,
        error: err && err.message ? err.message : 'Invalid JSON',
      };
    }
  }

  return { prettifyJson, resolveIndent };
});
