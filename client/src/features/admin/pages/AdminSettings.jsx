import { useState, useEffect } from 'react';
import { Save, ShieldCheck, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../../api';
import { useApp } from '../../../context/AppContext';
import { Loading, Empty, useFetch } from '../../../components/UI';
import { AdminHeading, Card, text, boolean, Field } from '../components/AdminShared';
import { SettingsOtpModal } from '../components/SettingsOtpModal';

export function AdminSettings() {
    const { data, loading, error } = useFetch('/admin/settings', {});
    const { data: secInfo, reload: reloadSecInfo } = useFetch('/admin/settings/security-questions', { configured: false, questions: [] });
    const { setSettings } = useApp();
    const [form, setForm] = useState(null);
    const [busy, setBusy] = useState(false);
    const [otpModalAction, setOtpModalAction] = useState(null); // { type: 'settings' | 'questions', summary }
    const [secForm, setSecForm] = useState([
        { question: 'What is your factory / birth city?', answer: '' },
        { question: 'What is the name of your first school?', answer: '' }
    ]);

    useEffect(() => {
        if (secInfo?.questions?.length === 2) {
            setSecForm([
                { question: secInfo.questions[0], answer: '' },
                { question: secInfo.questions[1], answer: '' }
            ]);
        }
    }, [secInfo]);

    useEffect(() => {
        if (data?._id) {
            setForm({
                restaurantName: data.restaurantName || 'Vijay Woollen Work',
                tagline: data.tagline || 'Premier Manufacturer of Uniforms & Winter Knitwear',
                phone: data.phone || '+91 84272 57106',
                email: data.email || 'vijaywoolenwork@gmail.com',
                address: data.address || 'B-V-1209, Purana Bazaar, Buhrampuri, Ludhiana - 141008, Punjab, India',
                city: data.city || 'Ludhiana',
                mapUrl: data.mapUrl || '',
                instagram: data.instagram || '',
                facebook: data.facebook || '',
                bookingEnabled: !!data.bookingEnabled,
                orderingEnabled: data.orderingEnabled !== false,
                deliveryEnabled: !!data.deliveryEnabled,
                deliveryFee: data.deliveryFee ?? 0,
                freeDeliveryThreshold: data.freeDeliveryThreshold ?? 5000,
                taxPercentage: data.taxPercentage ?? 5,
                currencySymbol: data.currencySymbol || '₹',
                globalMarkupPercent: data.globalMarkupPercent ?? 0,
                globalDiscountPercent: data.globalDiscountPercent ?? 0,
                announcement: data.announcement || '✦ ANNUAL BUMPER WHOLESALE OFFER: Special bulk rates on School Sweaters & Uniforms ✦ Direct Factory Dispatch from Ludhiana ✦ Call: +91 84272 57106 ✦',
                announcementEnabled: data.announcementEnabled !== false,
                promoCode: data.promoCode || 'VWWSEASON',
                promoDiscount: data.promoDiscount ?? 15,
                heroTitle: data.heroTitle || "India's Trusted Manufacturer of School Uniforms & Winter Knitwear",
                heroSubtitle: data.heroSubtitle || 'Specialized in bulk production for schools, colleges, corporate institutions, and private labels since inception in Ludhiana.',
                heroBadge: data.heroBadge || 'GST: 03AWNPV3468J1ZX · MSME REGISTERED · FACTORY DIRECT DISPATCH',
                heroImage: data.heroImage || '',
                reservationMaxGuests: data.reservationMaxGuests || 500,
                minReservationLeadHours: data.minReservationLeadHours ?? 24,
                openingHours: data.openingHours || []
            });
        }
    }, [data]);

    const set = (k, v) => setForm(x => ({ ...x, [k]: v }));

    const save = (e) => {
        e.preventDefault();
        setOtpModalAction({
            type: 'settings',
            summary: 'Factory & Wholesale Settings Update'
        });
    };

    const requestUpdateSecurityQuestions = (e) => {
        e.preventDefault();
        if (!secForm[0].question.trim() || !secForm[0].answer.trim() || !secForm[1].question.trim() || !secForm[1].answer.trim()) {
            toast.error('Enter both security questions and secret answers');
            return;
        }
        setOtpModalAction({
            type: 'questions',
            summary: 'Update Admin Login 2-Step Security Questions'
        });
    };

    const handleOtpVerified = async (otp) => {
        if (!otpModalAction) return;
        setBusy(true);
        try {
            if (otpModalAction.type === 'settings') {
                const res = await api.patch('/admin/settings', { ...form, settingsOtp: otp });
                if (res.data?.data) {
                    setSettings(x => ({ ...x, ...res.data.data }));
                }
                toast.success('Settings verified via Email OTP & saved!');
                setOtpModalAction(null);
            } else if (otpModalAction.type === 'questions') {
                await api.patch('/admin/settings/security-questions', {
                    questions: secForm,
                    settingsOtp: otp
                });
                setSecForm(prev => prev.map(q => ({ ...q, answer: '' })));
                reloadSecInfo();
                toast.success('Admin login security questions updated!');
                setOtpModalAction(null);
            }
        } catch (err) {
            toast.error(err.message || 'Verification failed');
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <AdminHeading
                title="Factory & Wholesale Settings"
                subtitle="Every change inside Factory Settings requires an Email Verification OTP sent to your admin email for protection."
            />

            {loading || !form ? (
                <Loading />
            ) : error ? (
                <Empty text={error} />
            ) : (
                <form className="admin-settings-grid" onSubmit={save}>
                    {/* Column 1: Storefront Branding & E-Commerce */}
                    <div className="admin-settings-main">
                        <Card title="Announcement, Promotions & Storewide Discount">
                            <div className="form-stack">
                                {[
                                    boolean('announcementEnabled', 'Display top announcement banner on storefront'),
                                    text('announcement', 'Announcement Bar Message (shown to all visitors)'),
                                    { key: 'globalMarkupPercent', label: 'Global MRP Increase / Markup (%) — crosses out higher MRP on all products', type: 'number' },
                                    { key: 'globalDiscountPercent', label: 'Global Storewide Discount (%) — reduces live rate across all products (e.g. 1, 2, 5, 10)', type: 'number' },
                                    text('promoCode', 'Active Promo / Coupon Code (e.g. VWWSEASON)'),
                                    { key: 'promoDiscount', label: 'Coupon Discount Percentage (%)', type: 'number' }
                                ].map(f => (
                                    <Field key={f.key} field={f} value={form[f.key]} onChange={v => set(f.key, v)} />
                                ))}
                            </div>
                        </Card>

                        <Card title="Homepage Hero Customization">
                            <div className="form-stack">
                                {[
                                    text('heroBadge', 'Hero Top Badge / Tagline'),
                                    text('heroTitle', 'Main Hero Headline'),
                                    { key: 'heroSubtitle', label: 'Hero Subtext Description', type: 'textarea' },
                                    { key: 'heroImage', label: 'Hero Background Image (URL)', type: 'image' }
                                ].map(f => (
                                    <Field key={f.key} field={f} value={form[f.key]} onChange={v => set(f.key, v)} />
                                ))}
                            </div>
                        </Card>

                        <Card title="Business & Contact Information">
                            <div className="form-stack">
                                {[
                                    text('restaurantName', 'Manufacturer / Brand Name'),
                                    text('tagline', 'Factory Tagline'),
                                    text('phone', 'Phone Number (Primary)'),
                                    text('email', 'Email Address', false, { type: 'email' }),
                                    text('address', 'Physical Street Address'),
                                    text('city', 'City'),
                                    text('mapUrl', 'Google Maps Location Link'),
                                    text('instagram', 'Instagram Profile Link'),
                                    text('facebook', 'Facebook Page Link')
                                ].map(f => (
                                    <Field key={f.key} field={f} value={form[f.key]} onChange={v => set(f.key, v)} />
                                ))}
                            </div>
                        </Card>
                    </div>

                    {/* Column 2: Operations, E-Commerce Pricing & Hours */}
                    <div className="admin-settings-side">
                        <Card title="Wholesale E-Commerce & Freight Rules">
                            <div className="form-stack">
                                {[
                                    boolean('orderingEnabled', 'Accept Online Wholesale Orders'),
                                    boolean('deliveryEnabled', 'Enable Freight Transport Dispatch / Delivery'),
                                    text('currencySymbol', 'Currency Symbol (e.g. ₹ or $)'),
                                    { key: 'deliveryFee', label: 'Standard Transport Freight Bilti Charge (₹)', type: 'number' },
                                    { key: 'freeDeliveryThreshold', label: 'Free Freight Threshold (Orders above this qualify)', type: 'number' },
                                    { key: 'taxPercentage', label: 'Tax / GST Rate (%)', type: 'number' }
                                ].map(f => (
                                    <Field key={f.key} field={f} value={form[f.key]} onChange={v => set(f.key, v)} />
                                ))}
                            </div>
                        </Card>

                        <Card title="Sample & Quotation Request Settings">
                            <div className="form-stack">
                                {[
                                    boolean('bookingEnabled', 'Accept Sample Swatch & Quotation Requests'),
                                    { key: 'reservationMaxGuests', label: 'Max Sample Pieces per Request', type: 'number' },
                                    { key: 'minReservationLeadHours', label: 'Minimum Sample Preparation Notice (Hours)', type: 'number' }
                                ].map(f => (
                                    <Field key={f.key} field={f} value={form[f.key]} onChange={v => set(f.key, v)} />
                                ))}
                            </div>
                        </Card>

                        <Card title="Factory & Dispatch Operating Hours">
                            <div className="form-stack">
                                {form.openingHours.map((h, i) => (
                                    <div className="hours-setting-row" key={h.day}>
                                        <strong>{h.day}</strong>
                                        <div className="hours-inputs">
                                            <input
                                                type="time"
                                                disabled={h.closed}
                                                value={h.open}
                                                onChange={e => set('openingHours', form.openingHours.map((x, j) => i === j ? { ...x, open: e.target.value } : x))}
                                            />
                                            <span>to</span>
                                            <input
                                                type="time"
                                                disabled={h.closed}
                                                value={h.close}
                                                onChange={e => set('openingHours', form.openingHours.map((x, j) => i === j ? { ...x, close: e.target.value } : x))}
                                            />
                                        </div>
                                        <label className="closed-check">
                                            <input
                                                type="checkbox"
                                                checked={!!h.closed}
                                                onChange={e => set('openingHours', form.openingHours.map((x, j) => i === j ? { ...x, closed: e.target.checked } : x))}
                                            /> Closed
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        <div className="admin-sticky-save">
                            <button disabled={busy} className="admin-primary settings-save full-width">
                                <Save size={18} /> {busy ? 'Saving...' : 'Verify Email OTP & Save Settings'}
                            </button>
                        </div>
                    </div>
                </form>
            )}

            {/* ADMIN LOGIN 2-STEP SECURITY QUESTIONS MANAGER */}
            {!loading && form && (
                <div style={{ marginTop: '24px' }}>
                    <Card title="Admin Login 2-Step Security Questions (Requires Email OTP to Change)">
                        <form onSubmit={requestUpdateSecurityQuestions} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: secInfo?.configured ? '#f0fdf4' : '#fefce8', border: `1px solid ${secInfo?.configured ? '#86efac' : '#fde047'}`, borderRadius: '8px', padding: '10px 12px', fontSize: '12.5px', color: secInfo?.configured ? '#166534' : '#854d0e' }}>
                                <ShieldCheck size={16} />
                                <span>
                                    {secInfo?.configured
                                        ? '2 Security Questions are ACTIVE on your Admin login. Changing them requires an Admin Email OTP.'
                                        : 'Security questions are not yet saved in database. Set them below (or on next Admin login).'}
                                </span>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '14px' }}>
                                {[0, 1].map(idx => (
                                    <div key={idx} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <label style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                            Security Question {idx + 1} *
                                            <input
                                                type="text"
                                                required
                                                value={secForm[idx].question}
                                                onChange={e => setSecForm(prev => prev.map((it, i) => (i === idx ? { ...it, question: e.target.value } : it)))}
                                                style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#ffffff' }}
                                            />
                                        </label>
                                        <label style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                            New Secret Answer {idx + 1} *
                                            <input
                                                type="password"
                                                required
                                                placeholder="Enter new secret answer"
                                                value={secForm[idx].answer}
                                                onChange={e => setSecForm(prev => prev.map((it, i) => (i === idx ? { ...it, answer: e.target.value } : it)))}
                                                style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '13px', background: '#ffffff' }}
                                            />
                                        </label>
                                    </div>
                                ))}
                            </div>

                            <div>
                                <button type="submit" disabled={busy} className="admin-primary" style={{ gap: '7px' }}>
                                    <KeyRound size={16} /> Update Login Security Questions (via Email OTP)
                                </button>
                            </div>
                        </form>
                    </Card>
                </div>
            )}

            <SettingsOtpModal
                isOpen={Boolean(otpModalAction)}
                actionSummary={otpModalAction?.summary}
                onClose={() => setOtpModalAction(null)}
                onVerified={handleOtpVerified}
            />
        </>
    );
}
