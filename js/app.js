function renderList() {
  const b = $('listBody');
  if (state.mode === 'mail') {
    $('listTitle').textContent = 'Inbox Queue';
    $('listCount').textContent = EMAILS.length;
    b.innerHTML = EMAILS.map(m => {
      const h = analyzeMail(m);
      const ai = state.aiMailCache[m.id];
      const sc = ai?.score ?? h.score;
      const v = m.quarantined ? 'SAFE' : (ai?.verdict ?? h.verdict);
      const cls = v === 'CRITICAL' ? 'crit' : v === 'SUSPICIOUS' ? 'warn' : 'safe';
      return `<button class="list-item ${m.id === state.mailId ? 'active' : ''}" data-mid="${m.id}">
        <div class="list-row">
          <div class="list-sender"><span class="dot ${cls}"></span>${esc(m.sender)}</div>
          <span class="chip ${cls} mono">${m.quarantined ? 'QUAR' : sc}</span>
        </div>
        <div class="list-sub">${esc(m.subject)}</div>
        <div class="list-snip">${esc(m.body.replace(/\n+/g,' '))}</div>
      </button>`;
    }).join('');
    b.querySelectorAll('[data-mid]').forEach(el => el.onclick = () => {
      state.mailId = el.dataset.mid;
      if (window.innerWidth < 1080) { state.listOpen = false; syncDrawerClasses(); }
      renderList(); renderMail(); renderCopilot();
    });
  } else if (state.mode === 'messages') {
    $('listTitle').textContent = 'SMS & DM Threads';
    $('listCount').textContent = THREADS.length;
    b.innerHTML = THREADS.map(t => {
      const last = t.msgs[t.msgs.length - 1];
      return `<button class="list-item ${t.id === state.threadId ? 'active' : ''}" data-tid="${t.id}">
        <div class="list-row">
          <div class="list-sender"><span class="dot ${t.blocked ? 'safe' : t.risk}"></span>${esc(t.name)}</div>
          <span class="list-time mono">${esc(last?.time || '')}</span>
        </div>
        <div class="list-snip">${esc(last?.text || '')}</div>
      </button>`;
    }).join('');
    b.querySelectorAll('[data-tid]').forEach(el => el.onclick = () => {
      state.threadId = el.dataset.tid;
      if (window.innerWidth < 1080) { state.listOpen = false; syncDrawerClasses(); }
      renderList(); renderMessages(); renderCopilot();
    });
  } else {
    $('listTitle').textContent = 'Sandbox Targets';
    $('listCount').textContent = EMAILS.length;
    b.innerHTML = EMAILS.map(m => `
      <button class="list-item ${state.sbUrl === m.linkHref ? 'active' : ''}" data-surl="${esc(m.linkHref)}" data-skind="${esc(m.sbKind)}">
        <div class="list-row"><div class="list-sender"><span class="dot ${m.sbKind === 'safe' ? 'safe' : 'crit'}"></span>${esc(m.sender)}</div></div>
        <div class="list-snip mono">${esc(defang(m.linkHref))}</div>
      </button>`).join('');
    b.querySelectorAll('[data-surl]').forEach(el => el.onclick = () => {
      loadSandbox(el.dataset.surl, el.dataset.skind);
      if (window.innerWidth < 1080) { state.listOpen = false; syncDrawerClasses(); }
      renderList(); renderCopilot();
    });
  }
}


function setMode(m) {
  state.mode = m;
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
  $('mailView').classList.toggle('hidden', m !== 'mail');
  $('messagesView').classList.toggle('hidden', m !== 'messages');
  $('sandboxView').classList.toggle('hidden', m !== 'sandbox');
  renderList();
  if (m === 'mail') renderMail();
  if (m === 'messages') { renderMessages(); setTimeout(resizeOsc, 30); }
  if (m === 'sandbox') { populateSbSelect(); loadSandbox(state.sbUrl, state.sbKind); }
  renderCopilot();
}

