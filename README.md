# TRACE — Active Phishing Shield & Autonomous Canary Sandbox

> **CONNEXION '26 — Real World Problem Solving (Stage 01: Preliminary Development Round)**\
> **Theme:** Cybersecurity and Digital Protection — *Area 1: AI-Powered Phishing Detection and Prevention*\
> **Team:** Vortex

**TRACE** is an active, explainable AI phishing defense workstation that moves beyond passive "paste text and get a score" checkers. It embeds real-time protection directly inside a high-contrast **Mail & Messages client**, intercepts credentials **mid-keystroke**, and lets users safely detonate suspicious links inside the **MIRAGE Autonomous AI Canary Sandbox**—backed by a live, context-aware **TRACE AI Copilot**.

---

## Team Vortex

| Role | Name |
| :--- | :--- |
| **Team Leader** | Oshadha Ekanayake |
| **Member 1** | Chamalsha Liyanage |
| **Member 2** | Pabasara Maluddeniya |
| **Member 3** | Saviru Samarakoon |

---

## Core Capabilities

* **Mail Shield (`X-Ray Language` & `Disguised Link Lens`)**\
  Highlights social-engineering tactics inline (urgency compression, fear/loss threats, authority spoofing, credential harvesting, financial lures), validates SPF/DKIM/DMARC alignment, detects Reply-To mismatches and Cyrillic/Greek homoglyphs, freezes risky links behind a **Quarantine Lockout Curtain**, and exposes true link destinations on hover.
* **Messages Shield (`Mid-Keystroke Credential Interceptor`)**\
  Monitors escalating SMS/DM scam threads with a live **Coercion Signal Oscilloscope** (`canvas`) and physically **locks Send mid-type** if the user enters a 6-digit OTP, PIN/CVV, card number, or password.
* **MIRAGE Active AI Canary Sandbox**\
  Renders suspicious URLs in an isolated mini-viewport. Clicking **Release AI Canary** deploys a decoy agent that autonomously types watermarked honeypot credentials into the fake form, traces redirect hops, captures the hidden exfiltration endpoint in the **Wiretap & Packet Trace** strip, and auto-quarantines the source email.
* **TRACE AI Copilot (Dual-Mode)**\
  Docked right-hand conversational analyst grounded in the currently open email, SMS thread, or Sandbox detonation. Runs **Live AI** (`Groq Cloud`, `Google Gemini`, or any OpenAI-compatible endpoint) or **Offline Grounded Copilot** with zero external dependencies.
* **Accessibility & Clarity Controls**\
  Native high-contrast Obsidian & Platinum palette, live text-size stepper (`A− / 100% / A+`), **High Contrast** toggle, resizable splitters, focus mode, and slide-over responsive drawers.
* **API Trace & Forensic Export**\
  Logs every local and live AI call (status, latency, tokens, raw payload) and exports a downloadable JSON **Forensic Brief**.

---

## Project Structure

Every source file is intentionally modular and kept strictly **under 500 lines**.

```text
trace/
├── index.html          # Application shell, views, Copilot rail, and modals
├── README.md           # Repository overview and setup instructions
├── PROJECT_DOCUMENTATION.md  # Official CONNEXION '26 Stage 01 documentation
├── css/
│   ├── base.css        # Design tokens, high-contrast theme, header, buttons
│   ├── layout.css      # Shell grid, list pane, splitters, responsive drawers
│   ├── shields.css     # Mail, Messages, Oscilloscope, Sandbox, Wiretap styles
│   └── panels.css      # AI Copilot rail, API Trace drawer, modals, breakpoints
└── js/
    ├── config.js       # Helpers, brand/TLD/homoglyph tables, presets, state
    ├── core.js         # Preferences, font/contrast scaling, API Trace, UI sync
    ├── forensics.js    # Levenshtein, entropy, URL/mail scoring, secret detector
    ├── copilot.js      # Context builder, offline & live AI chat engine
    ├── mail.js         # Mail Shield, Link Lens, Quarantine Curtain, Live Scan
    ├── messages.js     # Messages Shield, Mid-Keystroke Interceptor, oscilloscope
    ├── sandbox.js      # MIRAGE Canary automation & Wiretap packet trace
    └── app.js          # Queue list, modals, model fetcher, brief export, boot
```

---

## Quick Start (Zero Build Step)

TRACE uses pure HTML, CSS, and ordered classic JavaScript—no Node.js, bundler, or database installation is required.

1. **Clone or extract the repository:**

   ```bash
   git clone <your-github-repo-url>
   cd trace
   ```
2. **Launch the application:**
   * **Option A (Direct):** Double-click `index.html` to open it in any modern browser (Chrome, Edge, Firefox, Safari).
   * **Option B (Local Server — recommended for live APIs):** Open the folder in VS Code and click **Go Live** (Live Server extension), or run:

     ```bash
     npx serve .
     ```
3. **Optional — Enable Live AI Mode:**
   * Click the **`OFFLINE · HEURISTIC`** pill in the top header.
   * Select **Groq Cloud** (`openai/gpt-oss-safeguard-20b` scanner / `openai/gpt-oss-20b` Copilot), **Google Gemini** (`gemini-3.5-flash-lite`), or a **Custom OpenAI-Compatible** endpoint.
   * Paste your API key (kept **in memory only** by default), click **Test & Benchmark**, and click **Save & Apply**.

---

## License & Fair Play

Developed originally by **Team Vortex** for **CONNEXION '26 — Stage 01 (Preliminary Development Round)**. All preloaded phishing emails, domains, SMS threads, and canary credentials are synthetic demonstration artifacts.