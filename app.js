(function () {
  const uploadZone  = document.getElementById('upload-zone');
  const uploadBtn   = document.getElementById('upload-btn');
  const fileInput   = document.getElementById('file-input');
  const pdfViewer   = document.getElementById('pdf-viewer');
  const pdfFrame    = document.getElementById('pdf-frame');
  const docPill     = document.getElementById('doc-pill');
  const docPillName = document.getElementById('doc-pill-name');
  const clearBtn    = document.getElementById('clear-btn');
  const messagesEl  = document.getElementById('messages');
  const emptyState  = document.getElementById('empty-state');
  const chatInput   = document.getElementById('chat-input');
  const sendBtn     = document.getElementById('send-btn');
  const chips       = document.querySelectorAll('.chip');

  const WEBHOOK_URL = 'https://gskd511.app.n8n.cloud/webhook/19f85d79-2d0e-4784-b6fb-252a380b0962';

  let blobUrl  = null;
  let pdfFile  = null;  // holds the actual File object for sending

  /* ── PDF loading ───────────────────────────────────────── */

  function loadPDF(file) {
    if (!file || file.type !== 'application/pdf') {
      alert('Please upload a valid PDF file.');
      return;
    }
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = URL.createObjectURL(file);

    pdfFile = file;
    pdfFrame.src = blobUrl;
    docPillName.textContent = file.name;
    docPill.classList.add('visible');

    uploadZone.style.display = 'none';
    pdfViewer.classList.add('visible');
  }

  function clearPDF() {
    if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
    pdfFile = null;
    pdfFrame.src = '';
    docPill.classList.remove('visible');
    docPillName.textContent = '';
    pdfViewer.classList.remove('visible');
    uploadZone.style.display = 'flex';
    fileInput.value = '';
  }

  uploadBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
  uploadZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => { if (fileInput.files[0]) loadPDF(fileInput.files[0]); });
  clearBtn.addEventListener('click', clearPDF);

  uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
  ['dragleave', 'dragend'].forEach(ev => uploadZone.addEventListener(ev, () => uploadZone.classList.remove('drag-over')));
  uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('drag-over');
    if (e.dataTransfer.files[0]) loadPDF(e.dataTransfer.files[0]);
  });

  /* ── Chat ──────────────────────────────────────────────── */

  function addMessage(role, text) {
    emptyState.style.display = 'none';

    const wrap   = document.createElement('div');
    wrap.className = `message ${role}`;

    const label  = document.createElement('div');
    label.className = 'msg-label';
    label.textContent = role === 'user' ? 'You' : 'Assistant';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.textContent = text;

    wrap.appendChild(label);
    wrap.appendChild(bubble);
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return wrap;
  }

  function addTyping() {
    emptyState.style.display = 'none';

    const wrap   = document.createElement('div');
    wrap.className = 'message assistant typing';

    const label  = document.createElement('div');
    label.className = 'msg-label';
    label.textContent = 'Assistant';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';

    wrap.appendChild(label);
    wrap.appendChild(bubble);
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return wrap;
  }

  async function send() {
    const text = chatInput.value.trim();
    if (!text) return;

    addMessage('user', text);
    chatInput.value = '';
    resize();
    sendBtn.disabled = true;

    const indicator = addTyping();

    try {
      const body = new FormData();
      body.append('message', text);
      if (pdfFile) body.append('file', pdfFile, pdfFile.name);

      const res = await fetch(WEBHOOK_URL, { method: 'POST', body });

      if (!res.ok) throw new Error(`Webhook returned ${res.status}`);

      // Read as text first — avoids crash on empty or non-JSON bodies
      const raw = (await res.text()).trim();
      let reply;
      if (!raw) {
        reply = '(Webhook returned an empty response)';
      } else {
        try {
          const json = JSON.parse(raw);
          reply = json.output ?? json.message ?? json.reply ?? json.text ?? JSON.stringify(json);
        } catch {
          reply = raw;
        }
      }

      indicator.remove();
      addMessage('assistant', reply || '(No response from webhook)');
    } catch (err) {
      indicator.remove();
      addMessage('assistant', `Something went wrong: ${err.message}. Please try again.`);
    } finally {
      sendBtn.disabled = false;
      chatInput.focus();
    }
  }

  sendBtn.addEventListener('click', send);

  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  });

  function resize() {
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(chatInput.scrollHeight, 110) + 'px';
  }
  chatInput.addEventListener('input', resize);

  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      chatInput.value = chip.textContent.trim();
      resize();
      chatInput.focus();
    });
  });
})();
