const $ = (id) => document.getElementById(id);
const storageKey = 'hermes-studio-history-v1';
let chats = [];
try { chats = JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch {}
let current = null;
let busy = false;
let ready = false;
let serverBusy = false;
let optionsChat = null;
const historyRows = new Map();
const shortcut = 'Enter untuk kirim · Shift+Enter untuk baris baru';
let models = { fast: '', work: '' };
let fastModelList = [];
let fastDraftModel = '';
let cloudConfigured = false;
let hybridDraft = false;

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(chats)); } catch {
    $('activity').textContent = 'Riwayat belum bisa disimpan di browser ini.';
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function appendInline(node, text) {
  for (const part of text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*|__[^_\n]+__)/g)) {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      node.append(element('code', '', part.slice(1, -1)));
    } else if (part.length > 4 && (part.startsWith('**') && part.endsWith('**') || part.startsWith('__') && part.endsWith('__'))) {
      const strong = element('strong');
      appendInline(strong, part.slice(2, -2));
      node.append(strong);
    } else {
      node.append(document.createTextNode(part));
    }
  }
}

function displayText(node, text) {
  node.replaceChildren();
  const lines = text.split(/\r?\n/);
  const lists = [];
  let paragraph;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const fence = line.match(/^\s*(`{3,}|~{3,})/);
    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+)$/);
    const item = line.match(/^(\s*)([-+*]|\d+[.)])\s+(.+)$/);
    if (fence) {
      const code = [];
      while (++index < lines.length && !lines[index].trim().startsWith(fence[1])) code.push(lines[index]);
      const pre = element('pre');
      pre.append(element('code', '', code.join('\n')));
      node.append(pre);
    } else if (heading) {
      const headingNode = element('h' + heading[1].length);
      appendInline(headingNode, heading[2]);
      node.append(headingNode);
    } else if (item) {
      paragraph = null;
      const indent = item[1].replace(/\t/g, '    ').length;
      const ordered = /^\d/.test(item[2]);
      while (lists.length && (lists.at(-1).indent > indent ||
        (lists.at(-1).indent === indent && lists.at(-1).ordered !== ordered))) lists.pop();
      if (!lists.length || lists.at(-1).indent < indent) {
        const list = element(ordered ? 'ol' : 'ul');
        if (ordered) list.start = parseInt(item[2], 10);
        (lists.at(-1)?.list.lastElementChild || node).append(list);
        lists.push({ indent, ordered, list });
      }
      const listItem = element('li');
      appendInline(listItem, item[3]);
      lists.at(-1).list.append(listItem);
      continue;
    } else if (line.trim()) {
      if (!paragraph) {
        paragraph = element('p');
        node.append(paragraph);
      } else paragraph.append(element('br'));
      appendInline(paragraph, line);
      lists.length = 0;
      continue;
    }
    paragraph = null;
    if (line.trim() || !lines[index + 1]?.trim()) lists.length = 0;
  }
}

function addMessage(message) {
  const card = element('article', 'message ' + message.role + (message.error ? ' error' : ''));
  const label = message.role === 'user' ? 'Kamu' : 'Central';
  const body = element('div', 'message-body');
  if (message.role === 'user' || message.error) body.textContent = message.text;
  else displayText(body, message.text);
  card.append(element('div', 'message-title', label), body);
  $('messages').append(card);
  return { card, body };
}

function scrollToLatest() {
  const viewport = $('viewport');
  viewport.scrollTop = viewport.scrollHeight;
}

function exportChat(chat) {
  const title = chat.title.replace(/[\r\n]/g, ' ');
  const turns = chat.messages.map(({ role, text }) => '## ' + (role === 'user' ? 'Kamu' : 'Central') + '\n\n' + text);
  const file = new Blob(['# ' + title + '\n\n' + turns.join('\n\n') + '\n'], { type: 'text/markdown;charset=utf-8' });
  const anchor = document.createElement('a');
  const url = URL.createObjectURL(file);
  const basename = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').replace(/[. ]+$/, '') || 'percakapan';
  anchor.href = url;
  anchor.download = 'Central - ' + basename + '.md';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderHistory() {
  const active = $('history');
  const archived = $('archived-chats');
  active.replaceChildren();
  archived.replaceChildren();
  historyRows.clear();
  let archivedCount = 0;
  const terms = $('history-search').value.trim().toLocaleLowerCase('id').split(/\s+/).filter(Boolean);
  for (const chat of chats) {
    if (terms.length) {
      const searchable = [chat.title, ...chat.messages.map(({text}) => text)].join('\n').toLocaleLowerCase('id');
      if (!terms.every((term) => searchable.includes(term))) continue;
    }
    const row = element('div', 'history-row');
    historyRows.set(chat, row);
    const button = element('button', '', chat.title);
    button.type = 'button';
    button.title = chat.title;
    button.disabled = busy;
    if (chat === current) button.setAttribute('aria-current', 'page');
    button.addEventListener('click', () => { current = chat; setMenu(false); render(); });

    const more = element('button', 'session-options', '⋯');
    more.type = 'button';
    more.disabled = busy;
    more.setAttribute('aria-label', 'Opsi sesi ' + chat.title);
    more.setAttribute('aria-expanded', String(optionsChat === chat));
    more.addEventListener('click', () => {
      optionsChat = optionsChat === chat ? null : chat;
      renderHistory();
      historyRows.get(chat)?.querySelector(optionsChat ? '.session-actions button' : '.session-options')?.focus();
    });
    row.append(button, more);

    if (optionsChat === chat) {
      const actions = element('div', 'session-actions');
      function action(label, fn, className = '') {
        const control = element('button', className, label);
        control.type = 'button';
        control.addEventListener('click', fn);
        actions.append(control);
      }
      action(chat.archived ? 'Kembalikan dari arsip' : 'Arsipkan sesi', () => {
        chat.archived = !chat.archived;
        if (chat.archived && current === chat) current = null;
        optionsChat = null;
        save();
        render();
      });
      action('Ekspor Markdown', () => {
        exportChat(chat);
        closeOptions();
      });
      action('Hapus dari Studio', () => {
        if (!window.confirm('Hapus sesi “' + chat.title + '” dari riwayat Central Studio?')) return;
        chats = chats.filter((entry) => entry !== chat);
        if (current === chat) current = null;
        optionsChat = null;
        save();
        render();
      }, 'danger');
      row.append(actions);
    }
    if (chat.archived) archivedCount++;
    (chat.archived ? archived : active).append(row);
  }
  if (!active.childElementCount) active.append(element('p', '', terms.length ? 'Tidak ada kecocokan di riwayat aktif.' : 'Belum ada percakapan'));
  if (terms.length && archivedCount) $('archive').open = true;
  $('archive').hidden = archivedCount === 0;
  $('archive-count').textContent = '(' + archivedCount + ')';
}

function closeOptions() {
  if (!optionsChat) return;
  const chat = optionsChat;
  optionsChat = null;
  renderHistory();
  historyRows.get(chat)?.querySelector('.session-options')?.focus();
}

function render() {
  $('chat-title').textContent = current?.title || 'Percakapan baru';
  $('welcome').hidden = Boolean(current?.messages.length);
  $('messages').hidden = !$('welcome').hidden;
  $('messages').replaceChildren();
  current?.messages.forEach(addMessage);
  renderHistory();
  if (current) $('mode').value = current.mode || 'work';
  updateMode();
  $('new-chat').disabled = busy;
  $('export-current').hidden = !current?.messages.length;
  $('export-current').disabled = busy;
  $('send').disabled = busy || serverBusy || !ready;
  scrollToLatest();
}

function updateMode() {
  const fast = $('mode').value === 'fast';
  const picker = $('fast-model');
  const selected = current ? (current.fastModel || '') : fastDraftModel;
  picker.hidden = $('fast-model-label').hidden = !fast;
  picker.disabled = busy || fastModelList.length === 0;
  $('hybrid-label').hidden = !fast || !cloudConfigured;
  $('hybrid').disabled = busy || !cloudConfigured;
  $('hybrid').checked = cloudConfigured && Boolean(current ? current.hybrid : hybridDraft);
  $('hybrid-note').hidden = !fast || !$('hybrid').checked;
  const availableSelection = fastModelList.includes(selected) ? selected : '';
  if (fast) picker.value = availableSelection;
  const model = fast ? (availableSelection || models.fast) : models.work;
  if (model) $('model-name').textContent = model.replace(/^qwen3\.5(?:-hermes|-central)?:(\d+)b$/, 'Qwen3.5 $1B');
  $('mode').disabled = busy || Boolean(current?.messages.length);
  $('deep-label').hidden = fast;
  $('deep').disabled = busy;
  $('mode-detail').textContent = fast ? 'Tanya jawab lokal tanpa alat.' : 'File, terminal, dan memori Hermes.';
}

function setMenu(open) {
  if (!open && optionsChat) {
    optionsChat = null;
    renderHistory();
  }
  $('sidebar').classList.toggle('open', open);
  $('menu').setAttribute('aria-expanded', String(open));
}

async function updateStatus() {
  try {
    const response = await fetch('/api/status', { signal: AbortSignal.timeout(5000) });
    const health = await response.json();
    if (health.version) {
      $('app-version').textContent = 'CS v' + health.version;
      $('app-version').hidden = false;
    }
    cloudConfigured = health.cloudConfigured === true;
    const downloading = $('model-download');
    const d = health.modelDownload;
    downloading.hidden = !d;
    if (d) {
      const label = d.phase === 'downloading' ? 'Unduh model' + (Number.isInteger(d.percent) ? ' · ' + d.percent + '% bagian ini' : '…')
        : d.phase === 'waiting' ? 'Unduhan menunggu · coba lagi otomatis'
        : d.phase === 'complete' ? 'Model baru siap'
        : 'Menyiapkan model…';
      downloading.textContent = label;
      downloading.title = d.model + ' · ' + label;
    }
    if (health.model) {
      models = { fast: health.fastModel || health.model, work: health.model };
      const names = Array.isArray(health.fastModels) ? health.fastModels : [];
      if (JSON.stringify(names) !== JSON.stringify(fastModelList)) {
        fastModelList = names;
        const auto = element('option', '', 'Otomatis');
        auto.value = '';
        $('fast-model').replaceChildren(auto, ...names.map((name) => {
          const option = element('option', '', name);
          option.value = name;
          return option;
        }));
      }
      updateMode();
    }
    ready = health.ready && health.ollama;
    serverBusy = Boolean(health.busy);
  } catch { ready = false; }
  const working = busy || serverBusy;
  $('status').className = 'status ' + (ready ? (working ? 'working' : 'online') : 'offline');
  $('status').replaceChildren(element('span'), ready ? (working ? 'Sedang bekerja' : 'Central siap') : 'Central belum terhubung');
  $('send').disabled = working || !ready;
  if (!busy) $('activity').textContent = serverBusy ? 'Central sedang menangani pesan lain.' : shortcut;
}

const headers = { 'Content-Type': 'application/json', 'X-Hermes-Studio': '1' };
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const phases = {
  starting: 'Menyiapkan sesi…',
  processing: 'Memproses konteks dan menunggu model…',
  cloud: 'Mencoba Cloud Central…',
  writingCloud: 'Cloud Central sedang menjawab…',
  fallback: 'Cloud tidak terjangkau. Beralih ke model lokal…',
  reviewing: 'Meninjau hasil alat…',
  writing: 'Menyusun jawaban…',
};

async function stopCurrentJob() {
  const id = current?.pending?.id;
  const button = $('stop');
  if (!id || button.disabled) return;
  button.disabled = true;
  $('activity').textContent = 'Menghentikan tugas…';
  try {
    const response = await fetch('/api/chat/' + id + '/stop', { method: 'POST', headers, signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw Error((await response.json()).error);
  } catch (error) {
    if (current?.pending?.id !== id) return;
    $('activity').textContent = error.message || 'Tugas belum bisa dihentikan. Coba lagi.';
    button.disabled = false;
  }
}

async function track(chat, request) {
  busy = true;
  current = chat;
  optionsChat = null;
  $('activity').textContent = 'Central sedang mengerjakan pesan ini.';
  render();
  const { body } = addMessage({ role: 'assistant', text: '' });
  const progress = element('div', 'progress');
  const phase = element('span', 'progress-phase', phases.starting);
  phase.setAttribute('role', 'status');
  const elapsed = element('span', 'elapsed');
  elapsed.setAttribute('aria-hidden', 'true');
  progress.append(element('span', 'progress-spinner'), phase, elapsed);
  const fast = chat.mode === 'fast';
  const hint = element('div', 'progress-hint', fast
    ? 'Model lokal perlu dimuat jika belum aktif. Pesan berikutnya biasanya lebih cepat.'
    : 'Jawaban pertama di model lokal bisa memerlukan beberapa menit.');
  const preview = element('div', 'response-preview');
  body.append(progress, hint, preview);
  let startedAt = chat.pending.startedAt;
  let lastText = '';
  const tick = () => {
    const seconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
    elapsed.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  };
  tick();
  const clock = setInterval(tick, 1000);
  updateStatus();
  scrollToLatest();
  try {
    if (request) {
      const response = await request().catch(() => null);
      if (response && !response.ok) {
        if (response.status === 409) {
          $('prompt').value = chat.messages.pop().text;
          if (!chat.messages.length) {
            chats = chats.filter((entry) => entry !== chat);
            current = null;
          }
          serverBusy = true;
          return;
        }
        throw new Error((await response.json()).error);
      }
    }
    let unavailable = 0;
    while (true) {
      const response = await fetch('/api/chat/' + chat.pending.id, { headers, signal: AbortSignal.timeout(5000) }).catch(() => null);
      if (!response || response.status >= 500) {
        phase.textContent = 'Menyambungkan kembali…';
        await delay(2000);
        continue;
      }
      const job = await response.json();
      if (!response.ok) {
        if (response.status === 404 && unavailable++ < 2) {
          await delay(1000);
          continue;
        }
        throw new Error(job.error);
      }
      startedAt = job.startedAt;
      $('stop').hidden = !job.cancellable;
      $('stop').disabled = Boolean(job.stopping);
      $('send').hidden = Boolean(job.cancellable);
      if (job.stopError) $('activity').textContent = job.stopError;
      if (job.phase === 'done') {
        const result = job.result;
        if (result.sessionId) chat.sessionId = result.sessionId;
        const answer = result.cancelled
          ? [result.text, 'Tugas dihentikan.'].filter(Boolean).join('\n\n')
          : result.error || result.text || job.text || 'Central selesai tanpa jawaban teks.';
        const route = result.partial ? '\n\n_Koneksi cloud terputus; jawaban ini belum lengkap._'
          : result.fallback ? '\n\n_Dijawab oleh model lokal karena cloud tidak terjangkau._' : '';
        chat.messages.push({ role: 'assistant', text: answer + route, error: Boolean(result.error || result.cancelled || result.partial) });
        break;
      }
      const nextPhase = job.stopping ? 'Menghentikan tugas…'
        : job.phase === 'tool' ? 'Menjalankan alat: ' + job.tool : (phases[job.phase] || phases.processing);
      if (phase.textContent !== nextPhase) phase.textContent = nextPhase;
      hint.hidden = Boolean(job.text) || job.phase === 'tool';
      if (job.text !== lastText) {
        lastText = job.text;
        displayText(preview, lastText);
        scrollToLatest();
      }
      await delay(fast ? (job.phase.startsWith('writing') ? 350 : 500) : 1300);
    }
  } catch (error) {
    chat.messages.push({ role: 'assistant', text: error.message || 'Status pesan tidak bisa diperiksa.', error: true });
  } finally {
    clearInterval(clock);
    delete chat.pending;
    busy = false;
    $('stop').hidden = true;
    $('send').hidden = false;
    $('activity').textContent = shortcut;
    save();
    render();
    updateStatus();
    $('prompt').focus();
  }
}

function submit(event) {
  event.preventDefault();
  const prompt = $('prompt').value.trim();
  if (!prompt || busy || serverBusy || !ready) return;
  if (!current) {
    current = { title: prompt.replace(/\s+/g, ' ').slice(0, 52), mode: $('mode').value, sessionId: '', messages: [] };
    chats.unshift(current);
  }
  const chat = current;
  const mode = chat.mode || 'work';
  const fastModel = mode === 'fast' ? $('fast-model').value : '';
  const hybrid = mode === 'fast' && cloudConfigured && $('hybrid').checked;
  if (mode === 'fast') Object.assign(chat, { fastModel, hybrid });
  const history = chat.messages.filter((turn) => !turn.error).slice(-10)
    .map(({ role, text }) => ({ role, content: text.slice(-1000) }));
  const deep = mode === 'work' && $('deep').checked;
  const jobId = crypto.randomUUID();
  chat.messages.push({ role: 'user', text: prompt });
  chat.pending = { id: jobId, startedAt: Date.now() };
  save();
  $('prompt').value = '';
  track(chat, () => fetch('/api/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({ prompt, sessionId: chat.sessionId, jobId, mode, history, deep, fastModel, hybrid }),
  }));
}

$('composer').addEventListener('submit', submit);
$('stop').addEventListener('click', stopCurrentJob);
$('mode').addEventListener('change', updateMode);
$('fast-model').addEventListener('change', () => {
  if (current) {
    current.fastModel = $('fast-model').value;
    save();
  } else fastDraftModel = $('fast-model').value;
  updateMode();
});
$('hybrid').addEventListener('change', () => {
  if (current) {
    current.hybrid = $('hybrid').checked;
    save();
  } else hybridDraft = $('hybrid').checked;
  updateMode();
});
$('history-search').addEventListener('input', () => {
  optionsChat = null;
  renderHistory();
});
$('export-current').addEventListener('click', () => {
  if (current?.messages.length && !busy) exportChat(current);
});
$('prompt').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    if (!busy && !serverBusy && ready) $('composer').requestSubmit();
  }
});
$('new-chat').addEventListener('click', () => {
  current = null;
  $('mode').value = 'fast';
  setMenu(false);
  render();
  $('prompt').focus();
});
$('menu').addEventListener('click', () => setMenu(!$('sidebar').classList.contains('open')));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeOptions();
});
document.addEventListener('click', (event) => {
  if (optionsChat && !event.target.closest('.history-row')) {
    optionsChat = null;
    renderHistory();
  }
});
document.querySelectorAll('[data-prompt]').forEach((button) => {
  button.addEventListener('click', () => {
    if (button.dataset.mode) {
      $('mode').value = button.dataset.mode;
      updateMode();
    }
    $('prompt').value = button.dataset.prompt;
    $('prompt').focus();
  });
});
render();
updateStatus();
setInterval(updateStatus, 5000);
const pendingChat = chats.find((chat) => chat.pending);
if (pendingChat) track(pendingChat);
let updateStarting = false;
let updateReady = false;

async function waitForNewVersion(version) {
  for (let attempt = 0; attempt < 40; attempt++) {
    await delay(500);
    try {
      const response = await fetch('/api/runtime', { signal: AbortSignal.timeout(600) });
      const runtime = await response.json();
      if (response.ok && runtime.active && runtime.version === version) {
        window.location.reload();
        return;
      }
    } catch {
      // The local server may be temporarily unavailable during restart.
    }
  }
  throw Error('CS belum dapat membuka versi baru. Muat ulang untuk memeriksa versi yang berjalan.');
}

async function startUpdate() {
  if (updateStarting) return;
  const button = $('update-link');
  const state = $('update-state');
  updateStarting = true;
  button.disabled = true;
  state.classList.remove('sr-only');
  state.textContent = updateReady ? 'Memulai ulang Central Studio...' : 'Mengunduh file pembaruan...';
  try {
    const endpoint = updateReady ? '/api/update/restart' : '/api/update';
    const response = await fetch(endpoint, { method: 'POST', headers, signal: AbortSignal.timeout(180000) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Pembaruan gagal disiapkan.');
    if (updateReady) await waitForNewVersion(result.version);
    else if (result.location === 'restart') {
      updateReady = true;
      button.textContent = 'Restart CS';
      state.textContent = 'Versi ' + result.version + ' siap dipakai setelah restart. File yang diunduh: ' + (result.changed ?? 0) + '.';
    } else {
      state.textContent = result.location === 'folder'
        ? 'Installer ' + result.version + ' siap. Jika jendela pemasang belum muncul, buka file yang dipilih di File Explorer.'
        : 'Lanjutkan pemasangan versi ' + result.version + ' di jendela installer.';
    }
  } catch (error) {
    state.textContent = error.name === 'TimeoutError' ? 'Unduhan terlalu lama. Coba klik tombol lagi.' : error.message;
  } finally {
    updateStarting = false;
    button.disabled = false;
  }
}

async function checkForUpdate() {
  if (updateStarting) return;
  const link = $('update-link');
  const state = $('update-state');
  let version = null;
  let checked = false;
  let staged = false;
  try {
    const response = await fetch('/api/update', { signal: AbortSignal.timeout(7000) });
    if (response.ok) ({ checked, version, ready: staged } = await response.json());
  } catch {
    // A failed check must not look like a confirmed up-to-date installation.
  }

  if (updateStarting) return;
  const updateAvailable = checked && Boolean(version);
  updateReady = updateAvailable && Boolean(staged);
  link.hidden = !updateAvailable;
  if (updateAvailable) link.textContent = updateReady ? 'Restart CS' : 'Ada update terbaru (' + version + ')';
  state.textContent = updateReady ? 'Versi ' + version + ' siap dipakai setelah restart.'
    : checked ? (updateAvailable ? 'Ada update terbaru (' + version + ')' : 'Sudah versi terbaru') : 'Pembaruan belum bisa diperiksa';
  state.classList.toggle('sr-only', updateAvailable && !updateReady);
}

$('update-link').addEventListener('click', startUpdate);
checkForUpdate();
setInterval(checkForUpdate, 60 * 60 * 1000);
