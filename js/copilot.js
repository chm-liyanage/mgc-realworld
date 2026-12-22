function getActiveContext() {
  if (state.mode === 'mail') {
    const m = EMAILS.find(x => x.id === state.mailId) || EMAILS[0];
    return { key: `mail:${m.id}`, label: `CTX · Mail: ${m.subject.slice(0, 32)}`, kind: 'mail', data: { mail: m, analysis: analyzeMail(m), aiScan: state.aiMailCache[m.id] || null } };
  }
  if (state.mode === 'messages') {
    const t = THREADS.find(x => x.id === state.threadId) || THREADS[0];
    return { key: `msg:${t.id}`, label: `CTX · SMS: ${t.name}`, kind: 'messages', data: { thread: t } };
  }
  const u = analyzeUrl(state.sbUrl);
  return { key: `sb:${u.host}`, label: `CTX · Sandbox: ${u.host}`, kind: 'sandbox', data: { url: u, canary: state.canaryDoneByUrl[state.sbUrl] || null, traces: state.wireEvents.slice(-8) } };
}

function buildSystemPayload(ctx) {
  let sys = 'You are TRACE AI Copilot, a crisp cybersecurity and phishing analyst inside the TRACE workstation (CONNEXION 26). Be factual, concise, and always defang suspicious URLs.';
  if (!state.attachContext) return sys;
  if (ctx.kind === 'mail') {
    const { mail, analysis } = ctx.data;
    sys += `\n\n[EMAIL]\nFrom: ${mail.from}\nReply-To: ${mail.replyTo}\nAuth: SPF=${mail.auth.spf} DKIM=${mail.auth.dkim} DMARC=${mail.auth.dmarc}\nSubject: ${mail.subject}\nScore: ${analysis.score}/100 (${analysis.verdict})\nLink: ${analysis.url.defanged}\nAnomalies: ${analysis.anomalies.join('; ') || 'None'}\nBody: ${mail.body}`;
  } else if (ctx.kind === 'messages') {
    const { thread } = ctx.data;
    sys += `\n\n[SMS THREAD]\nSender: ${thread.name} (${thread.sub})\nRisk: ${thread.risk}\nMessages:\n${thread.msgs.map(m => `${m.from === 'me' ? 'User' : 'Sender'}: ${m.text}`).join('\n')}`;
  } else {
    const { url, canary, traces } = ctx.data;
    sys += `\n\n[SANDBOX]\nTarget: ${url.defanged}\nRisk: ${url.risk}/100 (brand=${url.brand}, dist=${url.dist})\nCanary: ${canary ? canary.endpoint : 'Not released'}\nLogs:\n${traces.map(t => `[${t.tag}] ${t.text}`).join('\n')}`;
  }
  return sys;
}

