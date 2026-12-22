import React from 'react';
import { PhoneCall, PhoneOff, Clock, AlertTriangle, ShieldAlert } from 'lucide-react';
import { CALL_PERMISSION_META } from '../services/enquiriesService';

export default function CallPermissionBadge({ status = 'pending', showHint = false }) {
  const key = status && CALL_PERMISSION_META[status] ? status : 'pending';
  const meta = CALL_PERMISSION_META[key];

  let toneClasses = 'bg-[#E9E4DA] text-[#1D3B2C] border-[#D4CEC2]';
  let Icon = Clock;

  if (meta.tone === 'success') {
    toneClasses = 'bg-[#1D3B2C] text-[#F7F4EE] border-[#1D3B2C]';
    Icon = PhoneCall;
  } else if (meta.tone === 'accent') {
    toneClasses = 'bg-[#E6EFEA] text-[#1D3B2C] border-[#1D3B2C]/30';
    Icon = PhoneCall;
  } else if (meta.tone === 'danger') {
    toneClasses = 'bg-[#FFEBE5] text-[#C9340E] border-[#FF4A1C]/40';
    Icon = key === 'dnc' || key === 'revoked' ? ShieldAlert : PhoneOff;
  } else if (meta.tone === 'warning') {
    toneClasses = 'bg-[#F7F4EE] text-[#9A3412] border-[#FF4A1C]/30';
    Icon = key === 'needs_review' ? AlertTriangle : Clock;
  }

  return (
    <span
      title={meta.hint}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap ${toneClasses}`}
    >
      <Icon size={12} strokeWidth={2.2} />
      <span>{meta.label}</span>
      {showHint && (
        <span className="sr-only"> — {meta.hint}</span>
      )}
    </span>
  );
}
