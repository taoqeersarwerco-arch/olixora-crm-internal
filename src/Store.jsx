import React, { createContext, useContext, useState, useCallback } from 'react';
import { AlertCircle, CheckCircle, Info, X, AlertTriangle } from 'lucide-react';
import { createPortal } from 'react-dom';

const DialogContext = createContext();

export function CRMProvider({ children }) {
  const [alertConfig, setAlertConfig] = useState(null);
  const [confirmConfig, setConfirmConfig] = useState(null);

  const showAlert = useCallback((title, message, type = 'info') => {
    setAlertConfig({ title, message, type });
  }, []);

  const showConfirm = useCallback((title, message, confirmText = 'Confirm', danger = false) => {
    return new Promise((resolve) => {
      setConfirmConfig({
        title,
        message,
        confirmText,
        danger,
        onConfirm: () => {
          setConfirmConfig(null);
          resolve(true);
        },
        onCancel: () => {
          setConfirmConfig(null);
          resolve(false);
        }
      });
    });
  }, []);

  const closeAlert = () => setAlertConfig(null);

  return (
    <DialogContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      
      {/* Alert Modal */}
      {alertConfig && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm transition-opacity" onClick={closeAlert} />
          <div className="relative bg-surface rounded-2xl shadow-2xl border border-border w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex gap-4 items-start">
                <div className={`shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                  alertConfig.type === 'error' ? 'bg-danger/10 text-danger' : 
                  alertConfig.type === 'success' ? 'bg-success/10 text-success' : 
                  'bg-accent/10 text-accent'
                }`}>
                  {alertConfig.type === 'error' ? <AlertCircle size={24} /> :
                   alertConfig.type === 'success' ? <CheckCircle size={24} /> :
                   <Info size={24} />}
                </div>
                <div className="flex-1 mt-1">
                  <h3 className="font-bold text-ink text-lg mb-1">{alertConfig.title}</h3>
                  <p className="text-ink-soft text-sm leading-relaxed">{alertConfig.message}</p>
                </div>
              </div>
            </div>
            <div className="bg-surface-alt p-4 flex justify-end border-t border-border">
              <button onClick={closeAlert} className="btn-primary px-6 shadow-btn">
                OK
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Confirm Modal */}
      {confirmConfig && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm transition-opacity" onClick={confirmConfig.onCancel} />
          <div className="relative bg-surface rounded-2xl shadow-2xl border border-border w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6">
              <div className="flex gap-4 items-start">
                <div className={`shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                  confirmConfig.danger ? 'bg-danger/10 text-danger' : 'bg-accent/10 text-accent'
                }`}>
                  {confirmConfig.danger ? <AlertTriangle size={24} /> : <Info size={24} />}
                </div>
                <div className="flex-1 mt-1">
                  <h3 className="font-bold text-ink text-xl mb-2">{confirmConfig.title}</h3>
                  <p className="text-ink-soft text-base leading-relaxed">{confirmConfig.message}</p>
                </div>
              </div>
            </div>
            <div className="bg-surface-alt p-4 flex justify-end gap-3 border-t border-border">
              <button onClick={confirmConfig.onCancel} className="btn-ghost hover:bg-border/50">
                Cancel
              </button>
              <button onClick={confirmConfig.onConfirm} className={`px-6 shadow-btn ${confirmConfig.danger ? 'btn-danger' : 'btn-primary'}`}>
                {confirmConfig.confirmText}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  return useContext(DialogContext);
}
