Live Link - `https://chm-liyanage.github.io/mgc-realworld/`

NOTE : API Keys wasnt inbuilt into the project itself, so you have to manually add API Keys because pushing API key into public github repo exposes it to automated scrapers within seconds and triggers secret-scanning alerts

# TRACE — Active Phishing Shield & Autonomous Canary Sandbox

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

## Adding API Keys

**You can add your own api keys ( groq api, gemini api, etc.. ) 

## AI Usage

**Used AI to make the readme fie and the project documentation**
