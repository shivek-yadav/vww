import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, ArrowRight, ArrowLeft, HelpCircle, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api';
import { useApp } from '../../../context/AppContext';
import { savePendingOtp, loadPendingOtp, clearPendingOtp, extractSixDigitOtp } from '../../../utils/pendingOtpStorage';

export function AdminLogin() {
    const { login, completeAuthSession, user } = useApp();
    const restored2fa = loadPendingOtp('admin_2fa');
    const [form, setForm] = useState({ email: restored2fa?.email || '', password: '' });
    const [showPass, setShowPass] = useState(false);
    const [busy, setBusy] = useState(false);

    // 2FA Security Questions challenge state (persisted 10 min across mobile tab switches)
    const [step, setStep] = useState(restored2fa?.step || 'credentials'); // 'credentials' | 'questions' | 'setup'
    const [challengeToken, setChallengeToken] = useState(restored2fa?.challengeToken || '');
    const [questions, setQuestions] = useState(restored2fa?.questions || []);
    const [answers, setAnswers] = useState(['', '']);

    // First-time setup OR Email OTP Reset state
    const [suggestedQuestions, setSuggestedQuestions] = useState(restored2fa?.suggestedQuestions || [
        'What is your factory / birth city?',
        'What is the name of your first school?'
    ]);
    const [setupForm, setSetupForm] = useState(restored2fa?.setupForm || [
        { question: 'What is your factory / birth city?', answer: '' },
        { question: 'What is the name of your first school?', answer: '' }
    ]);
    const [isOtpResetMode, setIsOtpResetMode] = useState(Boolean(restored2fa?.isOtpResetMode));
    const [resetOtp, setResetOtp] = useState('');
    const [devOtpHint, setDevOtpHint] = useState(restored2fa?.devOtpHint || '');

    const navigate = useNavigate();

    if (user?.role === 'admin') {
        return <Navigate to="/admin" replace />;
    }

    const submitCredentials = async (e) => {
        if (e) e.preventDefault();
        setBusy(true);
        try {
            const res = await login(form, true);
            if (res?.requiresSecurityQuestions) {
                setChallengeToken(res.challengeToken);
                setQuestions(res.questions || []);
                setAnswers(['', '']);
                setStep('questions');
                savePendingOtp('admin_2fa', {
                    step: 'questions',
                    email: res.email || form.email,
                    challengeToken: res.challengeToken,
                    questions: res.questions || []
                }, 10 * 60 * 1000);
                toast.success('Password verified! Answer your 2 security questions.');
                return;
            }
            if (res?.requiresSecuritySetup) {
                setChallengeToken(res.challengeToken);
                const sugg = res.suggestedQuestions || suggestedQuestions;
                const nextSetup = [
                    { question: sugg[0] || '', answer: '' },
                    { question: sugg[1] || '', answer: '' }
                ];
                setSuggestedQuestions(sugg);
                setSetupForm(nextSetup);
                setIsOtpResetMode(false);
                setStep('setup');
                savePendingOtp('admin_2fa', {
                    step: 'setup',
                    email: res.email || form.email,
                    challengeToken: res.challengeToken,
                    suggestedQuestions: sugg,
                    setupForm: nextSetup,
                    isOtpResetMode: false
                }, 10 * 60 * 1000);
                toast('First-time setup: choose 2 security questions to protect your Admin Console.');
                return;
            }
            clearPendingOtp('admin_2fa');
            toast.success('Welcome back, Admin!');
            navigate('/admin', { replace: true });
        } catch (err) {
            toast.error(err.message || 'Invalid admin credentials');
        } finally {
            setBusy(false);
        }
    };

    const submitQuestions = async (e) => {
        e.preventDefault();
        if (!answers[0]?.trim() || !answers[1]?.trim()) {
            toast.error('Please answer both security questions');
            return;
        }
        setBusy(true);
        try {
            const res = await api.post('/admin/auth/verify-questions', {
                challengeToken,
                answers: [answers[0], answers[1]]
            });
            clearPendingOtp('admin_2fa');
            completeAuthSession(res.data);
            toast.success('Security check passed! Welcome back, Admin.');
            navigate('/admin', { replace: true });
        } catch (err) {
            toast.error(err.message || 'Incorrect security answers');
        } finally {
            setBusy(false);
        }
    };

    const requestQuestionResetOtp = async () => {
        setBusy(true);
        try {
            const res = await api.post('/admin/auth/request-question-reset-otp', { challengeToken });
            setIsOtpResetMode(true);
            setDevOtpHint(res.data?.devOtp || '');
            setResetOtp('');
            setStep('setup');
            savePendingOtp('admin_2fa', {
                step: 'setup',
                email: form.email,
                challengeToken,
                suggestedQuestions,
                setupForm,
                isOtpResetMode: true,
                devOtpHint: res.data?.devOtp || ''
            }, 10 * 60 * 1000);
            toast.success(res.data?.message || 'Verification OTP sent to your admin email!');
        } catch (err) {
            toast.error(err.message || 'Failed to send reset OTP');
        } finally {
            setBusy(false);
        }
    };

    const submitSetupQuestions = async (e) => {
        e.preventDefault();
        if (!setupForm[0].question.trim() || !setupForm[0].answer.trim() || !setupForm[1].question.trim() || !setupForm[1].answer.trim()) {
            toast.error('Complete both security questions and answers');
            return;
        }
        if (isOtpResetMode && !/^\d{6}$/.test(resetOtp.trim())) {
            toast.error('Enter the 6-digit Email OTP sent to your admin email');
            return;
        }
        setBusy(true);
        try {
            const res = await api.post('/admin/auth/setup-questions', {
                challengeToken,
                ...(isOtpResetMode ? { otp: resetOtp.trim() } : {}),
                questions: setupForm
            });
            clearPendingOtp('admin_2fa');
            completeAuthSession(res.data);
            toast.success('Security questions saved! Entering Admin Console.');
            navigate('/admin', { replace: true });
        } catch (err) {
            toast.error(err.message || 'Failed to save security questions');
        } finally {
            setBusy(false);
        }
    };

    const resetToStep1 = () => {
        clearPendingOtp('admin_2fa');
        setStep('credentials');
        setChallengeToken('');
        setAnswers(['', '']);
        setIsOtpResetMode(false);
        setResetOtp('');
        setDevOtpHint('');
    };

    return (
        <div className="admin-login-screen">
            <div className="admin-login-brand">
                <div className="brand-logo-wrap">
                    <img
                        src="/vww/branding/Vijay Woollen Works Logo.png"
                        alt="Vijay Woollen Work"
                        onError={(e) => { e.target.style.display = 'none'; }}
                    />
                </div>
                <span>Vijay Woollen Work</span>
                <small>Factory Management &amp; CRM Console</small>
            </div>

            <div className="admin-login-card">
                <div className="admin-badge-pill">
                    <ShieldCheck size={14} />
                    <span>
                        {step === 'credentials' && 'Authorized Personnel Only'}
                        {step === 'questions' && 'Step 2 of 2 · Security Verification'}
                        {step === 'setup' && (isOtpResetMode ? 'Reset Security Questions via Email OTP' : 'Step 2 · First-Time Security Setup')}
                    </span>
                </div>

                {step === 'credentials' && (
                    <>
                        <h1>Welcome Back</h1>
                        <p>Sign in with your admin credentials, then answer your 2 security questions to unlock the console.</p>

                        <form onSubmit={submitCredentials}>
                            <div className="admin-input-group">
                                <label htmlFor="admin-email">Admin Email</label>
                                <div className="admin-input-field">
                                    <span className="admin-input-icon"><Mail size={18} /></span>
                                    <input
                                        id="admin-email"
                                        type="email"
                                        required
                                        autoComplete="username"
                                        placeholder="admin@example.com"
                                        value={form.email}
                                        onChange={e => setForm({ ...form, email: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="admin-input-group">
                                <label htmlFor="admin-password">Password</label>
                                <div className="admin-input-field">
                                    <span className="admin-input-icon"><Lock size={18} /></span>
                                    <input
                                        id="admin-password"
                                        type={showPass ? 'text' : 'password'}
                                        required
                                        autoComplete="current-password"
                                        placeholder="••••••••••••"
                                        value={form.password}
                                        onChange={e => setForm({ ...form, password: e.target.value })}
                                    />
                                    <button
                                        type="button"
                                        className="admin-input-toggle"
                                        onClick={() => setShowPass(!showPass)}
                                        aria-label={showPass ? 'Hide password' : 'Show password'}
                                    >
                                        {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '4px 0 14px' }}>
                                <Link to="/forgot-password" style={{ color: '#2563eb', fontSize: '12.5px', fontWeight: '600', textDecoration: 'none' }}>
                                    Forgot admin password?
                                </Link>
                            </div>

                            <button disabled={busy} type="submit" className="admin-btn-primary">
                                {busy ? 'Verifying Credentials...' : 'Continue to Security Check'}
                                <ArrowRight size={18} />
                            </button>

                            <div className="admin-login-foot">
                                <div className="admin-security-note">
                                    <ShieldCheck size={14} color="#16a34a" />
                                    <span>Protected by 2-Question Verification</span>
                                </div>
                                <Link to="/" className="admin-back">
                                    <ArrowLeft size={16} /> Return to Factory Storefront
                                </Link>
                            </div>
                        </form>
                    </>
                )}

                {step === 'questions' && (
                    <>
                        <h1>Security Questions</h1>
                        <p>Answer both verification questions for <strong>{form.email}</strong> to enter the Admin Console.</p>

                        <form onSubmit={submitQuestions}>
                            {questions.map((q, idx) => (
                                <div className="admin-input-group" key={idx}>
                                    <label htmlFor={`sec-q-${idx}`}>
                                        Question {idx + 1}: {q.question}
                                    </label>
                                    <div className="admin-input-field">
                                        <span className="admin-input-icon"><HelpCircle size={18} /></span>
                                        <input
                                            id={`sec-q-${idx}`}
                                            type="password"
                                            required
                                            autoFocus={idx === 0}
                                            placeholder={`Enter answer for Question ${idx + 1}`}
                                            value={answers[idx] || ''}
                                            onChange={e => setAnswers(prev => prev.map((a, i) => (i === idx ? e.target.value : a)))}
                                        />
                                    </div>
                                </div>
                            ))}

                            <button disabled={busy} type="submit" className="admin-btn-primary" style={{ marginTop: '8px' }}>
                                {busy ? 'Verifying Answers...' : 'Verify & Enter Admin Console'}
                                <ArrowRight size={18} />
                            </button>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', flexWrap: 'wrap', gap: '8px' }}>
                                <button
                                    type="button"
                                    onClick={resetToStep1}
                                    style={{ background: 'none', border: 'none', color: '#475569', fontSize: '12.5px', fontWeight: '600', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                >
                                    <ArrowLeft size={14} /> Use different account
                                </button>
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={requestQuestionResetOtp}
                                    style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '12.5px', fontWeight: '700', cursor: 'pointer', textDecoration: 'underline' }}
                                >
                                    Forgot answers? Reset via Email OTP
                                </button>
                            </div>
                        </form>
                    </>
                )}

                {step === 'setup' && (
                    <>
                        <h1>{isOtpResetMode ? 'Reset 2 Security Questions' : 'Setup 2 Security Questions'}</h1>
                        <p>
                            {isOtpResetMode
                                ? `Enter the 6-digit OTP sent to ${form.email} and set 2 new security questions.`
                                : 'Set 2 security questions & answers. Every future admin login will verify these 2 questions after password check.'}
                        </p>

                        {devOtpHint && (
                            <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', color: '#166534', marginBottom: '12px' }}>
                                Dev Mode OTP: <strong style={{ letterSpacing: '2px' }}>{devOtpHint}</strong>
                            </div>
                        )}

                        <form onSubmit={submitSetupQuestions}>
                            {isOtpResetMode && (
                                <div className="admin-input-group">
                                    <label htmlFor="reset-sec-otp">6-Digit Admin Email OTP *</label>
                                    <div className="admin-input-field">
                                        <span className="admin-input-icon"><KeyRound size={18} /></span>
                                        <input
                                            id="reset-sec-otp"
                                            type="text"
                                            inputMode="numeric"
                                            maxLength={6}
                                            required
                                            placeholder="6-digit OTP"
                                            value={resetOtp}
                                            onChange={e => setResetOtp(extractSixDigitOtp(e.target.value))}
                                            onPaste={e => {
                                                const extracted = extractSixDigitOtp(e.clipboardData?.getData('text') || '');
                                                if (extracted) {
                                                    e.preventDefault();
                                                    setResetOtp(extracted);
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            )}

                            {[0, 1].map((idx) => (
                                <div key={idx} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', marginBottom: '12px' }}>
                                    <div className="admin-input-group" style={{ marginBottom: '8px' }}>
                                        <label htmlFor={`setup-q-${idx}`}>Security Question {idx + 1} *</label>
                                        <input
                                            id={`setup-q-${idx}`}
                                            type="text"
                                            required
                                            placeholder={`e.g. ${suggestedQuestions[idx] || 'Enter your security question'}`}
                                            value={setupForm[idx].question}
                                            onChange={e => setSetupForm(prev => prev.map((it, i) => (i === idx ? { ...it, question: e.target.value } : it)))}
                                            style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#ffffff' }}
                                        />
                                    </div>
                                    <div className="admin-input-group" style={{ marginBottom: 0 }}>
                                        <label htmlFor={`setup-a-${idx}`}>Secret Answer {idx + 1} *</label>
                                        <input
                                            id={`setup-a-${idx}`}
                                            type="text"
                                            required
                                            placeholder="Case-insensitive answer"
                                            value={setupForm[idx].answer}
                                            onChange={e => setSetupForm(prev => prev.map((it, i) => (i === idx ? { ...it, answer: e.target.value } : it)))}
                                            style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#ffffff' }}
                                        />
                                    </div>
                                </div>
                            ))}

                            <button disabled={busy} type="submit" className="admin-btn-primary">
                                {busy ? 'Saving Security Questions...' : 'Save Questions & Enter Console'}
                                <ArrowRight size={18} />
                            </button>

                            <div style={{ marginTop: '12px', textAlign: 'center' }}>
                                <button
                                    type="button"
                                    onClick={resetToStep1}
                                    style={{ background: 'none', border: 'none', color: '#475569', fontSize: '12.5px', fontWeight: '600', cursor: 'pointer' }}
                                >
                                    ← Back to Login
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}