function syncEngineModal() {
  document.querySelectorAll('#providerChips .preset-chip').forEach(c => c.classList.toggle('active', c.dataset.prov === state.cfg.provider));
  const off = state.cfg.provider === 'offline';
  $('cfgRemoteFields').classList.toggle('hidden', off);
  if (!off) {
    $('cfgBaseUrl').value = state.cfg.baseUrl;
    $('cfgApiKey').value = state.cfg.apiKey;
    $('cfgMemoryOnly').checked = state.cfg.memoryOnly;
    $('cfgScanModel').value = state.cfg.scanModel;
    $('cfgChatModel').value = state.cfg.chatModel;
    $('cfgChatModelWrap').classList.toggle('hidden', state.cfg.provider !== 'groq');
    const scanList = state.cfg.provider === 'groq' ? ['openai/gpt-oss-safeguard-20b', ...GROQ_CHAT_PRESETS.slice(0,3)] : state.cfg.provider === 'gemini' ? GEMINI_PRESETS : [];
    $('scanModelChips').innerHTML = scanList.map(id => `<button class="preset-chip ${id === state.cfg.scanModel ? 'active' : ''}" data-sm="${esc(id)}">${esc(id)}</button>`).join('');
    $('scanModelChips').querySelectorAll('[data-sm]').forEach(b => b.onclick = () => { state.cfg.scanModel = b.dataset.sm; $('cfgScanModel').value = b.dataset.sm; syncEngineModal(); });
    $('chatModelChips').innerHTML = GROQ_CHAT_PRESETS.map(id => `<button class="preset-chip ${id === state.cfg.chatModel ? 'active' : ''}" data-cm="${esc(id)}">${esc(id)}</button>`).join('');
    $('chatModelChips').querySelectorAll('[data-cm]').forEach(b => b.onclick = () => { state.cfg.chatModel = b.dataset.cm; $('cfgChatModel').value = b.dataset.cm; syncEngineModal(); });
  }
}

document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.add('hidden'));
$('fsDownBtn').onclick = () => stepFont(-0.05);
$('fsUpBtn').onclick = () => stepFont(0.05);
$('fsResetBtn').onclick = () => { state.fsScale = 1; applyDisplayPrefs(); toast('Text size reset to 100%'); };
$('contrastBtn').onclick = () => { state.highContrast = !state.highContrast; applyDisplayPrefs(); toast(state.highContrast ? 'High Contrast ON' : 'Standard Obsidian Contrast'); };
$('toggleListBtn').onclick = () => { state.listOpen = !state.listOpen; syncDrawerClasses(); };
$('toggleCopilotBtn').onclick = () => { state.copilotOpen = !state.copilotOpen; syncDrawerClasses(); };
$('cpCloseBtn').onclick = () => { state.copilotOpen = false; syncDrawerClasses(); };
$('drawerBackdrop').onclick = () => {
  if (window.innerWidth < 1080) state.listOpen = false;
  if (window.innerWidth < 1400) state.copilotOpen = false;
  syncDrawerClasses();
};
$('focusBtn').onclick = () => {
  state.focus = !state.focus;
  $('mainShell').classList.toggle('focus-mode', state.focus);
  $('focusBtn').classList.toggle('active', state.focus);
  setTimeout(resizeOsc, 50);
};
$('lensDetonateBtn').onclick = () => openSandbox(state.lensUrl, state.lensKind);
document.addEventListener('click', e => {
  if (!e.target.closest('#linkLens') && !e.target.closest('#mailAnchorLink')) $('linkLens').classList.add('hidden');
});

$('cpClearBtn').onclick = () => { delete state.cpChats[getActiveContext().key]; renderCopilot(); toast('Copilot thread cleared'); };
$('cpAttachToggle').onchange = e => { state.attachContext = e.target.checked; renderCopilot(); };
$('cpSendBtn').onclick = () => sendCopilot();
$('cpStopBtn').onclick = () => { if (state.cpAbort) state.cpAbort.abort(); };
$('cpInput').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendCopilot(); } };

$('toggleXrayBtn').onclick = () => { state.xray = !state.xray; $('toggleXrayBtn').classList.toggle('active', state.xray); renderMail(); };
$('toggleForensicBtn').onclick = () => { state.forensicOpen = !state.forensicOpen; $('toggleForensicBtn').classList.toggle('active', state.forensicOpen); renderMail(); };
$('askCopilotMailBtn').onclick = () => { state.copilotOpen = true; syncDrawerClasses(); sendCopilot('Why is this suspicious?'); };
$('runLiveAuditBtn').onclick = runLiveMailScan;

