import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@astryxdesign/core/Button';
import {
  CheckCircle2,
  AlertCircle,
  Send,
  ExternalLink,
  X,
  Mail,
  Loader2,
} from 'lucide-react';

/**
 * Centered dispatch progress & completion popup for Hostinger SMTP
 * email sharing (single voucher dispatch & batch campaign broadcasts).
 * Uses 60fps requestAnimationFrame interpolation so percentage, radial ring,
 * and progress bar glide continuously without feeling stuck.
 */
export default function EmailDispatchModal({
  isOpen,
  status = 'processing', // 'processing' | 'success' | 'error'
  progress = 0,          // 0..100
  stageLabel = 'Preparing email dispatch...',
  subLabel = '',
  title = 'Dispatching Email',
  successTitle = 'Email Shared Successfully!',
  successDetail = '',
  errorDetail = '',
  fallbackMailtoUrl = null,
  onClose,
  onCloseParent = null,
}) {
  const targetProgress = Math.max(0, Math.min(100, Number(progress) || 0));
  const [displayProgress, setDisplayProgress] = useState(targetProgress);
  const displayRef = useRef(targetProgress);

  useEffect(() => {
    if (!isOpen) {
      displayRef.current = 0;
      return undefined;
    }

    let rafId = 0;
    const tick = () => {
      const current = displayRef.current;
      const diff = targetProgress - current;

      if (Math.abs(diff) < 0.25) {
        displayRef.current = targetProgress;
        setDisplayProgress(targetProgress);
        return;
      }

      // Smooth exponential ease toward targetProgress (faster when close to 100%)
      const factor = targetProgress >= 99 ? 0.22 : 0.12;
      const next = current + diff * factor;
      displayRef.current = next;
      setDisplayProgress(next);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, targetProgress]);

  if (!isOpen) return null;

  const clampedProgress = Math.max(0, Math.min(100, Math.round(displayProgress)));
  const exactProgress = Math.max(0, Math.min(100, displayProgress));
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - exactProgress / 100);

  return createPortal(
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-live="polite"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#1D3B2C]/65 backdrop-blur-sm animate-backdrop-fade"
        onClick={status !== 'processing' ? onClose : undefined}
      />

      {/* Popup Card */}
      <div className="relative w-full max-w-sm bg-[#FFFFFF] border border-[#D4CEC2] rounded-3xl shadow-2xl p-5 sm:p-6 max-h-[88dvh] overflow-y-auto overscroll-contain z-10 animate-modal-desktop text-center">
        {status !== 'processing' && (
          <div className="absolute top-3 right-3">
            <Button
              label="Close dispatch status"
              variant="ghost"
              size="sm"
              isIconOnly
              icon={<X size={16} />}
              onClick={onClose}
            />
          </div>
        )}

        {/* ─── PROCESSING STATE ─── */}
        {status === 'processing' && (
          <div className="flex flex-col items-center gap-4 py-1">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="#D4CEC2"
                  strokeWidth="6"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="#FF4A1C"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-mono font-bold text-[#1D3B2C] tabular-nums leading-none">
                  {clampedProgress}%
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFEBE5] border border-[#FF4A1C]/30 text-[10px] font-bold uppercase tracking-wider text-[#1D3B2C]">
                <Loader2 size={11} className="animate-spin text-[#FF4A1C]" />
                <span>Hostinger SMTP Relay</span>
              </div>
              <h3 className="text-lg font-serif font-bold text-[#1D3B2C] pt-1">
                {title}
              </h3>
              <p className="text-xs font-semibold text-[#1D3B2C]">
                {stageLabel}
              </p>
              {subLabel && (
                <p className="text-[11px] text-[#4E5D55] leading-relaxed break-words">
                  {subLabel}
                </p>
              )}
            </div>

            {/* Linear Progress Bar */}
            <div className="w-full h-2 rounded-full bg-[#E9E4DA] border border-[#D4CEC2] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#FF4A1C] to-[#FF8A76] rounded-full relative overflow-hidden"
                style={{ width: `${Math.max(6, exactProgress)}%` }}
              >
                <span className="absolute inset-0 bg-[#FFFFFF]/25 animate-pulse" />
              </div>
            </div>

            <p className="text-[10.5px] text-[#7A857E]">
              Please keep this window open until dispatch completes.
            </p>
          </div>
        )}

        {/* ─── SUCCESS STATE ─── */}
        {status === 'success' && (
          <div className="flex flex-col items-center gap-4 py-1">
            <div className="w-16 h-16 rounded-2xl bg-[#1D3B2C] text-[#F7F4EE] flex items-center justify-center shadow-[0_8px_20px_rgba(29, 59, 44,0.22)]">
              <CheckCircle2 size={30} className="text-[#FF4A1C]" />
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFEBE5] border border-[#FF4A1C]/30 text-[10px] font-bold uppercase tracking-wider text-[#1D3B2C]">
                <Send size={10} />
                <span>100% Dispatched</span>
              </span>
              <h3 className="text-xl font-serif font-bold text-[#1D3B2C]">
                {successTitle}
              </h3>
              {successDetail && (
                <p className="text-xs text-[#4E5D55] leading-relaxed break-words">
                  {successDetail}
                </p>
              )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-center gap-2.5 w-full pt-2">
              <Button
                label="Back to Studio"
                variant="secondary"
                size="lg"
                width="100%"
                onClick={onClose}
              />
              {typeof onCloseParent === 'function' && (
                <Button
                  label="Done"
                  variant="primary"
                  size="lg"
                  width="100%"
                  onClick={() => {
                    onClose();
                    onCloseParent();
                  }}
                />
              )}
            </div>
          </div>
        )}

        {/* ─── ERROR / FALLBACK STATE ─── */}
        {status === 'error' && (
          <div className="flex flex-col items-center gap-4 py-1">
            <div className="w-16 h-16 rounded-2xl bg-[#FFEBE5] border border-[#FF4A1C]/35 text-[#FF4A1C] flex items-center justify-center">
              <AlertCircle size={30} />
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E9E4DA] border border-[#D4CEC2] text-[10px] font-bold uppercase tracking-wider text-[#4E5D55]">
                <Mail size={10} />
                <span>SMTP Notice</span>
              </span>
              <h3 className="text-lg font-serif font-bold text-[#1D3B2C]">
                Could Not Complete SMTP Relay
              </h3>
              <p className="text-xs text-[#4E5D55] leading-relaxed break-words">
                {errorDetail || 'Hostinger SMTP relay could not complete the request. You can retry or open your mail client.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2 w-full pt-2">
              {fallbackMailtoUrl && (
                <Button
                  label="Open Mail App"
                  variant="primary"
                  size="lg"
                  width="100%"
                  icon={<ExternalLink size={15} />}
                  href={fallbackMailtoUrl}
                />
              )}
              <Button
                label="Dismiss"
                variant="secondary"
                size="lg"
                width="100%"
                onClick={onClose}
              />
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
