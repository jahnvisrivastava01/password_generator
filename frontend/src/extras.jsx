import React, { useState, useEffect } from "react";
import { Copy, Trash2, Eye, EyeOff } from "lucide-react";

export const PRESETS = { Everyday: 16, Strong: 24, Maximum: 48 };

export const Chars = ({ text }) =>
  [...text].map((c, i) => (
    <span key={i} className={/\d/.test(c) ? "c-num" : /[^a-z]/i.test(c) ? "c-sym" : ""}>{c}</span>
  ));

export const Meter = ({ score, color }) => (
  <div className="segments" role="meter" aria-label="Strength" aria-valuemin={0} aria-valuemax={4} aria-valuenow={score}>
    {[0, 1, 2, 3, 4].map((i) => (
      <i key={i} style={i <= score ? { background: color, transitionDelay: `${i * 70}ms` } : undefined} />
    ))}
  </div>
);

export function History({ items, onCopy, onClear }) {
  const [show, setShow] = useState(false);
  if (!items.length) return null;
  return (
    <section className="card history">
      <div className="history-head">
        <h2>This session</h2>
        <button className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? "Hide all" : "Show all"}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
        <button className="icon-btn" onClick={onClear} aria-label="Clear history"><Trash2 size={16} /></button>
      </div>
      <p>Kept in memory only. Closing or reloading the page erases it.</p>
      <ul>
        {items.map((v) => (
          <li key={v}>
            <code>{show ? v : "•".repeat(Math.min(v.length, 24))}</code>
            <button className="icon-btn" onClick={() => onCopy(v)} aria-label="Copy"><Copy size={14} /></button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function useShortcuts(map) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, select, textarea")) return;
      map[e.key.toLowerCase()]?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
}

export const spotlight = (e) => {
  const card = e.target.closest(".card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--x", `${e.clientX - r.left}px`);
  card.style.setProperty("--y", `${e.clientY - r.top}px`);
};
