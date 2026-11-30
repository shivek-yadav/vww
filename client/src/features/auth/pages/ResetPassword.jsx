import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api';
import { AuthPanel, PasswordInput } from '../components/AuthPanel';

export function ResetPassword() {
    const [params] = useSearchParams();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const navigate = useNavigate();

    const token = params.get('token');
    const email = params.get('email');
    const otp = params.get('otp');

    const submit = async (e) => {
        if (e) e.preventDefault();
        if (password.length < 8) {
            toast.error('Password must be at least 8 characters long');
            return;
        }
        if (password !== confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }

        setBusy(true);
        try {
            const body = { password };
            if (token) {
                body.token = token;
            } else if (email && otp) {
                body.email = email;
                body.otp = otp;
            } else {
                toast.error('Missing reset token or code. Please request a new link.');
                return;
            }

            const res = await api.post('/auth/reset-password', body);
            setDone(true);
            toast.success(res.data.message || 'Password reset successfully');
        } catch (err) {
            toast.error(err.message || 'Failed to reset password. Link may be expired.');
        } finally {
            setBusy(false);
        }
    };

    const hasValidParam = Boolean(token || (email && otp));

    return (
        <AuthPanel 
            title={done ? "Password Reset Complete" : "Create New Password"} 
            subtitle={done ? "Your password has been reset successfully." : "Choose a secure password for your Vijay Woollen Works account."}
        >
            {done ? (
                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
                        <CheckCircle2 size={32} />
                    </div>
                    <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '20px' }}>
                        You may now sign in to your wholesale account using your new password.
                    </p>
                    <Link to="/login" className="btn btn-gold full-width" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '46px', textDecoration: 'none' }}>
                        Sign In Now <ArrowRight size={17} />
                    </Link>
                </div>
            ) : !hasValidParam ? (
                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                    <p style={{ fontSize: '14px', color: '#b91c1c', marginBottom: '20px' }}>
                        Invalid or missing reset token. Please request a fresh password reset code.
                    </p>
                    <Link to="/forgot-password" className="btn btn-gold full-width" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '46px', textDecoration: 'none' }}>
                        Go to Forgot Password <ArrowRight size={17} />
                    </Link>
                </div>
            ) : (
                <form className="form-stack auth-form" onSubmit={submit}>
                    {email && (
                        <div style={{ fontSize: '13px', color: '#64748b', background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                            Resetting password for: <strong style={{ color: '#0f172a' }}>{email}</strong>
                        </div>
                    )}

                    <label>
                        New Password (at least 8 characters) *
                        <PasswordInput 
                            value={password} 
                            onChange={setPassword} 
                            placeholder="Enter new password"
                        />
                    </label>

                    <label>
                        Confirm New Password *
                        <PasswordInput 
                            value={confirmPassword} 
                            onChange={setConfirmPassword} 
                            placeholder="Confirm new password"
                        />
                    </label>

                    <button 
                        disabled={busy || password.length < 8} 
                        className="btn btn-gold full-width"
                        type="submit"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '46px' }}
                    >
                        {busy ? 'Updating Password...' : 'Save New Password'} <ArrowRight size={17} />
                    </button>

                    <div style={{ textAlign: 'center', marginTop: '14px' }}>
                        <Link to="/login" className="forgot-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <ArrowLeft size={14} /> Back to Sign In
                        </Link>
                    </div>
                </form>
            )}
        </AuthPanel>
    );
}
