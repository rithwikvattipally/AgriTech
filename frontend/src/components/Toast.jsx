import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4500);
  }, []);

  const remove = (id) => setToasts(prev => prev.filter(t => t.id !== id));

  const ICONS = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };
  const COLORS = { success: "var(--primary)", error: "var(--red)", warning: "var(--accent)", info: "var(--blue)" };

  return (
    <ToastContext.Provider value={addToast}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className="toast">
            <span style={{ width:6, height:6, borderRadius:"50%", background:COLORS[t.type]||COLORS.info, flexShrink:0 }} />
            <span style={{ flex:1, fontSize:13, fontWeight:500, color:"var(--text)" }}>{ICONS[t.type]||"ℹ️"} {t.message}</span>
            <button onClick={() => remove(t.id)} style={{ background:"none", border:"none", fontSize:14, color:"var(--text-muted)", cursor:"pointer", padding:2 }}>✕</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// Hook for pages
export function useToast() {
  const ctx = useContext(ToastContext);
  // Fallback: if used outside provider, return a no-op
  return ctx || ((msg, type) => console.log(`[Toast-${type}] ${msg}`));
}

// Legacy support for old showToast calls
let legacyToastFn = null;
export function showToast(message, type = "info") {
  if (legacyToastFn) legacyToastFn(message, type);
}

export function LegacyToastBridge() {
  const toast = useToast();
  useEffect(() => { legacyToastFn = toast; return () => { legacyToastFn = null; }; }, [toast]);
  return null;
}

export default ToastProvider;
