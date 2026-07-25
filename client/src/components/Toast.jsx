import React, { useEffect } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";

export default function Toast({ toast, onDone }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, [toast, onDone]);

  if (!toast) return null;
  const isError = toast.type === "error";

  return (
    <div className="toast fade-in">
      {isError ? <AlertCircle size={16} color="#ff8080" /> : <CheckCircle2 size={16} color="#6ce7a9" />}
      {toast.message}
    </div>
  );
}
