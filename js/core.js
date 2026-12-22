function loadPrefs() {
  try {
    const fs = parseFloat(localStorage.getItem('trace_fs_scale'));
    if (!Number.isNaN(fs) && fs >= 0.9 && fs <= 1.45) state.fsScale = fs;
    state.highContrast = localStorage.getItem('trace_high_contrast') === '1';
    const c = JSON.parse(localStorage.getItem('trace_cfg_v4') || '{}');
    if (c.provider) state.cfg.provider = c.provider;
    if (c.baseUrl) state.cfg.baseUrl = c.baseUrl;
    if (c.scanModel) state.cfg.scanModel = c.scanModel;
    if (c.chatModel) state.cfg.chatModel = c.chatModel;
    if (typeof c.memoryOnly === 'boolean') state.cfg.memoryOnly = c.memoryOnly;
    if (!state.cfg.memoryOnly) state.cfg.apiKey = localStorage.getItem('trace_key_v4') || '';
  } catch {}
}

function saveCfg() {
  const { apiKey, ...pub } = state.cfg;
  localStorage.setItem('trace_cfg_v4', JSON.stringify(pub));
  if (state.cfg.memoryOnly) localStorage.removeItem('trace_key_v4');
  else if (apiKey) localStorage.setItem('trace_key_v4', apiKey);
}

function applyDisplayPrefs() {
  document.documentElement.style.setProperty('--fs-scale', state.fsScale.toFixed(2));
  $('fsResetBtn').textContent = `${Math.round(state.fsScale * 100)}%`;
  document.body.setAttribute('data-contrast', state.highContrast ? 'high' : 'standard');
  $('contrastBtn').classList.toggle('active', state.highContrast);
  $('contrastBtn').textContent = state.highContrast ? 'High Contrast' : 'Contrast';
  localStorage.setItem('trace_fs_scale', state.fsScale.toFixed(2));
  localStorage.setItem('trace_high_contrast', state.highContrast ? '1' : '0');
  resizeOsc();
}

function stepFont(delta) {
  state.fsScale = Math.max(0.9, Math.min(1.45, Math.round((state.fsScale + delta) * 20) / 20));
  applyDisplayPrefs();
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}


function logTrace(entry) {
  const r = {
    time: nowTime(),
    type: entry.type || 'SCAN',
    model: entry.model || 'local-heuristic',
    status: entry.status || '200 OK',
    latency: entry.latency != null ? `${entry.latency}ms` : '1ms',
    tokens: entry.tokens || '—',
    payload: entry.payload || null
  };
  state.apiTrace.unshift(r);
  state.apiTrace = state.apiTrace.slice(0, 50);
  $('traceCount').textContent = `${state.apiTrace.length} calls`;
  const rows = $('apiTraceRows');
  rows.innerHTML = state.apiTrace.map((x, i) => {
    const col = String(x.status).startsWith('2') ? 'var(--safe-text)' : (String(x.status).includes('4') || String(x.status).includes('ERR')) ? 'var(--crit-text)' : 'var(--text-secondary)';
    return `<tr data-ti="${i}"><td>${x.time}</td><td>${esc(x.type)}</td><td>${esc(x.model)}</td><td style="color:${col};font-weight:600">${esc(x.status)}</td><td>${esc(x.latency)}</td><td>${esc(x.tokens)}</td></tr>`;
  }).join('');
  rows.querySelectorAll('tr').forEach(tr => tr.onclick = () => {
    const it = state.apiTrace[Number(tr.dataset.ti)];
    $('tdTitle').textContent = `${it.type} · ${it.model} · ${it.status}`;
    $('tdJson').textContent = JSON.stringify(it.payload || {}, null, 2);
    $('traceDetailModal').classList.remove('hidden');
  });
}

function syncBackdrop() {
  const narrowList = window.innerWidth < 1080 && state.listOpen;
  const narrowCp = window.innerWidth < 1400 && state.copilotOpen;
  $('drawerBackdrop').classList.toggle('hidden', !(narrowList || narrowCp));
}

function syncDrawerClasses() {
  $('mainShell').classList.toggle('list-collapsed', !state.listOpen);
  $('mainShell').classList.toggle('copilot-hidden', !state.copilotOpen);
  $('toggleListBtn').classList.toggle('active', state.listOpen);
  $('toggleCopilotBtn').classList.toggle('active', state.copilotOpen);
  syncBackdrop();
  setTimeout(resizeOsc, 60);
}

function updateEngineUI() {
  const live = state.cfg.provider !== 'offline';
  const lbl = live ? `${state.cfg.provider.toUpperCase()} · LIVE` : 'OFFLINE · HEURISTIC';
  $('enginePillText').textContent = lbl;
  $('enginePillBtn').classList.toggle('live', live);
  $('enginePillDot').className = live ? 'dot info' : 'dot muted';
  $('modalEngineBadge').textContent = live ? lbl : 'OFFLINE';
  $('modalEngineBadge').className = live ? 'chip info mono' : 'chip mono';
  $('cpModeBadge').textContent = live ? `${state.cfg.provider.toUpperCase()} · LIVE` : 'OFFLINE';
  $('cpModeBadge').className = live ? 'chip info mono' : 'chip mono';
  $('cpModelEcho').textContent = live ? `Chat Model: ${activeChatModel()}` : 'Grounded Offline Forensic Assistant';
}

function activeChatModel() {
  return state.cfg.provider === 'groq' ? (state.cfg.chatModel || state.cfg.scanModel) : state.cfg.scanModel;
}