$('chatInput').oninput = checkSecretIntercept;
$('chatInput').onkeydown = e => { if (e.key === 'Enter' && !state.interceptActive) sendChatMsg(); };
$('chatSendBtn').onclick = sendChatMsg;
$('clearSecretBtn').onclick = () => { $('chatInput').value = ''; checkSecretIntercept(); toast('Draft cleared'); };
$('redactSecretBtn').onclick = () => {
  $('chatInput').value = $('chatInput').value.replace(/\b\d{6}\b/g,'[REDACTED-OTP]').replace(/\b(?:\d[ -]?){13,16}\b/g,'[REDACTED-CARD]').replace(/\b\d{3,4}\b/g,'[REDACTED-PIN]');
  checkSecretIntercept();
  toast('Sensitive digits redacted');
};
$('askInterceptBtn').onclick = () => { state.copilotOpen = true; syncDrawerClasses(); sendCopilot('Should I share my OTP or password in this chat?'); };

$('sbTargetSelect').onchange = e => { loadSandbox(e.target.value, e.target.selectedOptions[0]?.dataset?.kind || 'bank'); renderCopilot(); };
$('sbResetBtn').onclick = () => loadSandbox(state.sbUrl, state.sbKind);
$('sbReleaseBtn').onclick = releaseCanary;
document.querySelectorAll('[data-wf]').forEach(b => b.onclick = () => {
  state.wireFilter = b.dataset.wf;
  document.querySelectorAll('[data-wf]').forEach(x => x.classList.toggle('active', x === b));
  renderWire();
});
$('wirePauseBtn').onclick = () => { state.wirePaused = !state.wirePaused; $('wirePauseBtn').textContent = state.wirePaused ? 'Resume' : 'Pause'; $('wirePauseBtn').classList.toggle('active', state.wirePaused); };
$('clearWireBtn').onclick = () => { state.wireEvents = []; renderWire(); };

$('toggleTraceBtn').onclick = () => { state.traceOpen = !state.traceOpen; $('apiTraceDrawer').classList.toggle('hidden', !state.traceOpen); $('toggleTraceBtn').classList.toggle('active', state.traceOpen); };
$('closeTraceBtn').onclick = () => { state.traceOpen = false; $('apiTraceDrawer').classList.add('hidden'); $('toggleTraceBtn').classList.remove('active'); };
$('clearTraceBtn').onclick = () => { state.apiTrace = []; $('apiTraceRows').innerHTML = ''; $('traceCount').textContent = '0 calls'; };

