import { useState, useEffect } from 'react';
import { ShieldCheck, Mail, RefreshCw, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api';
import { Modal } from './AdminShared';
import { extractSixDigitOtp } from '../../../utils/pendingOtpStorage';

/**
 * Reusable Admin Email OTP Verification Modal for Factory Settings & Storewide Pricing changes.
 */
export function SettingsOtpModal({ isOpen, actionSummary = 'Settings Update', onClose, onVerified }) {
    const [otp, setOtp] = useState('');
    const [sending, setSending] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [sentEmail, setSentEmail] = useState('');
    const [devOtpHint, setDevOtpHint] = useState('');

    const sendOtp = async () => {
        setSending(true);
        try {
            const res = await api.post('/admin/settings/request-otp', { summary: actionSummary });
            setSentEmail(res.data?.email || 'your admin email');
            setDevOtpHint(res.data?.devOtp || '');
            toast.success(res.data?.message || 'Verification OTP sent to admin email');
        } catch (err) {
            toast.error(err.message || 'Failed to send verification OTP');
        } finally {
            setSending(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            setOtp('');
            setDevOtpHint('');
            sendOtp();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        const cleanOtp = otp.trim();
        if (!/^\d{6}$/.test(cleanOtp)) {
            toast.error('Enter the 6-digit OTP code sent to your email');
            return;
        }
        setVerifying(true);
        try {
            await onVerified(cleanOtp);
        } finally {
            setVerifying(false);
        }
    };

    return (
        <Modal title="Admin Email OTP Verification" onClose={onClose}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: '10px', padding: '12px 14px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                    <ShieldCheck size={20} color="#1e3a8a" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div style={{ fontSize: '12.5px', color: '#1e3a8a', lineHeight: 1.5 }}>
                        <strong style={{ display: 'block', marginBottom: '2px' }}>Authorizing: {actionSummary}</strong>
                        <span>
                            {sending
                                ? 'Sending 6-digit security OTP to your admin email...'
                                : <>A 6-digit OTP has been sent to <strong>{sentEmail || 'your admin email'}</strong>. Enter it below to apply this change.</>}
                        </span>
                    </div>
                </div>

                {devOtpHint && (
                    <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', color: '#166534' }}>
                        Dev/Fallback Mode OTP: <strong style={{ letterSpacing: '2px' }}>{devOtpHint}</strong>
                    </div>
                )}

                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12.5px', fontWeight: '700', color: '#334155' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <KeyRound size={14} color="#1e3a8a" /> Enter 6-Digit Email OTP *
                    </span>
                    <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        autoFocus
                        placeholder="6-digit OTP (e.g. 482910)"
                        autoComplete="one-time-code"
                        value={otp}
                        onChange={e => setOtp(extractSixDigitOtp(e.target.value))}
                        onPaste={e => {
                            const extracted = extractSixDigitOtp(e.clipboardData?.getData('text') || '');
                            if (extracted) {
                                e.preventDefault();
                                setOtp(extracted);
                            }
                        }}
                        style={{
                            padding: '11px 14px',
                            borderRadius: '8px',
                            border: '1.5px solid #cbd5e1',
                            fontSize: '18px',
                            fontWeight: '800',
                            letterSpacing: '6px',
                            textAlign: 'center',
                            background: '#ffffff'
                        }}
                    />
                </label>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <button
                        type="button"
                        disabled={sending}
                        className="admin-outline-small"
                        onClick={sendOtp}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    >
                        <RefreshCw size={13} /> {sending ? 'Sending...' : 'Resend OTP'}
                    </button>
                    <small style={{ color: '#64748b', fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Mail size={12} /> Valid for 10 minutes
                    </small>
                </div>

                <div className="modal-actions">
                    <button type="button" className="admin-secondary" onClick={onClose}>Cancel</button>
                    <button type="submit" disabled={verifying || sending} className="admin-primary">
                        <ShieldCheck size={16} /> {verifying ? 'Verifying & Saving...' : 'Verify OTP & Apply'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
