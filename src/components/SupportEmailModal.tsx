import React, { useState } from 'react';
import { X, Mail, Send, CheckCircle2, ShieldCheck, MessageSquare, ExternalLink } from 'lucide-react';
import { UserProfile } from '../types/pokemon';
import { SUPPORT_EMAIL, submitSupportInquiryToCloud } from '../services/emailService';
import { sound } from '../utils/audio';

interface SupportEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
}

export const SupportEmailModal: React.FC<SupportEmailModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [senderEmail, setSenderEmail] = useState(currentUser?.email || '');
  const [senderName, setSenderName] = useState(currentUser?.username || '');
  const [category, setCategory] = useState<'general' | 'deposit' | 'shipping' | 'packs'>('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailTrimmed = senderEmail.trim();
    if (!emailTrimmed || !emailTrimmed.includes('@')) {
      setError('Please provide a valid email address so we can reply to you.');
      return;
    }
    if (!subject.trim()) {
      setError('Please enter a brief subject line.');
      return;
    }
    if (!message.trim() || message.trim().length < 10) {
      setError('Please write your message (at least 10 characters).');
      return;
    }

    setIsSending(true);
    sound.playCardSlide();
    const res = await submitSupportInquiryToCloud({
      senderEmail: emailTrimmed,
      senderName: senderName.trim() || currentUser?.username || 'Trainer',
      category,
      subject: subject.trim(),
      message: message.trim(),
      userId: currentUser?.id,
    });
    setIsSending(false);

    if (!res.success) {
      setError(res.error || 'Could not dispatch message. Please retry.');
      return;
    }

    setTicketId(res.ticketId || null);
    setIsSubmitted(true);
  };

  const handleOpenMailto = () => {
    const encSubject = encodeURIComponent(`[${category.toUpperCase()}] ${subject || 'Inquiry'}`);
    const encBody = encodeURIComponent(message || 'Hello PokéMint Support Team,\n\n');
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encSubject}&body=${encBody}`;
  };

  const handleReset = () => {
    setIsSubmitted(false);
    setSubject('');
    setMessage('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg obsidian-modal-shell rounded-3xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#1E2230] bg-[#12141D]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#CCFF00]/15 border border-[#CCFF00]/40 flex items-center justify-center text-[#CCFF00]">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white uppercase tracking-tight">Contact Support Desk</h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                  Online
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Official Domain: <span className="text-[#CCFF00] font-bold">pokeymint.com</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1A1D2B] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {isSubmitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-400 mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h4 className="text-lg font-black text-white uppercase tracking-tight">
              Message Dispatched to {SUPPORT_EMAIL}!
            </h4>
            <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
              Your inquiry has been logged in our system and forwarded directly to the PokéMint management desk. Our team typically responds within 12 to 24 hours.
            </p>
            <div className="p-3 bg-[#141622] rounded-xl border border-white/10 text-xs font-mono text-slate-400">
              Ticket ID: <strong className="text-[#14F195]">{ticketId || 'LOGGED'}</strong> · Desk:{' '}
              <strong className="text-[#CCFF00]">support@pokeymint.com</strong>
            </div>
            <button
              onClick={handleReset}
              className="lastpack-btn-lime px-8 py-2.5 rounded-xl text-xs font-black uppercase text-black"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Domain Email Callout */}
            <div className="p-3 rounded-xl bg-[#141622] border border-[#232738] flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <ShieldCheck className="w-4 h-4 text-[#CCFF00]" />
                <span>Direct Inbox:</span>
                <strong className="text-[#CCFF00] font-mono">{SUPPORT_EMAIL}</strong>
              </div>
              <button
                type="button"
                onClick={handleOpenMailto}
                className="text-[11px] font-bold text-slate-400 hover:text-white flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>Open Mail Client</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/50 text-rose-300 text-xs font-medium">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Your Email</label>
                <input
                  type="email"
                  required
                  placeholder="trainer@example.com"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  className="w-full bg-[#141622] border border-[#2A2F42] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Your Name / Handle</label>
                <input
                  type="text"
                  placeholder="Trainer Red"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="w-full bg-[#141622] border border-[#2A2F42] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Inquiry Topic</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full bg-[#141622] border border-[#2A2F42] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                >
                  <option value="general">General Support</option>
                  <option value="deposit">SOL Deposits &amp; Verification</option>
                  <option value="packs">Pack Opening &amp; Odds</option>
                  <option value="shipping">Digital Card Vault &amp; Stash</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="Need assistance with..."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-[#141622] border border-[#2A2F42] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Your Message</label>
              <textarea
                required
                rows={4}
                placeholder="Describe how we can assist you..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-[#141622] border border-[#2A2F42] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#CCFF00] resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-[#141620] hover:bg-[#1E2230] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSending}
                className="lastpack-btn-lime px-6 py-2.5 rounded-xl text-xs font-black uppercase text-black flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSending ? 'Dispatching...' : `Send to ${SUPPORT_EMAIL}`}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