$('enginePillBtn').onclick = () => { syncEngineModal(); $('engineModal').classList.remove('hidden'); };
document.querySelectorAll('#providerChips .preset-chip').forEach(c => c.onclick = () => {
  state.cfg.provider = c.dataset.prov;
  if (state.cfg.provider === 'groq') { state.cfg.baseUrl = 'https://api.groq.com/openai/v1'; state.cfg.scanModel = 'openai/gpt-oss-safeguard-20b'; state.cfg.chatModel = 'openai/gpt-oss-20b'; }
  if (state.cfg.provider === 'gemini') { state.cfg.baseUrl = 'https://generativelanguage.googleapis.com/v1beta'; state.cfg.scanModel = 'gemini-3.5-flash-lite'; }
  if (state.cfg.provider === 'custom') { state.cfg.baseUrl = 'https://openrouter.ai/api/v1'; state.cfg.scanModel = 'openai/gpt-oss-20b'; }
  syncEngineModal();
});
$('toggleKeyVisBtn').onclick = () => { const i = $('cfgApiKey'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; $('toggleKeyVisBtn').textContent = show ? 'Hide' : 'Show'; };
$('saveEngineBtn').onclick = () => {
  if (state.cfg.provider !== 'offline') {
    state.cfg.baseUrl = $('cfgBaseUrl').value.trim();
    state.cfg.apiKey = $('cfgApiKey').value.trim();
    state.cfg.memoryOnly = $('cfgMemoryOnly').checked;
    state.cfg.scanModel = $('cfgScanModel').value.trim();
    state.cfg.chatModel = $('cfgChatModel').value.trim() || state.cfg.scanModel;
  }
  saveCfg(); updateEngineUI(); renderCopilot();
  $('engineModal').classList.add('hidden');
  toast(`Engine set to ${state.cfg.provider.toUpperCase()}`);
};
$('fetchModelsBtn').onclick = async () => {
  const prov = state.cfg.provider, baseUrl = $('cfgBaseUrl').value.trim().replace(/\/+$/,''), key = $('cfgApiKey').value.trim();
  const t0 = performance.now();
  try {
    const url = prov === 'gemini' ? `${baseUrl}/models?key=${encodeURIComponent(key)}` : `${baseUrl}/models`;
    const headers = prov === 'gemini' ? {} : (key ? { 'Authorization': `Bearer ${key}` } : {});
    const resp = await fetch(url, { headers });
    const data = await resp.json().catch(() => ({}));
    logTrace({ type: 'Model Fetch', model: prov, status: resp.ok ? '200 OK' : `HTTP ${resp.status}`, latency: Math.round(performance.now() - t0), payload: data });
    if (!resp.ok) return toast(`Fetch failed HTTP ${resp.status}`);
    const list = prov === 'gemini' ? (data.models || []).map(x => String(x.name || '').replace(/^models\//,'')) : (data.data || []).map(x => x.id);
    const sel = $('fetchedModelsSelect');
    sel.innerHTML = list.filter(Boolean).map(id => `<option value="${esc(id)}">${esc(id)}</option>`).join('');
    sel.classList.remove('hidden');
    sel.onchange = () => { $('cfgScanModel').value = sel.value; };
    toast(`Loaded ${list.length} active models`);
  } catch {
    toast('Model fetch blocked (network or CORS)');
  }
};
$('testProbeBtn').onclick = async () => {
  const prov = state.cfg.provider, baseUrl = $('cfgBaseUrl').value.trim().replace(/\/+$/,''), key = $('cfgApiKey').value.trim(), model = $('cfgScanModel').value.trim();
  $('probeStatus').textContent = 'Probing...';
  $('probeResult').classList.remove('hidden');
  const t0 = performance.now();
  try {
    let resp, data, txt = '', tokens = '—';
    if (prov === 'gemini') {
      resp = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: 'Reply with: TRACE_OK' }] }] }) });
      data = await resp.json().catch(() => ({}));
      txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (data?.usageMetadata) tokens = `${data.usageMetadata.promptTokenCount || 0}/${data.usageMetadata.candidatesTokenCount || 0}`;
    } else {
      const headers = { 'Content-Type': 'application/json' };
      if (key) headers['Authorization'] = `Bearer ${key}`;
      resp = await fetch(`${baseUrl}/chat/completions`, { method: 'POST', headers, body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Reply with: TRACE_OK' }] }) });
      data = await resp.json().catch(() => ({}));
      txt = data?.choices?.[0]?.message?.content || '';
      if (data?.usage) tokens = `${data.usage.prompt_tokens || 0}/${data.usage.completion_tokens || 0}`;
    }
    const lat = Math.round(performance.now() - t0);
    logTrace({ type: 'Test Probe', model, status: resp.ok ? '200 OK' : `HTTP ${resp.status}`, latency: lat, tokens, payload: data });
    $('probeStatus').textContent = resp.ok ? `OK · ${lat}ms` : `HTTP ${resp.status}`;
    $('probeResult').textContent = resp.ok ? `Response: ${txt.trim()}\nLatency: ${lat} ms | Tokens: ${tokens}` : (data?.error?.message || resp.statusText);
  } catch {
    $('probeStatus').textContent = 'NETWORK / CORS';
    $('probeResult').textContent = 'Unable to reach endpoint. Verify URL, key, or browser CORS access.';
  }
};

