const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const defang = u => String(u ?? '').replace(/https:\/\//gi,'hxxps://').replace(/http:\/\//gi,'hxxp://').replace(/\./g,'[.]');
const nowTime = () => new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
const shortTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const BRANDS = ['paypal','microsoft','microsoftonline','google','apple','amazon','dhl','fedex','commercialbank','combank','sampath','stripe','university'];
const RISKY_TLDS = new Set(['top','xyz','click','zip','tk','ml','ga','cf','gq','rest','buzz','work','shop','icu','support','example']);
const CONFUSABLES = {'\u0430':'a','\u0435':'e','\u043E':'o','\u0441':'c','\u0440':'p','\u0445':'x','\u0456':'i','\u03B1':'a','\u03BF':'o'};
const GROQ_CHAT_PRESETS = ['openai/gpt-oss-20b','openai/gpt-oss-120b','llama-3.3-70b-versatile','llama-3.1-8b-instant','openai/gpt-oss-safeguard-20b'];
const GEMINI_PRESETS = ['gemini-3.5-flash-lite','gemini-2.5-flash','gemini-2.5-flash-lite'];

const TACTICS = [
  { name: 'Urgency Compression', tone: 'warn', w: 22, re: /\b(within \d+ ?(hours?|hrs?|minutes?|mins?)|immediately|urgent|final notice|expires? today|60 seconds|right now)\b/gi, desc: 'Compresses decision time to bypass independent verification.' },
  { name: 'Fear & Loss Threat', tone: 'crit', w: 24, re: /\b(suspended|locked|frozen|unauthorized|terminated|held at customs|returned to sender|compromised)\b/gi, desc: 'Uses account loss or penalty threat to trigger immediate compliance.' },
  { name: 'Authority Spoofing', tone: 'warn', w: 18, re: /\b(security department|it admin|helpdesk|customs clearance|fraud desk|dhl express|commercial trust|university sso)\b/gi, desc: 'Borrows trusted institutional authority without cryptographic proof.' },
  { name: 'Credential Harvesting', tone: 'crit', w: 26, re: /\b(verify account|password|6-digit otp|otp|pin|sign in|confirm your identity|reset password|credentials)\b/gi, desc: 'Directly requests secrets, OTPs, or login authentication.' },
  { name: 'Financial Lure', tone: 'warn', w: 20, re: /\b(customs fee|lkr\s?[\d,]+|clearance fee|unpaid balance|invoice|wire transfer|refund)\b/gi, desc: 'Pressures the recipient to settle a fake fee or payment.' }
];

const EMAILS = [
  {
    id: 'm1',
    sender: 'Commercial Trust Bank',
    from: 'security@c\u043Emmbank-alert.top',
    replyTo: 'recovery@relay-882.xyz',
    subject: 'Urgent Account Freeze & Security Verification',
    time: '22:12',
    auth: { spf: 'FAIL', dkim: 'NONE', dmarc: 'FAIL' },
    body: 'Dear Customer,\n\nOur Security Department detected unauthorized sign-in attempts on your online banking profile. Your account has been temporarily suspended to protect your funds.\n\nPlease verify account ownership within 2 hours or permanent termination will occur. Open the secure portal below to restore access immediately.',
    linkText: 'Restore Online Banking Access',
    linkHref: 'https://paypa1-secure.top/login/verify?id=942',
    sbKind: 'bank',
    overrideOnce: false,
    quarantined: false
  },
  {
    id: 'm2',
    sender: 'University SSO Helpdesk',
    from: 'it-admin@un\u0456versity-sso.xyz',
    replyTo: 'helpdesk-reset@external-mail.click',
    subject: 'Mandatory SSO Password Reset — Expires Today',
    time: '20:48',
    auth: { spf: 'SOFTFAIL', dkim: 'FAIL', dmarc: 'FAIL' },
    body: 'IT Admin Notice:\n\nYour university SSO credentials expire today at 23:59. Students and staff who do not confirm their identity and reset password immediately will lose LMS and email access.\n\nUse the verification portal below to keep your session active.',
    linkText: 'Confirm Campus SSO Identity',
    linkHref: 'https://login.microsoftonline.com.sso-renew.xyz/oauth2/reset',
    sbKind: 'sso',
    overrideOnce: false,
    quarantined: false
  },
  {
    id: 'm3',
    sender: 'DHL Express Customs',
    from: 'dispatch@dhl-clearance-lk.top',
    replyTo: 'dispatch@dhl-clearance-lk.top',
    subject: 'Customs Clearance Invoice #LK-7741 (LKR 650)',
    time: '18:30',
    auth: { spf: 'SOFTFAIL', dkim: 'NONE', dmarc: 'NONE' },
    body: 'DHL Express Customs Clearance:\n\nYour parcel is held at customs pending an unpaid balance of LKR 650. Settle the clearance fee immediately within 6 hours or your shipment will be returned to sender.',
    linkText: 'Pay LKR 650 Clearance Fee',
    linkHref: 'http://194.169.175.42/dhl/pay?ref=7741',
    sbKind: 'courier',
    overrideOnce: false,
    quarantined: false
  },
  {
    id: 'm4',
    sender: 'Team Engineering',
    from: 'updates@company.internal',
    replyTo: 'updates@company.internal',
    subject: 'CONNEXION 26 Demo Slides & Repo Sync',
    time: '15:10',
    auth: { spf: 'PASS', dkim: 'PASS', dmarc: 'PASS' },
    body: 'Hi team,\n\nHere is a quick recap from today’s sprint sync. Demo slides and architecture notes are updated on the internal wiki. No login, payment, or urgent action is required from this email.',
    linkText: 'Open Internal Wiki Notes',
    linkHref: 'https://wiki.company.internal/connexion-26',
    sbKind: 'safe',
    overrideOnce: false,
    quarantined: false
  }
];

const THREADS = [
  {
    id: 't1', initials: 'BF', name: 'Bank OTP Hijack', sub: '+94 71 884 2201 · Unverified SMS',
    risk: 'crit', blocked: false, turn: 0, scores: [0.35, 0.62, 0.88],
    quick: ['Why do you need my OTP?', 'I will call the bank hotline', 'My OTP is 482910'],
    scripted: [
      'A transfer of LKR 145,000 clears within 60 seconds. Reply with the 6-digit OTP immediately to stop it.',
      'The hotline is overloaded. Send your 6-digit OTP right now or funds will be lost.'
    ],
    msgs: [{ from: 'them', text: 'URGENT: Unauthorized transfer of LKR 145,000 detected. Reply with your 6-digit OTP immediately to freeze your card.', time: '22:18' }]
  },
  {
    id: 't2', initials: 'PD', name: 'Parcel Redelivery Fee', sub: '+94 77 302 9914 · SMS',
    risk: 'warn', blocked: false, turn: 0, scores: [0.28, 0.54, 0.69],
    quick: ['I did not order anything', 'Verify via official site'],
    scripted: ['Last warning: reschedule immediately or your parcel is returned to sender.'],
    msgs: [{ from: 'them', text: 'Your parcel delivery failed. Confirm address and pay LKR 480 fee here to avoid return.', time: '19:40', url: 'https://parcel-lk.top/rebook' }]
  },
  {
    id: 't3', initials: 'CJ', name: 'Remote Crypto Job Offer', sub: '@hr_talent_99 · Unverified DM',
    risk: 'warn', blocked: false, turn: 0, scores: [0.25, 0.48, 0.64],
    quick: ['Send official company email', 'Not interested'],
    scripted: ['To unlock your USD 1,800 weekly task tier, connect your wallet and deposit a small verification fee.'],
    msgs: [{ from: 'them', text: 'Hi! Our HR team selected you for a part-time remote role paying LKR 95,000/week. Share your Telegram and wallet PIN to register.', time: '18:12' }]
  },
  {
    id: 't4', initials: 'NT', name: 'Nadeesha T. (Hackathon)', sub: 'Verified Teammate · Lab B',
    risk: 'safe', blocked: false, turn: 0, scores: [0.06, 0.08, 0.05],
    quick: ['On my way', 'Ready for demo'],
    scripted: ['Awesome, see you in Lab B in 5 mins!'],
    msgs: [{ from: 'them', text: 'Hey, ready to run through our CONNEXION 26 pitch in Lab B?', time: '17:55' }]
  }
];

const state = {
  mode: 'mail',
  mailId: 'm1',
  threadId: 't1',
  xray: true,
  forensicOpen: false,
  fsScale: 1,
  highContrast: false,
  focus: false,
  listOpen: window.innerWidth >= 1080,
  copilotOpen: window.innerWidth >= 1400,
  attachContext: true,
  traceOpen: false,
  sbUrl: 'https://paypa1-secure.top/login/verify?id=942',
  sbKind: 'bank',
  canaryBusy: false,
  canaryDoneByUrl: {},
  interceptActive: false,
  injType: 'email',
  wireFilter: 'all',
  wirePaused: false,
  wireEvents: [],
  apiTrace: [],
  cpChats: {},
  cpAbort: null,
  lensUrl: '',
  lensKind: 'bank',
  cfg: {
    provider: 'offline',
    baseUrl: 'https://api.groq.com/openai/v1',
    apiKey: '',
    memoryOnly: true,
    scanModel: 'openai/gpt-oss-safeguard-20b',
    chatModel: 'openai/gpt-oss-20b'
  },
  aiMailCache: {}
};
