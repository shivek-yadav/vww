import { useState, useEffect } from 'react';
import { ShieldCheck, ArrowRight, RotateCw, Sparkles, ArrowLeft, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../../../context/AppContext';
import { extractSixDigitOtp } from '../../../utils/pendingOtpStorage';

export function VerifyOtpCard({ email, devOtp, initialOtp = '', expiresAt = null, onSuccess, onCancel, onResent, title = 'Verify Your Email Address', subtitle }) {
    const { verifyEmailOtp, resendVerificationOtp } = useApp();
    const [otp, setOtp] = useState(initialOtp || devOtp || '');
    const [busy, setBusy] = useState(false);
    const [resending, setResending] = useState(false);
    const [timer, setTimer] = useState(30);
    const [sessionSecondsLeft, setSessionSecondsLeft] = useState(() =>
        expiresAt ? Math.max(0, Math.floor((Number(expiresAt) - Date.now()) / 1000)) : 15 * 60
    );

    useEffect(() => {
        if (initialOtp) {
            setOtp(initialOtp);
        } else if (devOtp) {
            setOtp(devOtp);
        }
    }, [devOtp, initialOtp]);

    // Resend countdown
    useEffect(() => {
        if (timer <= 0) return;
        const interval = setInterval(() => setTimer(t => t - 1), 1000);
        return () => clearInterval(interval);
    }, [timer]);

    // Hold window countdown (stays alive across app switch / page reload)
    useEffect(() => {
        const target = Number(expiresAt) || (Date.now() + 15 * 60 * 1000);
        const tick = () => setSessionSecondsLeft(Math.max(0, Math.floor((target - Date.now()) / 1000)));
        tick();
        const interval = setInterval(tick, 1000);
        return () => clearInterval(interval);
    }, [expiresAt]);

    const formatMMSS = (sec) => {
        const m = String(Math.floor(sec / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        return `${m}:${s}`;
    };

    const handleVerify = async (e) => {
        if (e) e.preventDefault();
        const cleanOtp = otp.trim();
        if (cleanOtp.length !== 6) {
            toast.error('Please enter the 6-digit OTP code');
            return;
        }

        setBusy(true);
        try {
            const user = await verifyEmailOtp({ email, otp: cleanOtp });
            toast.success('Email verified successfully! Welcome to Vijay Woollen Work.');
            if (onSuccess) onSuccess(user);
        } catch (err) {
            toast.error(err.message || 'Verification failed. Please check the code.');
        } finally {
            setBusy(false);
        }
    };

    const handleResend = async () => {
        if (timer > 0 || resending) return;
        setResending(true);
        try {
            const res = await resendVerificationOtp(email);
            toast.success('A new 6-digit code has been sent to your email.');
            if (res.devOtp) {
                setOtp(res.devOtp);
            }
            if (onResent) onResent(res);
            setTimer(30);
        } catch (err) {
            toast.error(err.message || 'Failed to resend code');
        } finally {
            setResending(false);
        }
    };

    return (
        <div className="otp-verification-card" style={{ textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#eff6ff', color: '#1e40af', padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    <ShieldCheck size={14} /> One-Time Password Verification
                </div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: '700', color: '#059669', background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '4px 9px', borderRadius: '999px' }}>
                    <Clock size={12} /> Session held · {formatMMSS(sessionSecondsLeft)}
                </span>
            </div>

            <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a', margin: '0 0 8px 0' }}>{title}</h2>
            <p style={{ fontSize: '13.5px', color: '#64748b', lineHeight: '1.5', margin: '0 0 20px 0' }}>
                {subtitle || (
                    <>We sent a 6-digit verification code to <strong style={{ color: '#0f172a' }}>{email}</strong>. Please enter the code below to verify your email and activate your account.</>
                )}
            </p>

            {devOtp && (
                <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: '8px', padding: '10px 14px', marginBottom: '18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: '#92400e' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Sparkles size={14} style={{ color: '#d97706' }} />
                        <strong>Dev OTP:</strong> {devOtp}
                    </span>
                    <button
                        type="button"
                        onClick={() => setOtp(devOtp)}
                        style={{ background: '#d97706', color: '#ffffff', border: 'none', borderRadius: '4px', padding: '3px 8px', fontSize: '11px', fontWeight: '700', cursor: 'pointer' }}
                    >
                        Auto-Fill
                    </button>
                </div>
            )}

            <form onSubmit={handleVerify} className="form-stack">
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#1e293b', marginBottom: '6px' }}>
                    Enter 6-Digit OTP Code
                    <input
                        type="text"
                        required
                        maxLength={6}
                        pattern="[0-9]{6}"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="••••••"
                        value={otp}
                        onChange={e => setOtp(extractSixDigitOtp(e.target.value))}
                        onPaste={e => {
                            const pasted = e.clipboardData?.getData('text') || '';
                            const extracted = extractSixDigitOtp(pasted);
                            if (extracted) {
                                e.preventDefault();
                                setOtp(extracted);
                            }
                        }}
                        style={{
                            textAlign: 'center',
                            fontSize: '26px',
                            fontWeight: '800',
                            letterSpacing: '10px',
                            fontFamily: 'monospace',
                            padding: '12px 14px',
                            borderRadius: '10px',
                            border: '2px solid #2563eb',
                            background: '#f8fafc',
                            color: '#0f172a',
                            width: '100%',
                            boxSizing: 'border-box',
                            marginTop: '6px'
                        }}
                    />
                </label>

                <button 
                    disabled={busy || otp.trim().length !== 6} 
                    type="submit" 
                    className="btn btn-gold full-width"
                    style={{ 
                        marginTop: '10px', 
                        height: '46px', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        gap: '8px',
                        background: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
                        color: '#ffffff',
                        fontWeight: '700',
                        fontSize: '14px',
                        borderRadius: '8px'
                    }}
                >
                    {busy ? 'Verifying Code...' : 'Verify Email & Continue'} <ArrowRight size={17} />
                </button>
            </form>

            <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12.5px' }}>
                <button
                    type="button"
                    disabled={timer > 0 || resending}
                    onClick={handleResend}
                    style={{ background: 'none', border: 'none', padding: '0', color: timer > 0 ? '#94a3b8' : '#2563eb', fontWeight: '600', cursor: timer > 0 ? 'not-allowed' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                >
                    <RotateCw size={13} className={resending ? 'animate-spin' : ''} />
                    {timer > 0 ? `Resend OTP in ${timer}s` : 'Resend OTP Code'}
                </button>

                {onCancel && (
                    <button
                        type="button"
                        onClick={onCancel}
                        style={{ background: 'none', border: 'none', padding: '0', color: '#64748b', fontWeight: '500', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                        <ArrowLeft size={13} /> Change Email
                    </button>
                )}
            </div>
        </div>
    );
}
