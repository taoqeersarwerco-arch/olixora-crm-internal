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
        <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-3 sm:p-4">
          <div className="modal-backdrop animate-backdrop-fade backdrop-blur-md" onClick={closeAlert} />
          <div className="modal-panel animate-modal-sheet sm:animate-modal-desktop w-full max-w-sm safe-bottom">
            <div className="p-5 sm:p-6">
              <div className="flex gap-3.5 sm:gap-4 items-start">
                <div className="shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shadow-sm bg-[#FFEBE7] border border-[#FF6F59]/30">
                  {alertConfig.type === 'error' ? <AlertCircle size={21} strokeWidth={2.2} /> :
                   alertConfig.type === 'success' ? <CheckCircle size={21} strokeWidth={2.2} /> :
                   <Info size={21} strokeWidth={2.2} />}
                </div>
                <div className="flex-1 min-w-0 mt-0.5">
                  <h3 className="font-bold text-[#163E2B] text-base tracking-tight mb-1">{alertConfig.title}</h3>
                  <p className="text-[#5C584F] text-sm leading-relaxed break-words">{alertConfig.message}</p>
                </div>
              </div>
            </div>
            <div className="bg-[#F5EFE4] px-5 sm:px-6 py-3 flex justify-end border-t border-[#E2D9C8]">
              <button onClick={closeAlert} className="icon-btn-primary w-full sm:w-auto justify-center !px-6">
                OK
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Confirm Modal */}
      {confirmConfig && createPortal(
        <div className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-3 sm:p-4">
          <div className="modal-backdrop animate-backdrop-fade backdrop-blur-md" onClick={confirmConfig.onCancel} />
          <div className="modal-panel animate-modal-sheet sm:animate-modal-desktop w-full max-w-md safe-bottom">
            <div className="p-5 sm:p-6">
              <div className="flex gap-3.5 sm:gap-4 items-start">
                <div className="shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shadow-sm bg-[#FFEBE7] border border-[#FF6F59]/30">
                  {confirmConfig.danger ? <AlertTriangle size={22} strokeWidth={2.2} /> : <Info size={22} strokeWidth={2.2} />}
                </div>
                <div className="flex-1 min-w-0 mt-0.5">
                  <h3 className="font-bold text-[#163E2B] text-lg tracking-tight mb-1.5">{confirmConfig.title}</h3>
                  <p className="text-[#5C584F] text-sm leading-relaxed break-words">{confirmConfig.message}</p>
                </div>
              </div>
            </div>
            <div className="bg-[#F5EFE4] px-5 sm:px-6 py-3.5 flex flex-col-reverse sm:flex-row justify-end gap-2.5 border-t border-[#E2D9C8]">
              <button onClick={confirmConfig.onCancel} className="icon-btn-secondary w-full sm:w-auto justify-center">
                Cancel
              </button>
              <button 
                onClick={confirmConfig.onConfirm} 
                className={`w-full sm:w-auto justify-center ${confirmConfig.danger ? 'btn-danger' : 'icon-btn-primary'}`}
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
