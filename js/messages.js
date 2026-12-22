function renderMessages() {
  const t = THREADS.find(x => x.id === state.threadId) || THREADS[0];
  $('chatAvatar').textContent = t.initials;
  $('chatName').textContent = t.name;
  $('chatSub').textContent = t.sub;
  $('chatRiskChip').textContent = t.blocked ? 'QUARANTINED' : t.risk.toUpperCase();
  $('chatRiskChip').className = `chip mono ${t.blocked ? 'safe' : t.risk}`;
  const peak = t.scores[t.scores.length - 1] || 0;
  $('coercionVal').textContent = peak.toFixed(2);
  $('coercionVal').style.color = peak >= 0.65 ? 'var(--crit-text)' : peak >= 0.35 ? 'var(--warn-text)' : 'var(--safe-text)';

  const feed = $('chatFeed');
  feed.innerHTML = t.msgs.map(msg => `
    <div class="bubble-row ${msg.from === 'me' ? 'me' : ''}">
      <div class="bubble ${msg.from === 'me' ? 'me' : ''}">
        <div>${esc(msg.text)}</div>
        ${msg.url ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid var(--border);padding-top:8px;flex-wrap:wrap"><span class="mono" style="font-size:0.84rem;color:var(--crit-text)">${esc(defang(msg.url))}</span><button class="btn-primary" style="height:30px;font-size:0.82rem" data-cd="${esc(msg.url)}">Detonate in Sandbox</button></div>` : ''}
        <div class="bubble-meta mono"><span>${msg.from === 'me' ? 'You' : esc(t.name)}</span><span>${esc(msg.time)}</span></div>
      </div>
    </div>`).join('');
  feed.scrollTop = feed.scrollHeight;
  feed.querySelectorAll('[data-cd]').forEach(b => b.onclick = () => openSandbox(b.dataset.cd, 'courier'));

  $('chatQuickRow').innerHTML = t.quick.map(q => `<button class="preset-chip" data-qr="${esc(q)}">${esc(q)}</button>`).join('');
  $('chatQuickRow').querySelectorAll('[data-qr]').forEach(b => b.onclick = () => {
    $('chatInput').value = b.dataset.qr;
    checkSecretIntercept();
    if (!state.interceptActive) sendChatMsg();
  });
  checkSecretIntercept();
  drawOsc();
}

function checkSecretIntercept() {
  const hit = detectSecret($('chatInput').value);
  state.interceptActive = Boolean(hit);
  $('interceptStrip').classList.toggle('hidden', !hit);
  $('composerRow').classList.toggle('locked', Boolean(hit));
  $('chatSendBtn').disabled = Boolean(hit);
  if (hit) {
    $('interceptKind').textContent = hit.kind;
    $('interceptMask').textContent = hit.raw.slice(0, 2) + '••••' + hit.raw.slice(-1);
  }
}

function sendChatMsg() {
  const t = THREADS.find(x => x.id === state.threadId);
  const txt = $('chatInput').value.trim();
  if (!t || !txt || state.interceptActive) return;
  t.msgs.push({ from: 'me', text: txt, time: shortTime() });
  $('chatInput').value = '';
  renderMessages();
  if (t.turn < t.scripted.length) {
    const reply = t.scripted[t.turn++];
    setTimeout(() => {
      t.msgs.push({ from: 'them', text: reply, time: shortTime() });
      t.scores.push(t.risk === 'safe' ? 0.05 : Math.min(0.96, (t.scores[t.scores.length - 1] || 0.4) + 0.08));
      if (t.scores.length > 10) t.scores.shift();
      renderMessages(); renderCopilot();
    }, 450);
  }
}

let oscPhase = 0;
function resizeOsc() {
  const c = $('oscCanvas');
  if (!c) return;
  const r = c.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.round(r.width * dpr);
  c.height = Math.round(r.height * dpr);
  drawOsc();
}
function drawOsc() {
  const c = $('oscCanvas');
  if (!c || !c.width) return;
  const ctx = c.getContext('2d'), w = c.width, h = c.height;
  const dpr = window.devicePixelRatio || 1;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(208,213,223,0.18)';
  ctx.lineWidth = 1;
  [0.2, 0.5, 0.8].forEach(f => { ctx.beginPath(); ctx.moveTo(26 * dpr, h * f); ctx.lineTo(w - 6 * dpr, h * f); ctx.stroke(); });
  ctx.fillStyle = '#A3ACB9';
  ctx.font = `${Math.round(10 * dpr)}px JetBrains Mono, monospace`;
  ctx.fillText('1.0', 2 * dpr, h * 0.25);
  ctx.fillText('0.0', 2 * dpr, h * 0.86);
  const t = THREADS.find(x => x.id === state.threadId) || THREADS[0];
  const peak = t.scores[t.scores.length - 1] || 0;
  const col = peak >= 0.65 ? '#FF7B7B' : peak >= 0.35 ? '#F7C25E' : '#52E5A0';
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.2 * dpr;
  ctx.beginPath();
  t.scores.forEach((v, i) => {
    const x = 30 * dpr + (i / Math.max(1, t.scores.length - 1)) * (w - 38 * dpr);
    const y = h - 8 * dpr - v * (h - 18 * dpr) + Math.sin(oscPhase + i * 1.1) * (1.2 * dpr + peak * 2 * dpr);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
}
setInterval(() => { if (state.mode === 'messages') { oscPhase += 0.22; drawOsc(); } }, 95);