function offlineCopilotReply(qRaw, ctx) {
  const q = qRaw.toLowerCase();
  if (!state.attachContext) {
    return 'Context attachment is **OFF**. Never enter OTPs, passwords, or card numbers from unexpected links. Toggle **Attach Context** ON to inspect the active item.';
  }
  if (ctx.kind === 'mail') {
    const { mail, analysis } = ctx.data;
    if (q.includes('link') || q.includes('url') || q.includes('hidden') || q.includes('domain')) {
      return `**Hidden Link Inspection**\n- Destination: \`${analysis.url.defanged}\`\n- Risk Score: **${analysis.url.risk}/100**\n- Brand Target: **${analysis.url.brand}** (edit distance \`${analysis.url.dist}\`)\n- Homoglyphs: ${analysis.senderGlyphs.length ? analysis.senderGlyphs.join(', ') : (analysis.url.homoglyphs.length ? analysis.url.homoglyphs.join(', ') : 'None detected')}\n- TLD / Host: \`.${analysis.url.tld}\` · ${analysis.url.isIp ? '**Raw IP Host**' : 'DNS Host'}`;
    }
    if (q.includes('reply') || q.includes('draft') || q.includes('safe')) {
      return `**Recommended Safe Response**\nDo not reply to \`${mail.replyTo}\`. Report this message to IT Security with the defanged URL \`${analysis.url.defanged}\` and verify directly on the organization's official website or app.`;
    }
    if (q.includes('click')) {
      return `**If you already clicked \`${analysis.url.defanged}\`:**\n- Close the tab immediately and avoid entering any data.\n- If credentials were typed, reset your password from a clean device and revoke active SSO sessions.\n- Use **Detonate in Sandbox** to confirm what the collector captured.`;
    }
    return `**${analysis.verdict} (${analysis.score}/100)** — *${mail.subject}*\n- Anomalies: ${analysis.anomalies.join(', ') || 'None'}\n- Triggered Tactics: ${[...new Set(analysis.hits.map(h => h.tactic))].join(', ') || 'None'}\n- Recommended Step: ${analysis.verdict === 'SAFE' ? 'No threat signals found.' : 'Keep quarantined and run **Release AI Canary** in the Sandbox.'}`;
  }
  if (ctx.kind === 'messages') {
    const { thread } = ctx.data;
    if (q.includes('otp') || q.includes('pin') || q.includes('password')) {
      return '**Never share an OTP, PIN, or password over chat.** Legitimate banks and IT admins will never ask you to reply with a 6-digit code. TRACE blocks Send automatically whenever you type one.';
    }
    if (q.includes('reply') || q.includes('draft') || q.includes('safe')) {
      return `**Safe Reply Draft:**\n\`I do not share OTPs or credentials over messages. I will contact the official support desk directly.\``;
    }
    return `**Thread Analysis (${thread.name}):** Marked **${thread.risk.toUpperCase()}**. Pressure signals peak at **${(thread.scores[thread.scores.length - 1] || 0).toFixed(2)}**. Verify sender handle \`${thread.sub}\` out-of-band.`;
  }
  const { url, canary } = ctx.data;
  if (canary) {
    return `**Canary Capture Summary**\n- Watermarked Bait: \`${canary.bait}\`\n- Exposed Exfiltration Endpoint: \`${canary.endpoint}\`\n- Containment Status: **CONTAINED** (source message quarantined).`;
  }
  return `**Sandbox Ready:** Target \`${url.defanged}\` scores **${url.risk}/100** (brand spoof: \`${url.brand}\`, dist \`${url.dist}\`). Click **Release AI Canary** to trace hidden form capture.`;
}

function mdLite(str) {
  let s = esc(str).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>');
  let out = '', ul = false;
  for (const ln of s.split('\n')) {
    if (/^[-*]\s+/.test(ln)) {
      if (!ul) { out += '<ul>'; ul = true; }
      out += `<li>${ln.replace(/^[-*]\s+/,'')}</li>`;
    } else {
      if (ul) { out += '</ul>'; ul = false; }
      out += ln ? `<div>${ln}</div>` : '<div style="height:6px"></div>';
    }
  }
  if (ul) out += '</ul>';
  return out;
}

function getCpThread(key) {
  if (!state.cpChats[key]) {
    const ctx = getActiveContext();
    state.cpChats[key] = [{
      role: 'assistant',
      mode: 'TRACE COPILOT',
      time: shortTime(),
      text: `Ready and grounded in **${ctx.label}**.\n- Ask about suspicious wording, hidden links, OTP risks, or Sandbox captures.\n- Connect **Groq Cloud** or **Google Gemini** in the top bar for live LLM responses.`
    }];
  }
  return state.cpChats[key];
}

function renderCopilot() {
  const ctx = getActiveContext();
  $('cpCtxChip').textContent = ctx.label;
  const chips = ['Why is this suspicious?','Inspect hidden links','Draft a safe reply','What if I clicked?'];
  $('cpChips').innerHTML = chips.map(c => `<button class="cp-chip" data-cpq="${esc(c)}">${esc(c)}</button>`).join('');
  $('cpChips').querySelectorAll('[data-cpq]').forEach(b => b.onclick = () => sendCopilot(b.dataset.cpq));

  const msgs = getCpThread(ctx.key);
  const box = $('cpMessages');
  box.innerHTML = msgs.map((m, i) => {
    if (m.error) return `<div class="cp-err"><div><strong>${esc(m.errorTitle)}</strong>: ${esc(m.text)}</div><button class="btn" style="height:28px;width:fit-content" data-retry="${esc(m.retryText || '')}">Retry</button></div>`;
    return `<div class="cp-msg ${m.role === 'user' ? 'user' : 'assistant'}">
      <div class="cp-bubble">${m.role === 'user' ? esc(m.text) : mdLite(m.text)}</div>
      <div class="cp-meta mono">
        <span>${esc(m.mode || (m.role === 'user' ? 'YOU' : 'COPILOT'))}</span>
        ${m.latency ? `<span>${m.latency}ms</span>` : ''}
        <span>${esc(m.time || '')}</span>
        ${m.payload ? `<button class="cp-link-btn" data-vp="${i}">View Payload</button>` : ''}
      </div>
      ${m.showPayload && m.payload ? `<pre class="cp-payload-pre mono">${esc(m.payload)}</pre>` : ''}
    </div>`;
  }).join('');
  box.scrollTop = box.scrollHeight;
  box.querySelectorAll('[data-vp]').forEach(b => b.onclick = () => {
    const it = msgs[Number(b.dataset.vp)];
    if (it) { it.showPayload = !it.showPayload; renderCopilot(); }
  });
  box.querySelectorAll('[data-retry]').forEach(b => b.onclick = () => { if (b.dataset.retry) sendCopilot(b.dataset.retry); });
}

