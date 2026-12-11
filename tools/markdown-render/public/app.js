(function () {
  const textarea = document.getElementById('markdown-input');
  const previewEl = document.getElementById('markdown-preview');
  const statusEl = document.getElementById('status-indicator');
  const copyRichBtn = document.getElementById('copy-rich-btn');
  const copyTextBtn = document.getElementById('copy-text-btn');
  const copyHtmlBtn = document.getElementById('copy-html-btn');
  const clearBtn = document.getElementById('clear-btn');

  const DEFAULT_STATUS = 'Paste or type Markdown on the left to live-render';
  const copyResetTimers = new WeakMap();
  let lastRenderedHtml = '';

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

  function countWords(text) {
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }

  function renderCurrentValue() {
    const raw = textarea.value;
    const result = window.MarkdownRenderer.renderMarkdown(raw);

    if (result.empty) {
      lastRenderedHtml = '';
      previewEl.innerHTML = '';
      setStatus(DEFAULT_STATUS, 'idle');
      return;
    }

    if (result.ok) {
      lastRenderedHtml = result.html;
      previewEl.innerHTML = result.html;
      const words = countWords(raw);
      const wordLabel = words === 1 ? 'word' : 'words';
      const charLabel = raw.length === 1 ? 'char' : 'chars';
      setStatus(`Live preview \u2022 ${words} ${wordLabel} \u2022 ${raw.length} ${charLabel}`, 'valid');
    } else {
      setStatus(`Render error: ${result.error}`, 'error');
    }
  }

  function getPlainText() {
    return (previewEl.innerText || previewEl.textContent || '').trim();
  }

  function flashButtonCopied(button, defaultLabel) {
    button.textContent = 'Copied!';
    button.classList.add('btn-success');
    const prevTimer = copyResetTimers.get(button);
    if (prevTimer) clearTimeout(prevTimer);
    const nextTimer = setTimeout(() => {
      button.textContent = defaultLabel;
      button.classList.remove('btn-success');
    }, 1500);
    copyResetTimers.set(button, nextTimer);
  }

  async function copyPlainString(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Fall through to execCommand fallback
      }
    }

    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.left = '-9999px';
    document.body.appendChild(helper);
    helper.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (_) {
      copied = false;
    }
    document.body.removeChild(helper);
    return copied;
  }

  async function copyRichHtml(html, plainText) {
    if (
      navigator.clipboard &&
      typeof navigator.clipboard.write === 'function' &&
      typeof ClipboardItem === 'function'
    ) {
      try {
        const item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' }),
        });
        await navigator.clipboard.write([item]);
        return true;
      } catch (_) {
        // Fall through to DOM selection fallback
      }
    }

    const container = document.createElement('div');
    container.innerHTML = html;
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.background = '#ffffff';
    container.style.color = '#000000';
    document.body.appendChild(container);

    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(container);
    selection.removeAllRanges();
    selection.addRange(range);

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (_) {
      copied = false;
    }

    selection.removeAllRanges();
    document.body.removeChild(container);
    return copied;
  }

  async function handleCopyRich() {
    if (!lastRenderedHtml) {
      setStatus('Nothing to copy', 'idle');
      return;
    }
    const copied = await copyRichHtml(lastRenderedHtml, getPlainText());
    if (copied) {
      flashButtonCopied(copyRichBtn, 'Copy');
    } else {
      setStatus('Unable to access clipboard', 'error');
    }
  }

  async function handleCopyText() {
    const plain = getPlainText();
    if (!plain) {
      setStatus('Nothing to copy', 'idle');
      return;
    }
    const copied = await copyPlainString(plain);
    if (copied) {
      flashButtonCopied(copyTextBtn, 'Copy Text');
    } else {
      setStatus('Unable to access clipboard', 'error');
    }
  }

  async function handleCopyHtml() {
    if (!lastRenderedHtml) {
      setStatus('Nothing to copy', 'idle');
      return;
    }
    const copied = await copyPlainString(lastRenderedHtml);
    if (copied) {
      flashButtonCopied(copyHtmlBtn, 'Copy HTML');
    } else {
      setStatus('Unable to access clipboard', 'error');
    }
  }

  function clearEditor() {
    textarea.value = '';
    lastRenderedHtml = '';
    previewEl.innerHTML = '';
    setStatus(DEFAULT_STATUS, 'idle');
    textarea.focus();
  }

  textarea.addEventListener('input', renderCurrentValue);
  textarea.addEventListener('paste', () => {
    setTimeout(renderCurrentValue, 0);
  });

  copyRichBtn.addEventListener('click', handleCopyRich);
  copyTextBtn.addEventListener('click', handleCopyText);
  copyHtmlBtn.addEventListener('click', handleCopyHtml);
  clearBtn.addEventListener('click', clearEditor);

  if (textarea.value.trim().length > 0) {
    renderCurrentValue();
  }
})();
