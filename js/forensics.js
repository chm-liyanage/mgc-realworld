function levenshtein(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= a.length; j++) d[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      d[i][j] = b[i - 1] === a[j - 1] ? d[i - 1][j - 1] : Math.min(d[i - 1][j - 1] + 1, d[i][j - 1] + 1, d[i - 1][j] + 1);
    }
  }
  return d[b.length][a.length];
}

function entropy(s) {
  if (!s) return 0;
  const c = {};
  for (const ch of s) c[ch] = (c[ch] || 0) + 1;
  return Number(Object.values(c).reduce((acc, v) => acc - (v / s.length) * Math.log2(v / s.length), 0).toFixed(2));
}

function foldHost(s) {
  let out = '';
  for (const ch of s) out += CONFUSABLES[ch] || ch;
  return out.toLowerCase().replace(/0/g,'o').replace(/1/g,'l');
}

function findHomoglyphs(s) {
  const list = [];
  for (const ch of s) {
    if (CONFUSABLES[ch]) {
      const cp = 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
      list.push(`${ch} (${cp} -> '${CONFUSABLES[ch]}')`);
    }
  }
  return list;
}

function analyzeUrl(raw) {
  let parsed;
  try { parsed = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw); }
  catch { parsed = { hostname: String(raw || ''), pathname: '' }; }
  const host = parsed.hostname || '';
  const parts = host.split('.');
  const tld = parts[parts.length - 1] || '';
  const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(host);
  const homoglyphs = findHomoglyphs(host);
  const hasUnicode = homoglyphs.length > 0 || host.startsWith('xn--');
  const isInternal = host.endsWith('.internal');
  const folded = foldHost(host);
  let brand = 'none', dist = 99;
  for (const b of BRANDS) {
    if (folded.includes(b) && !host.endsWith(b + '.com') && !host.endsWith(b + '.lk')) { brand = b; dist = 0; break; }
    for (const tok of folded.split(/[.-]/)) {
      if (tok.length >= 4) {
        const l = levenshtein(tok, b);
        if (l < dist) { dist = l; brand = b; }
      }
    }
  }
  let risk = 0;
  if (!isInternal) {
    if (RISKY_TLDS.has(tld)) risk += 28;
    if (isIp) risk += 36;
    if (parts.length >= 4) risk += 22;
    if (hasUnicode) risk += 26;
    if (dist <= 2) risk += 26;
  }
  return { host, tld, isIp, hasUnicode, homoglyphs, isInternal, brand, dist, entropy: entropy(host), subDepth: Math.max(0, parts.length - 2), risk: Math.min(100, risk), defanged: defang(raw) };
}

function analyzeMail(m) {
  const txt = `${m.subject}\n${m.body}`;
  const url = analyzeUrl(m.linkHref);
  const hits = [];
  let score = 0;
  for (const t of TACTICS) {
    const ms = [...txt.matchAll(t.re)];
    if (ms.length) {
      score += t.w;
      ms.forEach(x => hits.push({ tactic: t.name, tone: t.tone, phrase: x[0], desc: t.desc }));
    }
  }
  const replyMismatch = m.replyTo && m.replyTo !== m.from;
  const authFail = m.auth.spf !== 'PASS' || m.auth.dkim !== 'PASS' || m.auth.dmarc !== 'PASS';
  const senderGlyphs = findHomoglyphs(m.from);
  if (replyMismatch) score += 18;
  if (authFail) score += 20;
  if (senderGlyphs.length) score += 22;
  score = Math.min(100, Math.round(score * 0.56 + url.risk * 0.54));
  if (url.isInternal && !authFail && !replyMismatch) score = Math.min(score, 8);
  const anomalies = [];
  if (replyMismatch) anomalies.push('Reply-To mismatch');
  if (senderGlyphs.length) anomalies.push(`Sender homoglyph: ${senderGlyphs[0]}`);
  if (m.auth.spf !== 'PASS') anomalies.push(`SPF ${m.auth.spf}`);
  if (m.auth.dkim !== 'PASS') anomalies.push(`DKIM ${m.auth.dkim}`);
  if (m.auth.dmarc !== 'PASS') anomalies.push(`DMARC ${m.auth.dmarc}`);
  if (url.isIp) anomalies.push('Raw IP host');
  if (url.subDepth >= 2) anomalies.push(`Subdomain depth ${url.subDepth}`);
  if (RISKY_TLDS.has(url.tld) && !url.isInternal) anomalies.push(`High-risk TLD .${url.tld}`);
  if (url.dist <= 2 && !url.isInternal) anomalies.push(`Typosquat: ${url.brand} (dist ${url.dist})`);
  const verdict = score >= 60 ? 'CRITICAL' : score >= 28 ? 'SUSPICIOUS' : 'SAFE';
  const checklist = verdict === 'SAFE'
    ? ['No phishing or coercion signals detected.', 'Headers align with internal origin.', 'Safe to read normally.']
    : ['Do not click links or enter credentials directly.', 'Verify independently via the official app or phone line.', 'Detonate the URL in Sandbox to expose collector endpoints.', 'Report and quarantine the sender if unauthorized.'];
  return { score, verdict, hits, anomalies, url, replyMismatch, authFail, senderGlyphs, checklist };
}

function detectSecret(val) {
  const card = val.match(/\b(?:\d[ -]?){13,16}\b/);
  if (card && card[0].replace(/\D/g,'').length >= 13) return { kind: 'Card Number Pattern', raw: card[0] };
  const otp = val.match(/\b\d{6}\b/);
  if (otp) return { kind: '6-Digit OTP Code', raw: otp[0] };
  const pin = val.match(/\b(?:pin|cvv|code)\D{0,6}(\d{3,4})\b/i);
  if (pin) return { kind: 'PIN / CVV Pattern', raw: pin[1] };
  const pw = val.match(/(?:password|passcode)\s*[:=]?\s*(\S{4,})/i);
  if (pw) return { kind: 'Password Pattern', raw: pw[1] };
  return null;
}
