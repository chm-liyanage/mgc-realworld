function showLensForMail(m, h, anchorEl) {
  state.lensUrl = m.linkHref;
  state.lensKind = m.sbKind;
  const u = h.url;
  $('lensText').textContent = m.linkText;
  $('lensHref').textContent = u.defanged;
  $('lensChip').textContent = u.isInternal ? 'SAFE' : `RISK ${u.risk}/100`;
  $('lensChip').className = `chip mono ${u.isInternal ? 'safe' : u.risk >= 40 ? 'crit' : 'warn'}`;
  $('lensStats').innerHTML = `<div>Brand Spoof<br><strong style="color:var(--text-primary)">${u.dist <= 2 ? `${u.brand} (d=${u.dist})` : 'None'}</strong></div><div>TLD / Type<br><strong style="color:var(--text-primary)">.${esc(u.tld)} / ${u.isIp ? 'IP' : 'DNS'}</strong></div><div>Homoglyphs<br><strong style="color:${u.hasUnicode ? 'var(--crit-text)' : 'var(--safe-text)'}">${u.hasUnicode ? 'DETECTED' : 'Clean'}</strong></div>`;
  const lens = $('linkLens');
  lens.classList.remove('hidden');
  const r = anchorEl.getBoundingClientRect();
  lens.style.left = `${Math.min(window.innerWidth - 455, Math.max(12, r.left))}px`;
  lens.style.top = `${Math.min(window.innerHeight - 190, r.bottom + 10)}px`;
}

function renderMail() {
  const m = EMAILS.find(x => x.id === state.mailId) || EMAILS[0];
  const h = analyzeMail(m);
  const ai = state.aiMailCache[m.id] || null;
  const sc = ai?.score ?? h.score;
  const v = m.quarantined ? 'QUARANTINED' : (ai?.verdict ?? h.verdict);
  const cls = m.quarantined ? 'safe' : v === 'CRITICAL' ? 'crit' : v === 'SUSPICIOUS' ? 'warn' : 'safe';

  $('mailSubject').textContent = m.subject;
  $('mailFrom').textContent = m.from;
  $('mailReplyWrap').classList.toggle('hidden', m.replyTo === m.from);
  $('mailReplyTo').textContent = m.replyTo;
  $('mailAuthStrip').innerHTML = ['spf','dkim','dmarc'].map(k => `<span class="chip mono ${m.auth[k] === 'PASS' ? 'safe' : 'crit'}">${k.toUpperCase()} ${m.auth[k]}</span>`).join('');
  $('mailVerdictChip').textContent = v;
  $('mailVerdictChip').className = `chip mono ${cls}`;
  $('mailFinalScore').textContent = sc;
  $('mailFinalScore').style.color = sc >= 60 ? 'var(--crit-text)' : sc >= 28 ? 'var(--warn-text)' : 'var(--safe-text)';
  $('mailRiskFill').style.width = `${sc}%`;
  $('mailRiskFill').style.background = sc >= 60 ? 'var(--crit-text)' : sc >= 28 ? 'var(--warn-text)' : 'var(--safe-text)';
  $('mailScoreMeta').textContent = ai ? `LIVE · ${ai.model}` : 'Local Heuristic Engine';

  let bodyHtml = esc(m.body);
  if (state.xray) {
    const used = new Set();
    h.hits.sort((a, b) => b.phrase.length - a.phrase.length).forEach(hit => {
      const k = hit.phrase.toLowerCase();
      if (used.has(k)) return;
      used.add(k);
      const sp = esc(hit.phrase);
      if (bodyHtml.includes(sp)) bodyHtml = bodyHtml.replace(sp, `<span class="xray-hl ${hit.tone}" data-xt="${esc(hit.tactic)}" data-xd="${esc(hit.desc)}">${sp}</span>`);
    });
  }
  $('mailBodyText').innerHTML = bodyHtml;
  $('mailBodyText').querySelectorAll('.xray-hl').forEach(el => {
    el.onmouseenter = () => {
      $('xrayTipTitle').textContent = el.dataset.xt;
      $('xrayTipDesc').textContent = el.dataset.xd;
      const tip = $('xrayTip');
      tip.classList.remove('hidden');
      const r = el.getBoundingClientRect();
      tip.style.left = `${Math.min(window.innerWidth - 315, Math.max(12, r.left))}px`;
      tip.style.top = `${Math.max(12, r.top - tip.offsetHeight - 8)}px`;
    };
    el.onmouseleave = () => $('xrayTip').classList.add('hidden');
  });

  const a = $('mailAnchorLink');
  a.textContent = m.linkText;
  a.onmouseenter = () => showLensForMail(m, h, a);
  a.onclick = e => { e.preventDefault(); showLensForMail(m, h, a); };

  const lk = $('mailLockoutContainer');
  if (h.verdict === 'SAFE' || m.overrideOnce) {
    lk.innerHTML = `<div class="lockout safe"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span style="font-size:0.9rem;font-weight:600;color:var(--safe-text)">${m.overrideOnce ? 'OVERRIDE ACTIVE — Proceed with caution' : 'VERIFIED SAFE — No coercion or spoof signals'}</span><button id="lkSbSafe" class="btn">Preview in Sandbox</button></div></div>`;
    $('lkSbSafe').onclick = () => openSandbox(m.linkHref, m.sbKind);
  } else {
    lk.innerHTML = `<div class="lockout ${h.verdict === 'SUSPICIOUS' ? 'warn' : ''}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="font-size:0.92rem;font-weight:700;color:${h.verdict === 'SUSPICIOUS' ? 'var(--warn-text)' : 'var(--crit-text)'}">QUARANTINE LOCKOUT CURTAIN</span>
        <span class="mono" style="font-size:0.84rem;color:var(--text-primary)">${esc(h.url.defanged)}</span>
      </div>
      <div style="font-size:0.95rem;color:var(--text-primary)">Action links are frozen to prevent credential theft. Detonate safely in the Sandbox or ask Copilot why this was blocked.</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button id="lkDetonate" class="btn-primary">Detonate in Sandbox</button>
        <button id="lkAsk" class="btn btn-info">Ask Copilot</button>
        <button id="lkOverride" class="btn">Override</button>
      </div>
    </div>`;
    $('lkDetonate').onclick = () => openSandbox(m.linkHref, m.sbKind);
    $('lkAsk').onclick = () => { state.copilotOpen = true; syncDrawerClasses(); sendCopilot('Why is this email suspicious?'); };
    $('lkOverride').onclick = () => { m.overrideOnce = true; toast('Lockout overridden once'); renderMail(); };
  }

  $('forensicDrawer').classList.toggle('hidden', !state.forensicOpen);
  if (state.forensicOpen) {
    $('forensicEngineTag').textContent = ai ? `LIVE · ${ai.model}` : 'HEURISTIC';
    $('forensicSummary').textContent = ai?.summary || `Detected ${h.hits.length} coercion phrases and ${h.anomalies.length} sender/URL anomalies. Alignment: SPF ${m.auth.spf}, DKIM ${m.auth.dkim}, DMARC ${m.auth.dmarc}.`;
    $('forensicKvGrid').innerHTML = `
      <div class="kv-box"><div class="kv-k">Host</div><div class="kv-v mono">${esc(h.url.host)}</div></div>
      <div class="kv-box"><div class="kv-k">Brand Distance</div><div class="kv-v mono">${h.url.dist <= 2 ? `${h.url.brand} (dist=${h.url.dist})` : 'Clean'}</div></div>
      <div class="kv-box"><div class="kv-k">Host Entropy</div><div class="kv-v mono">${h.url.entropy}</div></div>
      <div class="kv-box"><div class="kv-k">Reply-To Match</div><div class="kv-v">${h.replyMismatch ? 'MISMATCH' : 'Aligned'}</div></div>`;
    $('forensicAnomalies').innerHTML = h.anomalies.length ? h.anomalies.map(x => `<span class="chip crit mono">${esc(x)}</span>`).join('') : '<span class="chip safe mono">No anomalies</span>';
    $('forensicChecklist').innerHTML = h.checklist.map(c => `<li>${esc(c)}</li>`).join('');
  }
}

