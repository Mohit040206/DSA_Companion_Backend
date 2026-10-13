import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react';

const ToastContext = createContext();

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success', duration = 4800) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      <div className="toast-stack">
        {toasts.map(toast => (
          <div key={toast.id} className="toast show" style={{ cursor: 'pointer' }} onClick={() => dismissToast(toast.id)}>
            {toast.type === 'success' && <CheckCircle2 size={16} />}
            {toast.type === 'info' && <Info size={16} style={{ color: 'var(--accent)' }} />}
            {toast.type === 'warning' && <AlertTriangle size={16} style={{ color: 'var(--warning)' }} />}
            {toast.type === 'error' && <XCircle size={16} style={{ color: 'var(--danger)' }} />}
            <span style={{ flex: 1 }}>{toast.message}</span>
            <X size={14} style={{ opacity: 0.7, cursor: 'pointer', marginLeft: 8 }} onClick={(e) => { e.stopPropagation(); dismissToast(toast.id); }} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
