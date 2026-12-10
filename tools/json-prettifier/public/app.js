(function () {
  const textarea = document.getElementById('json-input');
  const statusEl = document.getElementById('status-indicator');
  const indentSelect = document.getElementById('indent-select');
  const formatBtn = document.getElementById('format-btn');
  const copyBtn = document.getElementById('copy-btn');
  const clearBtn = document.getElementById('clear-btn');

  const DEFAULT_STATUS = 'Paste JSON below to auto-format';
  let copyResetTimer = null;

  function setStatus(message, state) {
    statusEl.textContent = message;
    statusEl.classList.remove('is-valid', 'is-error');
    textarea.classList.remove('has-error');

    if (state === 'valid') {
      statusEl.classList.add('is-valid');
    } else if (state === 'error') {
      statusEl.classList.add('is-error');
      textarea.classList.add('has-error');
    }
  }

  function formatCurrentValue() {
    const raw = textarea.value;
    const result = window.JsonPrettifier.prettifyJson(raw, indentSelect.value);

    if (result.empty) {
      setStatus(DEFAULT_STATUS, 'idle');
      return;
    }

    if (result.ok) {
      textarea.value = result.formatted;
      setStatus('Valid JSON \u2022 Formatted', 'valid');
    } else {
      // Keep pasted/edited content as-is and highlight the error
      setStatus(`Invalid JSON: ${result.error}`, 'error');
    }
  }

  async function copyToClipboard() {
    const text = textarea.value;
    if (!text) {
      setStatus('Nothing to copy', 'idle');
      return;
    }

    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (_) {
        copied = false;
      }
    }

    if (!copied) {
      const prevStart = textarea.selectionStart;
      const prevEnd = textarea.selectionEnd;
      textarea.select();
      try {
        copied = document.execCommand('copy');
      } catch (_) {
        copied = false;
      }
      textarea.setSelectionRange(prevStart, prevEnd);
    }

    if (copied) {
      copyBtn.textContent = 'Copied!';
      copyBtn.classList.add('btn-success');
      clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(() => {
        copyBtn.textContent = 'Copy';
        copyBtn.classList.remove('btn-success');
      }, 1500);
    } else {
      setStatus('Unable to access clipboard', 'error');
    }
  }

  function clearEditor() {
    textarea.value = '';
    setStatus(DEFAULT_STATUS, 'idle');
    textarea.focus();
  }

  textarea.addEventListener('paste', () => {
    // Wait one tick so textarea.value includes the pasted text
    setTimeout(formatCurrentValue, 0);
  });

  textarea.addEventListener('input', () => {
    if (textarea.value.trim().length === 0) {
      setStatus(DEFAULT_STATUS, 'idle');
    }
  });

  textarea.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      formatCurrentValue();
    }
  });

  indentSelect.addEventListener('change', () => {
    textarea.style.tabSize = indentSelect.value === 'tab' ? '2' : indentSelect.value;
    if (textarea.value.trim().length > 0) {
      const check = window.JsonPrettifier.prettifyJson(textarea.value, indentSelect.value);
      if (check.ok && !check.empty) {
        textarea.value = check.formatted;
        setStatus('Valid JSON \u2022 Formatted', 'valid');
      }
    }
  });

  formatBtn.addEventListener('click', formatCurrentValue);
  copyBtn.addEventListener('click', copyToClipboard);
  clearBtn.addEventListener('click', clearEditor);
})();
