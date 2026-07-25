import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2, Pencil } from "lucide-react";

export default function TopBar({ icon, title, onTitleChange, onBack, status, children }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const inputRef = useRef(null);

  useEffect(() => setDraft(title), [title]);
  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  function commit() {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed && trimmed !== title) onTitleChange?.(trimmed);
    else setDraft(title);
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 20px",
        borderBottom: "1px solid var(--border)",
        background: "var(--bg-elevated)",
        flexShrink: 0,
      }}
    >
      <button className="btn-icon" onClick={onBack} aria-label="Back to shelf">
        <ArrowLeft size={18} />
      </button>

      {icon}

      {editing ? (
        <input
          ref={inputRef}
          className="input"
          style={{ width: 260, fontWeight: 700, fontSize: 15, padding: "6px 10px" }}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
        />
      ) : (
        <button
          onClick={() => setEditing(true)}
          className="btn-ghost"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            border: "none",
            background: "transparent",
            fontWeight: 700,
            fontSize: 15,
            cursor: "pointer",
            padding: "6px 10px",
            borderRadius: "var(--radius-sm)",
          }}
        >
          {title}
          <Pencil size={12} color="var(--text-faint)" />
        </button>
      )}

      <StatusPill status={status} />

      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>{children}</div>
    </div>
  );
}

function StatusPill({ status }) {
  if (!status) return null;
  if (status === "saving")
    return (
      <span className="pill" style={{ background: "var(--surface-muted)", color: "var(--text-muted)" }}>
        <Loader2 size={12} className="spin" /> Saving…
      </span>
    );
  if (status === "saved")
    return (
      <span className="pill" style={{ background: "#e6f9f2", color: "#1f9d76" }}>
        <Check size={12} /> Saved
      </span>
    );
  if (status === "error")
    return (
      <span className="pill" style={{ background: "var(--red-soft)", color: "var(--red)" }}>
        Couldn't save
      </span>
    );
  return null;
}