async function sendCopilot(raw) {
  const text = (raw ?? $('cpInput').value).trim();
  if (!text) return;
  if (!raw) $('cpInput').value = '';
  const ctx = getActiveContext();
  const thread = getCpThread(ctx.key);
  const sysPayload = buildSystemPayload(ctx);
  thread.push({ role: 'user', text, time: shortTime() });
  renderCopilot();

  if (state.cfg.provider === 'offline') {
    const reply = offlineCopilotReply(text, ctx);
    thread.push({ role: 'assistant', mode: 'OFFLINE COPILOT', time: shortTime(), text: reply, payload: sysPayload, showPayload: false });
    logTrace({ type: 'Copilot (Local)', model: 'offline-grounded', status: '200 OK', latency: 2, payload: { question: text, context: ctx.label } });
    renderCopilot();
    return;
  }

  const prov = state.cfg.provider;
  const baseUrl = state.cfg.baseUrl.replace(/\/+$/, '');
  const model = activeChatModel();
  const key = state.cfg.apiKey.trim();
  const history = thread.filter(m => !m.error && (m.role === 'user' || (m.role === 'assistant' && m.mode !== 'TRACE COPILOT'))).slice(-10);

  state.cpAbort = new AbortController();
  $('cpSendBtn').classList.add('hidden');
  $('cpStopBtn').classList.remove('hidden');
  const t0 = performance.now();
  try {
    let resp, data, outText = '', tokens = '—';
    if (prov === 'gemini') {
      const endpoint = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
      resp = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ system_instruction: { parts: [{ text: sysPayload }] }, contents: history.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] })) }), signal: state.cpAbort.signal });
      data = await resp.json().catch(() => ({}));
      outText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (data?.usageMetadata) tokens = `${data.usageMetadata.promptTokenCount || 0}/${data.usageMetadata.candidatesTokenCount || 0}`;
    } else {
      const headers = { 'Content-Type': 'application/json' };
      if (key) headers['Authorization'] = `Bearer ${key}`;
      resp = await fetch(`${baseUrl}/chat/completions`, { method: 'POST', headers, body: JSON.stringify({ model, messages: [{ role: 'system', content: sysPayload }, ...history.map(m => ({ role: m.role, content: m.text }))] }), signal: state.cpAbort.signal });
      data = await resp.json().catch(() => ({}));
      outText = data?.choices?.[0]?.message?.content || '';
      if (data?.usage) tokens = `${data.usage.prompt_tokens || 0}/${data.usage.completion_tokens || 0}`;
    }
    const lat = Math.round(performance.now() - t0);
    logTrace({ type: 'Copilot Chat', model, status: resp.ok ? '200 OK' : `HTTP ${resp.status}`, latency: lat, tokens, payload: data });
    if (!resp.ok) {
      thread.push({ error: true, errorTitle: `HTTP ${resp.status}`, text: `${data?.error?.message || resp.statusText} — Falling back to offline analysis recommended.`, retryText: text });
    } else {
      thread.push({ role: 'assistant', mode: `${prov.toUpperCase()} · LIVE`, latency: lat, time: shortTime(), text: outText || '(Empty response)', payload: sysPayload, showPayload: false });
    }
  } catch (err) {
    if (err.name !== 'AbortError') {
      logTrace({ type: 'Copilot Chat', model, status: 'NET/CORS ERR', latency: Math.round(performance.now() - t0), payload: { error: err.message } });
      thread.push({ role: 'assistant', mode: 'OFFLINE FALLBACK', time: shortTime(), text: `Could not reach live endpoint (${err.message}). Local analysis:\n\n` + offlineCopilotReply(text, ctx), payload: sysPayload, showPayload: false });
    }
  } finally {
    $('cpSendBtn').classList.remove('hidden');
    $('cpStopBtn').classList.add('hidden');
    state.cpAbort = null;
    renderCopilot();
  }
}
