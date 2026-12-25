import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Mail, KeyRound, CheckCircle2, RotateCw, Sparkles, ArrowLeft, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api';
import { AuthPanel, PasswordInput } from '../components/AuthPanel';
import { savePendingOtp, loadPendingOtp, clearPendingOtp, extractSixDigitOtp } from '../../../utils/pendingOtpStorage';

export function ForgotPassword() {
    const restoredForgot = loadPendingOtp('forgot');
    const [step, setStep] = useState(restoredForgot?.step === 2 ? 2 : 1); // 1: Email, 2: OTP & New Password, 3: Success
    const [email, setEmail] = useState(restoredForgot?.email || '');
    const [otp, setOtp] = useState(restoredForgot?.devOtp || '');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [devOtp, setDevOtp] = useState(restoredForgot?.devOtp || '');
    const [busy, setBusy] = useState(false);
    const [resending, setResending] = useState(false);
    const navigate = useNavigate();

    // Step 1: Request Password Reset OTP
    const handleRequestReset = async (e) => {
        if (e) e.preventDefault();
        if (!email.trim()) {
            toast.error('Please enter your email address');
            return;
        }

        setBusy(true);
        try {
            const res = await api.post('/auth/forgot-password', { email: email.trim() });
            toast.success(res.data.message || 'Reset code sent to your email.');
            if (res.data.devOtp) {
                setDevOtp(res.data.devOtp);
                setOtp(res.data.devOtp);
            }
            savePendingOtp('forgot', { step: 2, email: email.trim(), devOtp: res.data.devOtp || '' });
            setStep(2);
        } catch (err) {
            toast.error(err.message || 'Failed to request password reset');
        } finally {
            setBusy(false);
        }
    };

    // Step 2: Resend Code
    const handleResend = async () => {
        if (resending) return;
        setResending(true);
        try {
            const res = await api.post('/auth/forgot-password', { email: email.trim() });
            toast.success('A new reset code has been sent to your email.');
            if (res.data.devOtp) {
                setDevOtp(res.data.devOtp);
                setOtp(res.data.devOtp);
            }
            savePendingOtp('forgot', { step: 2, email: email.trim(), devOtp: res.data.devOtp || '' });
        } catch (err) {
            toast.error(err.message || 'Failed to resend code');
        } finally {
            setResending(false);
        }
    };

    // Step 2: Submit OTP & Set New Password
    const handleResetPassword = async (e) => {
        if (e) e.preventDefault();
        const cleanOtp = otp.trim();
        if (cleanOtp.length !== 6) {
            toast.error('Please enter the 6-digit reset code');
            return;
        }
        if (newPassword.length < 8) {
            toast.error('New password must be at least 8 characters long');
            return;
        }
        if (newPassword !== confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }

        setBusy(true);
        try {
            const res = await api.post('/auth/reset-password', {
                email: email.trim(),
                otp: cleanOtp,
                password: newPassword
            });
            clearPendingOtp('forgot');
            toast.success(res.data.message || 'Password reset successfully!');
            setStep(3);
        } catch (err) {
            toast.error(err.message || 'Failed to reset password. Please verify the code.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <AuthPanel
            title={
                step === 1 ? "Forgot Password?" :
                step === 2 ? "Set New Password" :
                "Password Updated"
            }
            subtitle={
                step === 1 ? "Enter your registered email address and we'll send you a 6-digit OTP code to reset your account password." :
                step === 2 ? `Enter the 6-digit code sent to ${email} along with your new password.` :
                "Your account password has been updated successfully."
            }
        >
            {step === 1 && (
                <form className="form-stack auth-form" onSubmit={handleRequestReset}>
                    <label>
                        Account Email Address
                        <input
                            type="email"
                            required
                            autoComplete="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                        />
                    </label>

                    <button className="btn btn-gold full-width" disabled={busy} type="submit" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '46px' }}>
                        {busy ? 'Sending Reset Code...' : 'Send 6-Digit Reset Code'} <ArrowRight size={17} />
                    </button>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', fontSize: '13px' }}>
                        <Link to="/login" className="forgot-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <ArrowLeft size={14} /> Back to Sign In
                        </Link>
                        <Link to="/admin/login" className="forgot-link" style={{ color: '#2563eb' }}>
                            Admin Login
                        </Link>
                    </div>
                </form>
            )}

            {step === 2 && (
                <form className="form-stack auth-form" onSubmit={handleResetPassword}>
                    {devOtp && (
                        <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: '8px', padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: '#92400e' }}>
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

                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#1e293b' }}>
                        6-Digit Reset Code *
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
                                const extracted = extractSixDigitOtp(e.clipboardData?.getData('text') || '');
                                if (extracted) {
                                    e.preventDefault();
                                    setOtp(extracted);
                                }
                            }}
                            style={{
                                textAlign: 'center',
                                fontSize: '24px',
                                fontWeight: '800',
                                letterSpacing: '8px',
                                fontFamily: 'monospace',
                                padding: '10px 14px',
                                borderRadius: '8px',
                                border: '2px solid #2563eb',
                                background: '#f8fafc',
                                color: '#0f172a',
                                width: '100%',
                                boxSizing: 'border-box',
                                marginTop: '4px'
                            }}
                        />
                    </label>

                    <label>
                        New Password (at least 8 characters) *
                        <PasswordInput
                            value={newPassword}
                            onChange={setNewPassword}
                            placeholder="Enter your new password"
                        />
                    </label>

                    <label>
                        Confirm New Password *
                        <PasswordInput
                            value={confirmPassword}
                            onChange={setConfirmPassword}
                            placeholder="Confirm your new password"
                        />
                    </label>

                    <button 
                        className="btn btn-gold full-width" 
                        disabled={busy || otp.trim().length !== 6 || newPassword.length < 8}
                        type="submit"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '46px' }}
                    >
                        {busy ? 'Updating Password...' : 'Reset & Update Password'} <ArrowRight size={17} />
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', fontSize: '12.5px', borderTop: '1px solid #e2e8f0', paddingTop: '14px' }}>
                        <button
                            type="button"
                            disabled={resending}
                            onClick={handleResend}
                            style={{ background: 'none', border: 'none', padding: '0', color: '#2563eb', fontWeight: '600', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                        >
                            <RotateCw size={13} className={resending ? 'animate-spin' : ''} />
                            Resend Reset Code
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                clearPendingOtp('forgot');
                                setStep(1);
                                setOtp('');
                            }}
                            style={{ background: 'none', border: 'none', padding: '0', color: '#64748b', fontWeight: '500', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                            <ArrowLeft size={13} /> Change Email
                        </button>
                    </div>
                </form>
            )}

            {step === 3 && (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px auto' }}>
                        <CheckCircle2 size={36} />
                    </div>
                    <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', margin: '0 0 8px 0' }}>Password Reset Complete!</h3>
                    <p style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6', margin: '0 0 24px 0' }}>
                        Your password has been securely updated. You can now sign in to your Vijay Woollen Work account with your new password.
                    </p>
                    <Link
                        to="/login"
                        className="btn btn-gold full-width"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '46px', textDecoration: 'none' }}
                    >
                        Sign In to Your Account <ArrowRight size={17} />
                    </Link>
                </div>
            )}
        </AuthPanel>
    );
}
