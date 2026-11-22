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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="modal-backdrop animate-backdrop-fade backdrop-blur-md" onClick={closeAlert} />
          <div className="modal-panel animate-modal-desktop w-full max-w-sm">
            <div className="p-6">
              <div className="flex gap-4 items-start">
                <div className={`shrink-0 w-11 h-11 rounded-2xl flex items-center justify-center shadow-sm ${
                  alertConfig.type === 'error' ? 'bg-red-50 text-danger border border-red-200/60' : 
                  alertConfig.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/60' : 
                  'bg-blue-50 text-accent border border-blue-200/60'
                }`}>
                  {alertConfig.type === 'error' ? <AlertCircle size={22} strokeWidth={2.2} /> :
                   alertConfig.type === 'success' ? <CheckCircle size={22} strokeWidth={2.2} /> :
                   <Info size={22} strokeWidth={2.2} />}
                </div>
                <div className="flex-1 mt-0.5">
                  <h3 className="font-bold text-ink text-base tracking-tight mb-1">{alertConfig.title}</h3>
                  <p className="text-ink-soft text-sm leading-relaxed">{alertConfig.message}</p>
                </div>
              </div>
            </div>
            <div className="bg-surface-alt/70 px-6 py-3.5 flex justify-end border-t border-border">
              <button onClick={closeAlert} className="btn-primary !px-5 !py-2 text-xs uppercase tracking-wider">
                OK
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Confirm Modal */}
      {confirmConfig && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="modal-backdrop animate-backdrop-fade backdrop-blur-md" onClick={confirmConfig.onCancel} />
          <div className="modal-panel animate-modal-desktop w-full max-w-md">
            <div className="p-6">
              <div className="flex gap-4 items-start">
                <div className={`shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${
                  confirmConfig.danger ? 'bg-red-50 text-danger border border-red-200/60' : 'bg-blue-50 text-accent border border-blue-200/60'
                }`}>
                  {confirmConfig.danger ? <AlertTriangle size={24} strokeWidth={2.2} /> : <Info size={24} strokeWidth={2.2} />}
                </div>
                <div className="flex-1 mt-0.5">
                  <h3 className="font-bold text-ink text-lg tracking-tight mb-1.5">{confirmConfig.title}</h3>
                  <p className="text-ink-soft text-sm leading-relaxed">{confirmConfig.message}</p>
                </div>
              </div>
            </div>
            <div className="bg-surface-alt/70 px-6 py-3.5 flex justify-end gap-2.5 border-t border-border">
              <button onClick={confirmConfig.onCancel} className="btn-secondary !px-4 !py-2 text-xs">
                Cancel
              </button>
              <button 
                onClick={confirmConfig.onConfirm} 
                className={`!px-5 !py-2 text-xs ${confirmConfig.danger ? 'btn-danger' : 'btn-primary'}`}
              >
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
