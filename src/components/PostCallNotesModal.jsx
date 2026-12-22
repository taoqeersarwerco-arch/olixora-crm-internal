import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, PhoneCall, X } from 'lucide-react';
import {
  DISPOSITION_OPTIONS,
  INTEREST_OPTIONS,
  formatDuration,
  submitCallNotePayload,
} from '../services/dialerService';
import OlixoraSelect from './OlixoraSelect';

export default function PostCallNotesModal({ callRecord, isOpen, onClose, onSaved }) {
  const [disposition, setDisposition] = useState('interested');
  const [interestLevel, setInterestLevel] = useState('medium');
  const [summary, setSummary] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [objections, setObjections] = useState('');
  const [reason, setReason] = useState('Submitted');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isEditing = Boolean(callRecord?.note_id);

  useEffect(() => {
    if (!isOpen || !callRecord) return;
    setDisposition(callRecord.disposition || (callRecord.connected_duration_sec > 0 ? 'interested' : 'no_answer'));
    setInterestLevel(callRecord.interest_level || 'medium');
    setSummary(callRecord.note_summary || '');
    setNextAction(callRecord.next_action || '');
    setObjections(callRecord.objections || '');
    setReason(callRecord.note_id ? 'Updated note' : 'Initial call note');
    setError('');
  }, [isOpen, callRecord]);

  if (!isOpen || !callRecord) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await submitCallNotePayload({
        callId: callRecord.id || callRecord.callId,
        disposition,
        interestLevel,
        summary,
        nextAction,
        objections,
        reason,
      });
      onSaved?.();
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Could not save call note.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-[#1D3B2C]/50 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-[#FFFFFF] border border-[#D4CEC2] shadow-2xl overflow-hidden animate-tab-enter">
        {/* Header */}
        <div className="px-5 py-4 bg-[#1D3B2C] text-[#F7F4EE] flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#FF4A1C] font-bold">
              {isEditing ? 'Edit Call Note (Revision Logged)' : 'Mandatory Post-Call Report'}
            </p>
            <p className="text-lg font-serif font-bold text-[#F7F4EE] mt-0.5">
              {callRecord.customer_name || 'Traveler'} · {callRecord.call_code || callRecord.callCode}
            </p>
            <p className="text-[11px] text-[#E9E4DA]/80 mt-0.5 inline-flex items-center gap-1.5">
              <PhoneCall size={11} />
              <span>
                Connected: {formatDuration(callRecord.connected_duration_sec || 0)} · Status:{' '}
                {callRecord.attempt_status || 'completed'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close temporarily (stays Notes Pending)"
            aria-label="Close"
            className="w-8 h-8 rounded-lg bg-[#FFFFFF]/10 hover:bg-[#FFFFFF]/20 flex items-center justify-center text-[#F7F4EE] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-[#FF4A1C]/40 bg-[#FFEBE5] px-3 py-2 text-xs text-[#9A3412] flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Call Outcome *</label>
              <OlixoraSelect
                label="Call outcome"
                value={disposition}
                onChange={setDisposition}
                size="sm"
                options={DISPOSITION_OPTIONS}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Interest Level</label>
              <OlixoraSelect
                label="Interest level"
                value={interestLevel}
                onChange={setInterestLevel}
                size="sm"
                options={INTEREST_OPTIONS}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">
              Short Conversation Note * <span className="text-[#7A857E] font-normal">(blank entries rejected)</span>
            </label>
            <textarea
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g. Wants Feb Gulmarg dates for 2 beginners. Requested itinerary PDF on WhatsApp."
              className="w-full rounded-xl border border-[#D4CEC2] bg-[#F7F4EE]/50 px-3 py-2 text-xs text-[#1D3B2C] focus:outline-none focus:border-[#1D3B2C]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Next Action / Closing Reason *</label>
            <input
              type="text"
              required
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              placeholder="e.g. Send itinerary PDF today by 5 PM"
              className="w-full rounded-xl border border-[#D4CEC2] bg-[#F7F4EE]/50 px-3 py-2 text-xs text-[#1D3B2C] focus:outline-none focus:border-[#1D3B2C]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Customer Objections (optional)</label>
            <input
              type="text"
              value={objections}
              onChange={(e) => setObjections(e.target.value)}
              placeholder="e.g. Checking flight prices / discussing with friends"
              className="w-full rounded-xl border border-[#D4CEC2] bg-[#F7F4EE]/50 px-3 py-2 text-xs text-[#1D3B2C] focus:outline-none focus:border-[#1D3B2C]"
            />
          </div>

          {isEditing && (
            <div>
              <label className="block text-[11px] font-semibold text-[#4E5D55] mb-1">Revision Reason *</label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-[#D4CEC2] bg-[#F7F4EE]/50 px-3 py-2 text-xs text-[#1D3B2C] focus:outline-none focus:border-[#1D3B2C]"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#D4CEC2]">
            <span className="text-[10.5px] text-[#7A857E]">
              Closing without saving keeps this call flagged as <strong>Notes Pending</strong>.
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 size={14} />
              <span>{submitting ? 'Saving...' : isEditing ? 'Save Revision' : 'Submit Note'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
