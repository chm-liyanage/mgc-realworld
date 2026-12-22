function addWire(tag, text, tone = 'info') {
  if (state.wirePaused) return;
  const ev = { ts: nowTime(), tag, text, tone };
  state.wireEvents.push(ev);
  renderWire();
}

function renderWire() {
  const list = state.wireEvents.filter(e => state.wireFilter === 'all' || (state.wireFilter === 'warn' && (e.tone === 'warn' || e.tone === 'crit')) || (state.wireFilter === 'exfil' && (e.tag === 'EXFIL' || e.tag === 'HOP')));
  $('wireCount').textContent = `${list.length}`;
  const feed = $('wireFeed');
  feed.innerHTML = list.map(e => {
    const col = e.tone === 'crit' ? 'var(--crit-text)' : e.tone === 'warn' ? 'var(--warn-text)' : e.tone === 'safe' ? 'var(--safe-text)' : 'var(--info-text)';
    return `<div class="wire-row"><div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><span style="color:var(--text-muted)">[${e.ts}]</span> <span style="color:${col};font-weight:600">[${esc(e.tag)}]</span> <span style="color:var(--text-primary)">${esc(e.text)}</span></div><button class="wire-explain mono" data-wex="${esc(`[${e.tag}] ${e.text}`)}">Explain</button></div>`;
  }).join('');
  feed.scrollTop = feed.scrollHeight;
  feed.querySelectorAll('[data-wex]').forEach(b => b.onclick = () => {
    state.copilotOpen = true;
    syncDrawerClasses();
    sendCopilot(`Explain this sandbox trace event: ${b.dataset.wex}`);
  });
}

function populateSbSelect() {
  $('sbTargetSelect').innerHTML = EMAILS.map(m => `<option value="${esc(m.linkHref)}" data-kind="${esc(m.sbKind)}">${esc(m.sender)}</option>`).join('');
  $('sbTargetSelect').value = state.sbUrl;
}

function loadSandbox(url, kind) {
  state.sbUrl = url;
  state.sbKind = kind || 'bank';
  const u = analyzeUrl(url);
  $('sbUrlInput').value = u.defanged;
  $('sbTlsChip').textContent = u.isInternal ? 'VERIFIED' : 'UNTRUSTED';
  $('sbTlsChip').className = `chip mono ${u.isInternal ? 'safe' : 'crit'}`;
  $('sbRedirectBar').textContent = `Redirect Chain: ${u.defanged}`;
  $('sbStatusChip').textContent = 'IDLE';
  $('sbStatusChip').className = 'chip mono';
  if (u.isInternal || kind === 'safe') {
    $('sbMount').innerHTML = `<div class="clone-card"><div style="display:flex;justify-content:space-between;align-items:center"><strong style="font-size:1.1rem">Internal Wiki Portal</strong><span class="chip safe mono">SAFE</span></div><div style="font-size:0.95rem;color:var(--text-secondary)">Verified internal page with zero credential harvesting hooks or outbound collectors.</div></div>`;
  } else {
    const title = kind === 'sso' ? 'Campus SSO Password Reset' : kind === 'courier' ? 'DHL Customs Payment' : 'Online Banking Verification';
    $('sbMount').innerHTML = `<div class="clone-card" id="sbCloneCard">
      <div class="xray-pin mono">Spoofed Clone: ${esc(u.brand !== 'none' ? u.brand : 'generic')}</div>
      <div><div style="font-size:1.15rem;font-weight:600;color:var(--text-primary)">${title}</div><div class="mono" style="font-size:0.84rem;color:var(--text-muted);margin-top:2px">${esc(u.host)}</div></div>
      <div><label class="field-lbl" for="sbUser">Email / Account ID</label><input id="sbUser" readonly class="txt-in mono" style="width:100%" placeholder="user@domain"></div>
      <div><label class="field-lbl" for="sbPass">${kind === 'courier' ? 'Card Number' : 'Password'}</label><input id="sbPass" readonly type="${kind === 'courier' ? 'text' : 'password'}" class="txt-in mono" style="width:100%" placeholder="••••••••"></div>
      <div class="xray-pin mono">Captured Action: POST -&gt; /api/collect.php</div>
      <button id="sbSubmit" class="btn-primary" style="width:100%;justify-content:center;height:40px">Verify Account</button>
    </div>`;
  }
  addWire('LOAD', `Containerized ${u.defanged}`, u.isInternal ? 'safe' : 'warn');
}

