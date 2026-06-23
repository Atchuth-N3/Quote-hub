/* ── Quote Hub · Frontend ── */
const API = '';   // same origin

const btnGenerate = document.getElementById('btnGenerate');
const quoteText   = document.getElementById('quoteText');
const quoteAuthor = document.getElementById('quoteAuthor');
const historyList = document.getElementById('historyList');
const btnClear    = document.getElementById('btnClear');
const toast       = document.getElementById('toast');
const statTotal   = document.getElementById('statTotal');
const statToday   = document.getElementById('statToday');
const statAuthors = document.getElementById('statAuthors');

// ── Toast ──────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg, duration = 2800) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

// ── Fetch new quote ────────────────────────────────────────────────────────
async function generateQuote() {
  btnGenerate.classList.add('loading');
  btnGenerate.textContent = '⏳  Fetching…';
  try {
    const res  = await fetch(`${API}/api/quote`);
    if (!res.ok) throw new Error('API error');
    const data = await res.json();

    quoteText.textContent   = `"${data.quote}"`;
    quoteAuthor.textContent = `— ${data.author}`;

    await loadHistory();
    showToast('✦ New quote generated!');
  } catch (err) {
    showToast('⚠️  Could not fetch quote. Check server.');
    console.error(err);
  } finally {
    btnGenerate.classList.remove('loading');
    btnGenerate.innerHTML = '<span class="btn-icon">✦</span> GENERATE NEW QUOTE';
  }
}

// ── Load history ───────────────────────────────────────────────────────────
async function loadHistory() {
  try {
    const res  = await fetch(`${API}/api/history`);
    const data = await res.json();
    renderHistory(data);
    updateStats(data);
  } catch (err) {
    console.error('History fetch failed:', err);
  }
}

function renderHistory(items) {
  if (!items.length) {
    historyList.innerHTML = '<li class="history-empty">No quotes yet — generate one!</li>';
    return;
  }
  historyList.innerHTML = '';
  items.forEach(item => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.dataset.id = item.id;

    const dateStr = new Date(item.viewed_at + 'Z').toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric'
    });

    // Truncate long quotes for history sidebar
    const preview = item.quote.length > 90 ? item.quote.slice(0, 88) + '…' : item.quote;

    li.innerHTML = `
      <span class="h-quote">"${escapeHtml(preview)}"</span>
      <div class="h-meta">
        <span class="h-author">${escapeHtml(item.author)}</span>
        <span class="h-date">${dateStr}</span>
      </div>
      <button class="h-delete" title="Remove" onclick="deleteQuote(${item.id})">✕</button>
    `;
    historyList.appendChild(li);
  });
}

// ── Stats ──────────────────────────────────────────────────────────────────
function updateStats(items) {
  statTotal.textContent = items.length;

  const todayStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  const todayCount = items.filter(i => {
    const d = new Date(i.viewed_at + 'Z');
    return d.toLocaleDateString('en-CA') === todayStr;
  }).length;
  statToday.textContent = todayCount;

  const uniqueAuthors = new Set(items.map(i => i.author.trim().toLowerCase())).size;
  statAuthors.textContent = uniqueAuthors;
}

// ── Delete one ─────────────────────────────────────────────────────────────
async function deleteQuote(id) {
  try {
    await fetch(`${API}/api/history/${id}`, { method: 'DELETE' });
    await loadHistory();
    showToast('Quote removed from history.');
  } catch (err) {
    showToast('⚠️  Could not remove quote.');
    console.error(err);
  }
}

// ── Clear all ──────────────────────────────────────────────────────────────
async function clearHistory() {
  if (!confirm('Clear all quote history?')) return;
  try {
    await fetch(`${API}/api/history/clear`, { method: 'DELETE' });
    await loadHistory();
    showToast('History cleared.');
  } catch (err) {
    showToast('⚠️  Could not clear history.');
    console.error(err);
  }
}

// ── Escape HTML helper ────────────────────────────────────────────────────
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Event listeners ────────────────────────────────────────────────────────
btnGenerate.addEventListener('click', generateQuote);
btnClear.addEventListener('click', clearHistory);

// ── Boot ───────────────────────────────────────────────────────────────────
(async () => {
  await loadHistory();
})();