async function runLiveMailScan() {
  const m = EMAILS.find(x => x.id === state.mailId) || EMAILS[0];
  if (state.cfg.provider === 'offline') {
    state.forensicOpen = true;
    renderMail();
    logTrace({ type: 'Threat Scan (Local)', model: 'offline-heuristic', status: '200 OK', latency: 2, payload: analyzeMail(m) });
    toast('Offline mode — showing local heuristic forensics');
    return;
  }
  const prov = state.cfg.provider, model = state.cfg.scanModel, baseUrl = state.cfg.baseUrl.replace(/\/+$/,''), key = state.cfg.apiKey.trim();
  const sys = 'You are a phishing classifier. Return strict JSON: {"score":0-100,"verdict":"SAFE|SUSPICIOUS|CRITICAL","summary":"1-2 clear sentences"}.';
  const usr = `From: ${m.from}\nReply-To: ${m.replyTo}\nSubject: ${m.subject}\nBody: ${m.body}\nLink: ${defang(m.linkHref)}`;
  $('runLiveAuditBtn').textContent = 'Scanning...';
  $('runLiveAuditBtn').disabled = true;
  const t0 = performance.now();
  try {
    let resp, data, txt = '', tokens = '—';
    if (prov === 'gemini') {
      resp = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ system_instruction: { parts: [{ text: sys }] }, contents: [{ parts: [{ text: usr }] }] }) });
      data = await resp.json().catch(() => ({}));
      txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (data?.usageMetadata) tokens = `${data.usageMetadata.promptTokenCount || 0}/${data.usageMetadata.candidatesTokenCount || 0}`;
    } else {
      const headers = { 'Content-Type': 'application/json' };
      if (key) headers['Authorization'] = `Bearer ${key}`;
      resp = await fetch(`${baseUrl}/chat/completions`, { method: 'POST', headers, body: JSON.stringify({ model, messages: [{ role: 'system', content: sys }, { role: 'user', content: usr }], response_format: { type: 'json_object' } }) });
      data = await resp.json().catch(() => ({}));
      txt = data?.choices?.[0]?.message?.content || '';
      if (data?.usage) tokens = `${data.usage.prompt_tokens || 0}/${data.usage.completion_tokens || 0}`;
    }
    const lat = Math.round(performance.now() - t0);
    logTrace({ type: 'Threat Scan', model, status: resp.ok ? '200 OK' : `HTTP ${resp.status}`, latency: lat, tokens, payload: data });
    if (resp.ok) {
      const match = txt.match(/\{[\s\S]*\}/);
      if (match) {
        const obj = JSON.parse(match[0]);
        state.aiMailCache[m.id] = { score: Math.max(0, Math.min(100, Math.round(Number(obj.score) || 50))), verdict: String(obj.verdict || 'SUSPICIOUS').toUpperCase(), summary: String(obj.summary || ''), model };
        state.forensicOpen = true;
        toast(`Live AI Scan complete (${lat}ms)`);
      }
    } else toast(`Scan HTTP ${resp.status} — using local score`);
  } catch {
    toast('Live scan unreachable — fell back to offline heuristic');
  } finally {
    $('runLiveAuditBtn').textContent = 'Live AI Scan';
    $('runLiveAuditBtn').disabled = false;
    renderList(); renderMail(); renderCopilot();
  }
}