function moveCanary(el) {
  if (!el) return;
  const sr = $('sbStage').getBoundingClientRect();
  const er = el.getBoundingClientRect();
  const d = $('canaryDot');
  d.style.display = 'block';
  d.style.left = `${er.left - sr.left + er.width / 2}px`;
  d.style.top = `${er.top - sr.top + er.height / 2}px`;
}

function typeInto(el, str) {
  return new Promise(res => {
    if (!el) return res();
    el.classList.add('canary-focus');
    el.value = '';
    let i = 0;
    const iv = setInterval(() => {
      el.value += str[i++];
      if (i >= str.length) { clearInterval(iv); setTimeout(() => { el.classList.remove('canary-focus'); res(); }, 130); }
    }, 22);
  });
}

async function releaseCanary() {
  if (state.canaryBusy) return;
  state.canaryBusy = true;
  const u = analyzeUrl(state.sbUrl);
  const baitEmail = 'canary.trace.9041@honeypot.invalid';
  const baitPass = state.sbKind === 'courier' ? '4242 4242 4242 0091' : 'Trc!Canary#9041';
  $('sbStatusChip').textContent = 'RUNNING';
  $('sbStatusChip').className = 'chip info mono';
  addWire('DNS', `Resolved ${u.host} (brand=${u.brand}, dist=${u.dist}, entropy=${u.entropy})`, 'info');
  if (u.isInternal || state.sbKind === 'safe') {
    await new Promise(r => setTimeout(r, 260));
    addWire('DOM', 'No credential hijack or outbound POST collector found', 'safe');
    $('sbStatusChip').textContent = 'SAFE';
    $('sbStatusChip').className = 'chip safe mono';
    $('sbFindingsText').textContent = 'Canary verified the internal portal is clean and safe.';
    $('sbEndpointBox').classList.add('hidden');
    state.canaryBusy = false;
    return;
  }
  const hops = `${u.defanged} -> ${defang(u.host)}/relay -> ${defang(u.host)}/api/collect.php`;
  $('sbRedirectBar').textContent = `Redirect Chain: ${hops}`;
  addWire('HOP', `Intercepted 302 redirect chain on ${u.host}`, 'warn');
  const uEl = $('sbUser'), pEl = $('sbPass'), sEl = $('sbSubmit');
  moveCanary(uEl); await typeInto(uEl, baitEmail);
  moveCanary(pEl); await typeInto(pEl, baitPass);
  moveCanary(sEl); await new Promise(r => setTimeout(r, 240));
  $('canaryDot').style.display = 'none';
  const ep = `${u.defanged}/api/collect.php`;
  addWire('EXFIL', `Captured outbound POST ${ep} [WATERMARKED CANARY]`, 'crit');
  addWire('DOM', 'Neutralized malicious form; source message auto-quarantined', 'safe');
  EMAILS.forEach(m => { if (m.linkHref === state.sbUrl) m.quarantined = true; });
  state.canaryDoneByUrl[state.sbUrl] = { bait: baitEmail, endpoint: ep, hops };
  const card = $('sbCloneCard');
  if (card) {
    const stamp = document.createElement('div');
    stamp.className = 'contained-stamp';
    stamp.innerHTML = `<span class="chip safe mono" style="font-size:0.9rem;padding:5px 14px">CONTAINED</span><div style="font-size:1.05rem;font-weight:600;color:var(--text-primary)">Exfiltration Endpoint Exposed</div><div class="mono" style="font-size:0.82rem;color:var(--info-text);word-break:break-all">${esc(ep)}</div>`;
    card.appendChild(stamp);
  }
  $('sbStatusChip').textContent = 'CONTAINED';
  $('sbStatusChip').className = 'chip crit mono';
  $('sbFindingsText').textContent = `Autonomous AI Canary submitted watermarked bait (${baitEmail}) and caught the hidden collector before real users were harmed.`;
  $('sbEndpointBox').textContent = `Exfil Endpoint: ${ep}\nBait ID: ${baitEmail}`;
  $('sbEndpointBox').classList.remove('hidden');
  state.canaryBusy = false;
  renderList(); renderCopilot();
}

function openSandbox(url, kind) {
  $('linkLens').classList.add('hidden');
  setMode('sandbox');
  populateSbSelect();
  loadSandbox(url, kind);
  renderCopilot();
}
