import React, { useState, useEffect, useRef } from "react";
import {
  Shield,
  RefreshCw,
  Copy,
  Check,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Lock,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
} from "lucide-react";
import { PRESETS, Chars, Meter, History, useShortcuts, spotlight } from "./extras.jsx";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/(api)?\/*$/, "") + "/api";
const SCORE_COLORS = ["#ef4444", "#f97316", "#f59e0b", "#3b82f6", "#10b981"];
const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*";

function CyberCanvas({ lightMode }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const nodes = Array.from({ length: 48 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.65,
      vy: (Math.random() - 0.5) * 0.65,
      r: Math.random() * 2 + 1.2,
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const dotColor = lightMode ? "rgba(37, 99, 235, 0.35)" : "rgba(59, 130, 246, 0.5)";
      const lineRGB = lightMode ? "37, 99, 235" : "59, 130, 246";

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > canvas.width) a.vx *= -1;
        if (a.y < 0 || a.y > canvas.height) a.vy *= -1;

        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = dotColor;
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 155) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${lineRGB}, ${(1 - dist / 155) * 0.22})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      animId = requestAnimationFrame(render);
    };

    render();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [lightMode]);

  return <canvas ref={canvasRef} className="bg-canvas" />;
}

export default function App() {
  const [lightMode, setLightMode] = useState(false);
  const [mode, setMode] = useState("password");

  const [length, setLength] = useState(16);
  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useDigits, setUseDigits] = useState(true);
  const [useSymbols, setUseSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);

  const [wordCount, setWordCount] = useState(5);
  const [separator, setSeparator] = useState("-");
  const [capitalize, setCapitalize] = useState(true);
  const [includeNumber, setIncludeNumber] = useState(true);

  const [generated, setGenerated] = useState("");
  const [displayCredential, setDisplayCredential] = useState("");
  const [isSpinning, setIsSpinning] = useState(false);
  const [auditInput, setAuditInput] = useState("");
  const [showAuditText, setShowAuditText] = useState(false);
  const [copiedTimer, setCopiedTimer] = useState(0);
  const [auditResult, setAuditResult] = useState(null);
  const [breachResult, setBreachResult] = useState(null);
  const [loadingBreach, setLoadingBreach] = useState(false);

  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [genBits, setGenBits] = useState(0);
  const request = useRef(0);

  useEffect(() => {
    document.body.classList.toggle("light", lightMode);
  }, [lightMode]);

  useEffect(() => {
    if (!generated) return;
    let frame = 0;
    const totalFrames = 14;
    const timer = setInterval(() => {
      frame++;
      if (frame >= totalFrames) {
        setDisplayCredential(generated);
        clearInterval(timer);
        return;
      }
      const progress = frame / totalFrames;
      const revealedCount = Math.floor(generated.length * progress);
      const scrambled = generated
        .split("")
        .map((ch, idx) =>
          idx < revealedCount
            ? ch
            : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]
        )
        .join("");
      setDisplayCredential(scrambled);
    }, 28);

    return () => clearInterval(timer);
  }, [generated]);

  useEffect(() => {
    if (copiedTimer <= 0) return;
    const interval = setInterval(() => {
      setCopiedTimer((prev) => {
        if (prev <= 1) {
          navigator.clipboard?.writeText("").catch(() => {});
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [copiedTimer]);

  const handleGenerate = async () => {
    const id = ++request.current;
    setError("");
    setIsSpinning(true);
    setTimeout(() => setIsSpinning(false), 450);

    try {
      const endpoint =
        mode === "password" ? "/generate/password" : "/generate/passphrase";
      const payload =
        mode === "password"
          ? {
              length,
              use_upper: useUpper,
              use_lower: useLower,
              use_digits: useDigits,
              use_symbols: useSymbols,
              exclude_ambiguous: excludeAmbiguous,
            }
          : {
              word_count: wordCount,
              separator,
              capitalize,
              include_number: includeNumber,
            };

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (id !== request.current) return;
      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "Check your settings and try again.");
      } else {
        const bits = mode === "password"
          ? length * Math.log2(data.pool_size)
          : wordCount * Math.log2(data.pool_size) + (includeNumber ? Math.log2(90 * wordCount) : 0);
        setGenBits(Math.round(bits * 10) / 10);
        setHistory((h) => [data.credential, ...h].slice(0, 8));
        setGenerated(data.credential);
        setAuditInput(data.credential);
      }
    } catch (err) {
      setError("Can’t reach the API. Start the backend on port 8000, then generate again.");
    }
  };

  useEffect(() => {
    handleGenerate();
  }, [mode]);

  useEffect(() => {
    let stale = false;
    setBreachResult(null);
    const timer = setTimeout(async () => {
      if (!auditInput) {
        setAuditResult(null);
        setBreachResult(null);
        return;
      }
      setLoadingBreach(true);
      try {
        const res = await fetch(`${API_BASE}/audit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: auditInput, check_breach: true }),
        });
        const data = await res.json();
        if (res.ok && !stale) {
          setAuditResult(data.strength);
          setBreachResult(data.breach);
        }
      } catch (err) {
        console.error("Audit error:", err);
      } finally {
        setLoadingBreach(false);
      }
    }, 350);

    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [auditInput]);

  const copyToClipboard = async (value = generated) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedTimer(30);
    } catch {
      setError("Copy was blocked by the browser.");
    }
  };

  useShortcuts({ g: handleGenerate, c: () => copyToClipboard() });

  const score = auditResult?.score ?? 0;
  const meterColor = SCORE_COLORS[score] || SCORE_COLORS[0];

  return (
    <>
      <CyberCanvas lightMode={lightMode} />
      <div className="ambient-orb orb-1" />
      <div className="ambient-orb orb-2" />

      <div className="app-shell" onPointerMove={spotlight}>
        <header className="header">
          <div className="brand">
            <div className="brand-icon">
              <Shield size={26} />
            </div>
            <div>
              <h1>KeyGuard</h1>
              <p>CSPRNG Credential Generator & Zero-Knowledge Breach Auditor</p>
            </div>
          </div>
          <button className="theme-btn" onClick={() => setLightMode(!lightMode)}>
            {lightMode ? <Moon size={16} /> : <Sun size={16} />}
            {lightMode ? "Dark Mode" : "Light Mode"}
          </button>
        </header>

        <main className="grid">
          <section className="card">
            <div>
              <div className="card-title">
                <KeyRound size={19} />
                Cryptographic Generator
              </div>

              <div className="tabs">
                <button
                  className={`tab ${mode === "password" ? "active" : ""}`}
                  onClick={() => setMode("password")}
                >
                  CSPRNG Password
                </button>
                <button
                  className={`tab ${mode === "passphrase" ? "active" : ""}`}
                  onClick={() => setMode("passphrase")}
                >
                  Diceware Passphrase
                </button>
              </div>

              <div className="output-box">
                <span className="credential-text">
                  {displayCredential ? <Chars text={displayCredential} /> : "Click Generate"}
                </span>
                <div className="icon-actions">
                  <button className="icon-btn" onClick={handleGenerate} title="Regenerate">
                    <RefreshCw size={16} className={isSpinning ? "spin-once" : ""} />
                  </button>
                  <button className="icon-btn" onClick={() => copyToClipboard()} title="Copy">
                    {copiedTimer > 0 ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                </div>
              </div>

              {copiedTimer > 0 && (
                <div className="clipboard-banner">
                  Copied! Clipboard will auto-clear in {copiedTimer}s for security.
                </div>
              )}

              {error && <div className="alert-box alert-danger" role="alert">{error}</div>}

              {mode === "password" && (
                <div className="presets">
                  {Object.entries(PRESETS).map(([name, n]) => (
                    <button key={name} aria-pressed={length === n} onClick={() => setLength(n)}>{name} · {n}</button>
                  ))}
                </div>
              )}

              {mode === "password" ? (
                <>
                  <div className="control-group">
                    <div className="control-header">
                      <span>Password Length</span>
                      <span>{length} characters</span>
                    </div>
                    <input
                      type="range"
                      min="8"
                      max="64"
                      value={length}
                      onChange={(e) => setLength(Number(e.target.value))}
                    />
                  </div>

                  <div className="checkbox-grid">
                    <label className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={useUpper}
                        onChange={(e) => setUseUpper(e.target.checked)}
                      />
                      Uppercase (A-Z)
                    </label>
                    <label className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={useLower}
                        onChange={(e) => setUseLower(e.target.checked)}
                      />
                      Lowercase (a-z)
                    </label>
                    <label className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={useDigits}
                        onChange={(e) => setUseDigits(e.target.checked)}
                      />
                      Digits (0-9)
                    </label>
                    <label className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={useSymbols}
                        onChange={(e) => setUseSymbols(e.target.checked)}
                      />
                      Symbols (!@#$)
                    </label>
                    <label className="checkbox-item" style={{ gridColumn: "1 / -1" }}>
                      <input
                        type="checkbox"
                        checked={excludeAmbiguous}
                        onChange={(e) => setExcludeAmbiguous(e.target.checked)}
                      />
                      Exclude Ambiguous (0, O, I, l, 1)
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <div className="control-group">
                    <div className="control-header">
                      <span>Word Count</span>
                      <span>{wordCount} words</span>
                    </div>
                    <input
                      type="range"
                      min="3"
                      max="10"
                      value={wordCount}
                      onChange={(e) => setWordCount(Number(e.target.value))}
                    />
                  </div>

                  <div className="checkbox-grid">
                    <label className="checkbox-item">
                      <span>Separator:</span>
                      <select
                        value={separator}
                        onChange={(e) => setSeparator(e.target.value)}
                        style={{
                          background: "transparent",
                          color: "inherit",
                          border: "none",
                          fontWeight: 600,
                        }}
                      >
                        <option value="-">Hyphen (-)</option>
                        <option value=".">Dot (.)</option>
                        <option value="_">Underscore (_)</option>
                      </select>
                    </label>
                    <label className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={capitalize}
                        onChange={(e) => setCapitalize(e.target.checked)}
                      />
                      Capitalize Words
                    </label>
                    <label className="checkbox-item" style={{ gridColumn: "1 / -1" }}>
                      <input
                        type="checkbox"
                        checked={includeNumber}
                        onChange={(e) => setIncludeNumber(e.target.checked)}
                      />
                      Append Random Number
                    </label>
                  </div>
                </>
              )}
            </div>

            <button className="primary-btn" onClick={handleGenerate}>
              <RefreshCw size={16} className={isSpinning ? "spin-once" : ""} />
              Generate New Credential
            </button>
          </section>

          <section className="card">
            <div>
              <div className="card-title">
                <Lock size={19} />
                Live Security & Breach Audit
              </div>

              <div className="audit-input-wrap">
                <input
                  className="audit-input"
                  type={showAuditText ? "text" : "password"}
                  placeholder="Type or generate a password to audit..."
                  value={auditInput}
                  onChange={(e) => setAuditInput(e.target.value)}
                />
                <button
                  className="eye-btn"
                  onClick={() => setShowAuditText(!showAuditText)}
                  type="button"
                >
                  {showAuditText ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {auditResult && (
                <>
                  <div className="control-header">
                    <span style={{ color: meterColor, fontWeight: 700 }}>
                      {auditResult.label}
                    </span>
                    <span>{auditInput === generated ? genBits : auditResult.entropy_bits} bits of entropy</span>
                  </div>

                  <Meter score={score} color={meterColor} />

                  <div className="metrics-grid">
                    <div className="metric-box">
                      <div className="metric-label">Offline Crack Time</div>
                      <div className="metric-val">{auditResult.crack_time_offline}</div>
                    </div>
                    <div className="metric-box">
                      <div className="metric-label">Online Crack Time</div>
                      <div className="metric-val">{auditResult.crack_time_online}</div>
                    </div>
                  </div>

                  {auditResult.warning && (
                    <div className="alert-box alert-danger">
                      <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                      <span>{auditResult.warning}</span>
                    </div>
                  )}

                  {loadingBreach ? (
                    <div className="alert-box alert-neutral">
                      Checking HIBP k-Anonymity breach database...
                    </div>
                  ) : breachResult?.checked ? (
                    breachResult.breached ? (
                      <div className="alert-box alert-danger">
                        <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                        <div>
                          <strong>Exposed in Data Breaches!</strong> Seen{" "}
                          {breachResult.count.toLocaleString()} times in leaked datasets.
                        </div>
                      </div>
                    ) : (
                      <div className="alert-box alert-safe">
                        <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                        <div>
                          <strong>Zero Breaches Found</strong> (Verified via SHA-1 prefix{" "}
                          <code>{breachResult.prefix_sent}</code> k-Anonymity)
                        </div>
                      </div>
                    )
                  ) : null}
                </>
              )}
            </div>

            <div className="alert-box alert-neutral" style={{ marginTop: "1.25rem" }}>
              <Shield size={16} style={{ flexShrink: 0 }} />
              <span>
                <strong>Zero-Logging Architecture:</strong> Passwords are never stored or logged.
                Only the first 5 characters of a SHA-1 hash are sent for breach checks.
              </span>
            </div>
          </section>
        </main>

        <History items={history} onCopy={copyToClipboard} onClear={() => setHistory([])} />
        <p className="hint">Press G to generate and C to copy. After changing settings, generate again.</p>

        <footer className="footer">
          Made by Jahnvi Srivastava • Built with FastAPI, Python secrets, zxcvbn & React
        </footer>
      </div>
    </>
  );
}