$('openInjectBtn').onclick = () => $('injectModal').classList.remove('hidden');
document.querySelectorAll('#injTypePills .mode-pill').forEach(b => b.onclick = () => {
  state.injType = b.dataset.itype;
  document.querySelectorAll('#injTypePills .mode-pill').forEach(x => x.classList.toggle('active', x === b));
});
$('runInjectBtn').onclick = () => {
  const sender = $('injSender').value.trim() || 'unknown@sender.top';
  const subject = $('injSubject').value.trim() || 'Injected Security Artifact';
  const body = $('injBody').value.trim();
  if (!body) return toast('Enter email text, message, or URL first');
  const mUrl = body.match(/https?:\/\/[^\s"'<>]+/i);
  const href = mUrl ? mUrl[0] : (state.injType === 'url' ? body : 'https://unverified-link.top/check');
  if (state.injType === 'url') {
    $('injectModal').classList.add('hidden');
    openSandbox(href, 'bank');
    toast('URL mounted in Sandbox');
    return;
  }
  if (state.injType === 'message') {
    const u = analyzeUrl(href);
    const id = 't' + Date.now();
    THREADS.unshift({ id, initials: 'IN', name: sender.slice(0, 20), sub: 'Injected SMS / DM', risk: u.risk >= 40 ? 'crit' : 'warn', blocked: false, turn: 0, scores: [0.3, 0.58, Math.min(0.95, 0.4 + u.risk / 140)], quick: ['Verify sender', 'Do not share OTP'], scripted: ['Please confirm immediately.'], msgs: [{ from: 'them', text: body, time: shortTime(), url: mUrl ? mUrl[0] : undefined }] });
    state.threadId = id;
    $('injectModal').classList.add('hidden');
    setMode('messages');
    toast('Added to Messages Shield');
    return;
  }
  const id = 'm' + Date.now();
  EMAILS.unshift({ id, sender: sender.split('@')[0], from: sender, replyTo: sender, subject, time: shortTime(), auth: { spf: 'FAIL', dkim: 'NONE', dmarc: 'FAIL' }, body, linkText: 'Inspect Embedded Link', linkHref: href, sbKind: 'bank', overrideOnce: false, quarantined: false });
  state.mailId = id;
  $('injectModal').classList.add('hidden');
  setMode('mail');
  toast('Added to Mail Shield');
};

$('exportBtn').onclick = () => {
  const ctx = getActiveContext();
  const brief = {
    project: 'TRACE — CONNEXION 26 Stage 01',
    exportedAt: new Date().toISOString(),
    activeContext: ctx.label,
    engine: { provider: state.cfg.provider, scanModel: state.cfg.scanModel, chatModel: activeChatModel() },
    quarantinedEmails: EMAILS.filter(m => m.quarantined).map(m => ({ id: m.id, sender: m.sender, subject: m.subject, url: defang(m.linkHref) })),
    sandboxWiretap: state.wireEvents.slice(-40),
    apiTrace: state.apiTrace.slice(0, 25)
  };
  const blob = new Blob([JSON.stringify(brief, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `TRACE-Forensic-Brief-${Date.now().toString(36).toUpperCase()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Forensic Brief JSON exported');
};

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    ['engineModal','injectModal','traceDetailModal','linkLens'].forEach(id => $(id).classList.add('hidden'));
  }
  if (e.ctrlKey || e.metaKey) {
    if (e.key === '=' || e.key === '+') { e.preventDefault(); stepFont(0.05); }
    if (e.key === '-') { e.preventDefault(); stepFont(-0.05); }
    if (e.key === '0') { e.preventDefault(); state.fsScale = 1; applyDisplayPrefs(); }
    if (e.key.toLowerCase() === 'j') { e.preventDefault(); state.copilotOpen = !state.copilotOpen; syncDrawerClasses(); }
  }
});

window.addEventListener('resize', () => {
  if (window.innerWidth >= 1080 && !state.focus) state.listOpen = true;
  if (window.innerWidth < 1080) state.listOpen = false;
  syncDrawerClasses();
  resizeOsc();
});

(function initSplitters() {
  let drag = null;
  $('vSplitLeft').onmousedown = () => { drag = 'left'; $('vSplitLeft').classList.add('dragging'); };
  $('vSplitRight').onmousedown = () => { drag = 'right'; $('vSplitRight').classList.add('dragging'); };
  $('hSplitWire').onmousedown = () => { drag = 'wire'; $('hSplitWire').classList.add('dragging'); };
  window.addEventListener('mousemove', e => {
    if (!drag) return;
    if (drag === 'left') {
      document.documentElement.style.setProperty('--list-w', `${Math.max(250, Math.min(440, e.clientX))}px`);
    } else if (drag === 'right') {
      document.documentElement.style.setProperty('--copilot-w', `${Math.max(320, Math.min(560, window.innerWidth - e.clientX))}px`);
    } else if (drag === 'wire') {
      document.documentElement.style.setProperty('--wire-h', `${Math.max(110, Math.min(360, window.innerHeight - e.clientY))}px`);
    }
  });
  window.addEventListener('mouseup', () => {
    drag = null;
    ['vSplitLeft','vSplitRight','hSplitWire'].forEach(id => $(id).classList.remove('dragging'));
  });
})();

window.addEventListener('DOMContentLoaded', () => {
  loadPrefs();
  applyDisplayPrefs();
  updateEngineUI();
  syncDrawerClasses();
  renderList();
  renderMail();
  renderCopilot();
  addWire('INIT', 'TRACE workstation initialized at native crisp resolution', 'safe');
});
