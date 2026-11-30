import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../../../context/AppContext';
import { AuthPanel, PasswordInput } from '../components/AuthPanel';
import { VerifyOtpCard } from '../components/VerifyOtpCard';

export function Login() {
    const { login, user } = useApp();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [verifyState, setVerifyState] = useState(null); // { email, devOtp }
    const navigate = useNavigate();
    const location = useLocation();

    if (user?.role === 'customer') {
        return <Navigate to={location.state?.from || '/account'} replace />;
    }
    if (user?.role === 'admin') {
        return <Navigate to="/admin" replace />;
    }

    const submit = async (e) => {
        if (e) e.preventDefault();
        setBusy(true);
        try {
            const res = await login({ email, password });
            if (res && res.requiresVerification) {
                setVerifyState({
                    email: res.email || email,
                    devOtp: res.devOtp
                });
                toast('Please enter the verification code sent to your email.', { icon: '✉️' });
                return;
            }
            toast.success('Welcome back to Vijay Woollen Works!');
            navigate(location.state?.from || '/account', { replace: true });
        } catch (err) {
            toast.error(err.message || 'Login failed');
        } finally {
            setBusy(false);
        }
    };

    return (
        <AuthPanel
            title={verifyState ? "Email Verification" : "Welcome back."}
            subtitle={verifyState ? "Verify your email to access your institutional account." : "Sign in to track wholesale manufacturing orders, bulk inquiries, and quotations."}
        >
            {verifyState ? (
                <VerifyOtpCard
                    email={verifyState.email}
                    devOtp={verifyState.devOtp}
                    title="First-Time Login Verification"
                    subtitle="A 6-digit OTP code has been sent to your Gmail/email address. Enter it below to verify your email and sign in."
                    onSuccess={() => navigate(location.state?.from || '/account', { replace: true })}
                    onCancel={() => setVerifyState(null)}
                />
            ) : (
                <>
                    <form className="form-stack auth-form" onSubmit={submit}>
                        <label>
                            Email Address
                            <input
                                required
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                            />
                        </label>
                        <label>
                            Password
                            <PasswordInput value={password} onChange={setPassword} />
                        </label>
                        <div className="auth-row-links">
                            <Link className="forgot-link" to="/forgot-password">Forgot password?</Link>
                        </div>
                        <button className="btn btn-gold full-width" disabled={busy}>
                            {busy ? 'Signing in...' : 'Sign In'} <ArrowRight size={18} />
                        </button>
                    </form>

                    <div className="auth-footer-links">
                        <p className="auth-switch">
                            New client? <Link to="/register">Create wholesale account</Link>
                        </p>
                        <p className="auth-admin-link">
                            <Link to="/admin/login"><ShieldCheck size={14} /> Factory Admin Portal</Link>
                        </p>
                    </div>
                </>
            )}
        </AuthPanel>
    );
}
