import React, { useState } from 'react';
import { PhoneCall, PhoneOff, Loader2 } from 'lucide-react';
import { CALL_PERMISSION_META } from '../services/enquiriesService';
import { dispatchAuthorizedCall } from '../services/dialerService';

export default function DialerButton({
  enquiry,
  dialingEnabled = false,
  onCallStarted,
  onBlocked,
  compact = false,
}) {
  const [calling, setCalling] = useState(false);

  const permKey = enquiry?.current_call_permission || 'pending';
  const permMeta = CALL_PERMISSION_META[permKey] || CALL_PERMISSION_META.pending;
  const isPermitted = permMeta.canCall;
  const canDial = Boolean(dialingEnabled && isPermitted && !calling);

  let blockReason = '';
  if (!dialingEnabled) blockReason = 'Global dialler kill-switch is OFF';
  else if (!isPermitted) blockReason = permMeta.hint;

  const handleDial = async () => {
    if (!canDial || !enquiry?.id) return;
    setCalling(true);
    try {
      const res = await dispatchAuthorizedCall(enquiry.id);
      if (res?.ok) {
        onCallStarted?.(res, enquiry);
      } else {
        onBlocked?.(res?.error || blockReason || 'Call could not be started.', res);
      }
    } finally {
      setCalling(false);
    }
  };

  return (
    <button
      type="button"
      disabled={!canDial}
      onClick={handleDial}
      title={canDial ? 'Start Exotel callback (rep cell rings first)' : blockReason}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition-colors ${
        compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-1.5 text-xs'
      } ${
        canDial
          ? 'bg-[#1D3B2C] text-[#F7F4EE] border-[#1D3B2C] hover:bg-[#142B1F] cursor-pointer active:scale-[0.97]'
          : 'bg-[#E9E4DA]/70 text-[#7A857E] border-[#D4CEC2] cursor-not-allowed'
      }`}
    >
      {calling ? (
        <Loader2 size={12} className="animate-spin" />
      ) : canDial ? (
        <PhoneCall size={12} />
      ) : (
        <PhoneOff size={12} />
      )}
      {!compact && <span>{calling ? 'Dialing...' : canDial ? 'Call' : 'Call Locked'}</span>}
    </button>
  );
}
