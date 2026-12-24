# KeyGuard — Cryptographic Password & Breach Audit Engine

A full-stack credential security and audit web application built with **FastAPI** and **React**.

## Key Features
- **CSPRNG Password Generator (`secrets`)**: Hardware-backed cryptographic randomness with customizable length, character sets, and ambiguous character filtering (`0, O, I, l, 1`).
- **Diceware Passphrase Generator**: Generates memorable, high-entropy multi-word passphrases with custom separators and optional number/capitalization enhancements.
- **Shannon Entropy & `zxcvbn` Strength Engine**: Calculates bit entropy, detects dictionary words or keyboard patterns, and estimates offline/online brute-force crack times.
- **Zero-Knowledge Breach Audit (`k-Anonymity`)**: Uses SHA-1 prefix matching against the Have I Been Pwned (HIBP) Pwned Passwords API without transmitting plaintext passwords.
- **Full-Screen Animated Cyber UI**: Full-viewport fluid layout with an interactive HTML5 node-network canvas, ambient orbs, cyber-decrypt text scramble animations, dark/light theme toggle, and a 30-second auto-clearing clipboard copy button.

## Quick Start (Windows `cmd`)

### 1. Start the FastAPI Backend
```cmd
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Start the React Frontend (in a new terminal)
```cmd
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
