import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Search, UserPlus, KeyRound, Copy, CheckCircle2, Mail,
    RefreshCw, Pencil, ShoppingBag, ShieldCheck, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, money, prettyDate } from '../../../api';
import { Loading, Empty, Status, useFetch } from '../../../components/UI';
import { AdminHeading, Card, AdminTable, Modal } from '../components/AdminShared';
import { useApp } from '../../../context/AppContext';
import { setCachedFetch } from '../../../utils/fetchCache';

const emptyCreateForm = {
    name: '',
    orgName: '',
    email: '',
    password: '',
    phone: '',
    gstin: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    sendWelcomeEmail: true,
    linkMatchingOrders: true
};

function generateStrongPassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#';
    let out = 'Vww@';
    for (let i = 0; i < 6; i++) {
        out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
}

export function AdminCustomers() {
    const { settings } = useApp();
    const symbol = settings?.currencySymbol || '₹';
    const { data, loading, error, reload, setData } = useFetch('/admin/customers');
    const [search, setSearch] = useState('');

    // Create customer modal state
    const [showCreate, setShowCreate] = useState(false);
    const [createForm, setCreateForm] = useState(emptyCreateForm);
    const [createBusy, setCreateBusy] = useState(false);
    const [createdCreds, setCreatedCreds] = useState(null);

    // Manage / edit customer modal state
    const [managing, setManaging] = useState(null);
    const [manageLoading, setManageLoading] = useState(false);
    const [manageOrders, setManageOrders] = useState([]);
    const [editForm, setEditForm] = useState(null);
    const [editBusy, setEditBusy] = useState(false);

    const changeStatus = async (x) => {
        if (!window.confirm(`${x.status === 'active' ? 'Deactivate' : 'Activate'} account for ${x.name}?`)) return;
        const nextStatus = x.status === 'active' ? 'blocked' : 'active';
        try {
            await api.patch(`/admin/customers/${x._id}/status`, { status: nextStatus });
            setData(rows => {
                const next = rows.map(r => String(r._id) === String(x._id) ? { ...r, status: nextStatus } : r);
                setCachedFetch('/admin/customers', next);
                return next;
            });
            toast.success('Client account status updated');
        } catch (e) {
            toast.error(e.message);
        }
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        if (createForm.password.length < 8) {
            toast.error('Password must be at least 8 characters');
            return;
        }
        setCreateBusy(true);
        try {
            const res = await api.post('/admin/customers', {
                ...createForm,
                gstin: createForm.gstin.trim().toUpperCase(),
                pincode: createForm.pincode.replace(/\D/g, '').slice(0, 6)
            });
            const info = res.data;
            toast.success(info.message || 'Client profile created!');
            setCreatedCreds({
                name: createForm.name,
                email: createForm.email.toLowerCase().trim(),
                password: createForm.password,
                emailSent: info.emailSent,
                emailFallback: info.emailFallback,
                linkedOrdersCount: info.linkedOrdersCount || 0
            });
            setCreateForm(emptyCreateForm);
            setShowCreate(false);
            reload();
        } catch (err) {
            toast.error(err.message || 'Failed to create customer profile');
        } finally {
            setCreateBusy(false);
        }
    };

    const openManage = async (customer) => {
        setManaging(customer);
        setEditForm({
            name: customer.name || '',
            orgName: customer.orgName || '',
            phone: customer.phone || '',
            gstin: customer.gstin || '',
            address: customer.address || '',
            city: customer.city || '',
            state: customer.state || '',
            pincode: customer.pincode || '',
            status: customer.status || 'active',
            isEmailVerified: customer.isEmailVerified !== false,
            newPassword: '',
            sendCredentialsEmail: true
        });
        setManageLoading(true);
        try {
            const res = await api.get(`/admin/customers/${customer._id}`);
            const u = res.data?.data?.user || customer;
            setManageOrders(res.data?.data?.orders || []);
            setEditForm({
                name: u.name || '',
                orgName: u.orgName || '',
                phone: u.phone || '',
                gstin: u.gstin || '',
                address: u.address || '',
                city: u.city || '',
                state: u.state || '',
                pincode: u.pincode || '',
                status: u.status || 'active',
                isEmailVerified: u.isEmailVerified !== false,
                newPassword: '',
                sendCredentialsEmail: true
            });
        } catch (err) {
            toast.error(err.message || 'Could not load full profile details');
        } finally {
            setManageLoading(false);
        }
    };

    const handleManageSave = async (e) => {
        e.preventDefault();
        if (editForm.newPassword && editForm.newPassword.length < 8) {
            toast.error('New password must be at least 8 characters');
            return;
        }
        setEditBusy(true);
        try {
            const payload = {
                name: editForm.name,
                orgName: editForm.orgName,
                phone: editForm.phone,
                gstin: editForm.gstin.trim().toUpperCase(),
                address: editForm.address,
                city: editForm.city,
                state: editForm.state,
                pincode: editForm.pincode.replace(/\D/g, '').slice(0, 6),
                status: editForm.status,
                isEmailVerified: editForm.isEmailVerified,
                ...(editForm.newPassword
                    ? { newPassword: editForm.newPassword, sendCredentialsEmail: editForm.sendCredentialsEmail }
                    : {})
            };
            const res = await api.patch(`/admin/customers/${managing._id}`, payload);
            toast.success(res.data?.message || 'Client profile updated');
            const updatedUser = res.data?.data;
            setData(rows => {
                const next = rows.map(r => String(r._id) === String(managing._id) ? { ...r, ...payload, ...(updatedUser || {}), _id: r._id } : r);
                setCachedFetch('/admin/customers', next);
                return next;
            });
            if (editForm.newPassword) {
                setCreatedCreds({
                    name: editForm.name,
                    email: managing.email,
                    password: editForm.newPassword,
                    emailSent: res.data?.emailSent,
                    emailFallback: res.data?.emailFallback,
                    linkedOrdersCount: 0,
                    isReset: true
                });
            }
            setManaging(null);
        } catch (err) {
            toast.error(err.message || 'Failed to update customer profile');
        } finally {
            setEditBusy(false);
        }
    };

    const copyCredentials = (creds) => {
        const text =
            `Vijay Woollen Work - Client Portal Login\n` +
            `URL: ${window.location.origin}/login\n` +
            `User ID: ${creds.email}\n` +
            `Password: ${creds.password}`;
        navigator.clipboard.writeText(text);
        toast.success('Login details copied to clipboard!');
    };

    const filtered = data.filter(x =>
        `${x.name} ${x.orgName || ''} ${x.email} ${x.phone || ''} ${x.city || ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    return (
        <>
            <AdminHeading
                title="Client & Institution Directory"
                subtitle="Create verified client profiles without OTP, email login credentials, manage institution info, and monitor orders."
                action={
                    <button
                        type="button"
                        className="admin-primary"
                        onClick={() => {
                            setCreateForm({ ...emptyCreateForm, password: generateStrongPassword() });
                            setShowCreate(true);
                        }}
                    >
                        <UserPlus size={18} /> Create Client Profile (No OTP)
                    </button>
                }
            />

            {createdCreds && (
                <div style={{ background: '#eff6ff', border: '1.5px solid #93c5fd', borderRadius: '12px', padding: '16px 20px', marginBottom: '20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
                    <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e3a8a', fontWeight: '800', fontSize: '15px', marginBottom: '4px' }}>
                            <CheckCircle2 size={18} color="#16a34a" />
                            {createdCreds.isReset ? 'Updated Credentials Ready' : 'Verified Client Account Created'} — {createdCreds.name}
                        </div>
                        <div style={{ fontSize: '13px', color: '#0f172a', display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
                            <span><strong>User ID:</strong> <code>{createdCreds.email}</code></span>
                            <span><strong>Password:</strong> <code>{createdCreds.password}</code></span>
                            {createdCreds.linkedOrdersCount > 0 && (
                                <span style={{ color: '#15803d', fontWeight: '700' }}>✓ Linked {createdCreds.linkedOrdersCount} matching order(s)</span>
                            )}
                        </div>
                        <small style={{ color: createdCreds.emailSent ? '#15803d' : '#b45309', display: 'block', marginTop: '4px', fontWeight: '600' }}>
                            {createdCreds.emailSent
                                ? '✓ Login credentials emailed to client automatically.'
                                : '⚠ Email delivery skipped/not configured on server — copy & share these login details via WhatsApp.'}
                        </small>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <button type="button" className="admin-primary-small" onClick={() => copyCredentials(createdCreds)}>
                            <Copy size={14} /> Copy Login Details
                        </button>
                        <button type="button" className="admin-outline-small" onClick={() => setCreatedCreds(null)}>
                            Dismiss
                        </button>
                    </div>
                </div>
            )}

            <Card
                title={`Registered Clients (${filtered.length})`}
                action={
                    <label className="admin-search">
                        <Search size={17} />
                        <input
                            placeholder="Search client name, school, email, phone..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </label>
                }
            >
                {loading ? (
                    <Loading />
                ) : error ? (
                    <Empty text={error} />
                ) : (
                    <AdminTable
                        rows={filtered}
                        columns={[
                            {
                                label: 'Client / Institution',
                                render: x => (
                                    <div>
                                        <strong>{x.name}</strong>
                                        {x.orgName && <small className="table-sub">{x.orgName}</small>}
                                        {x.isEmailVerified !== false && (
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '10px', color: '#15803d', fontWeight: '700', marginTop: '2px' }}>
                                                <ShieldCheck size={11} /> Verified (Direct Login)
                                            </span>
                                        )}
                                    </div>
                                )
                            },
                            {
                                label: 'Email & Phone',
                                render: x => (
                                    <div>
                                        <span>{x.email}</span>
                                        <small className="table-sub">{x.phone || '—'}{x.city ? ` · ${x.city}` : ''}</small>
                                    </div>
                                )
                            },
                            {
                                label: 'Orders',
                                render: x => (
                                    <div>
                                        <strong>{x.orderCount || 0} orders</strong>
                                        <small className="table-sub">{money(x.totalSpent || 0, symbol)}</small>
                                    </div>
                                )
                            },
                            { label: 'Joined', render: x => prettyDate(x.createdAt) },
                            { label: 'Status', render: x => <Status value={x.status} /> },
                            {
                                label: 'Actions',
                                render: x => (
                                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                        <button type="button" className="admin-primary-small" onClick={() => openManage(x)}>
                                            <Pencil size={13} /> Manage
                                        </button>
                                        <button type="button" className="admin-outline-small" onClick={() => changeStatus(x)}>
                                            {x.status === 'active' ? 'Block' : 'Activate'}
                                        </button>
                                    </div>
                                )
                            }
                        ]}
                    />
                )}
            </Card>

            {/* CREATE CLIENT PROFILE MODAL (NO OTP) */}
            {showCreate && (
                <Modal title="Create Verified Client Profile (No OTP)" onClose={() => setShowCreate(false)} wide>
                    <form className="form-stack" onSubmit={handleCreateSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '14px' }}>
                            <label>
                                Contact Person Name *
                                <input
                                    required
                                    minLength={2}
                                    value={createForm.name}
                                    onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                                    placeholder="e.g. Rajesh Gupta"
                                />
                            </label>
                            <label>
                                School / Institution / Business Name
                                <input
                                    value={createForm.orgName}
                                    onChange={e => setCreateForm({ ...createForm, orgName: e.target.value })}
                                    placeholder="e.g. St. Xavier's Convent School"
                                />
                            </label>
                            <label>
                                Email Address (User ID) *
                                <input
                                    required
                                    type="email"
                                    value={createForm.email}
                                    onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                                    placeholder="client@school.edu.in"
                                />
                            </label>
                            <label>
                                WhatsApp / Phone
                                <input
                                    value={createForm.phone}
                                    onChange={e => setCreateForm({ ...createForm, phone: e.target.value })}
                                    placeholder="+91 98765 43210"
                                />
                            </label>
                        </div>

                        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '8px' }}>
                                <strong style={{ fontSize: '13px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <KeyRound size={15} color="#1e3a8a" /> Account Password (No OTP Needed)
                                </strong>
                                <button
                                    type="button"
                                    className="admin-outline-small"
                                    onClick={() => setCreateForm({ ...createForm, password: generateStrongPassword() })}
                                >
                                    <RefreshCw size={12} /> Generate Strong Password
                                </button>
                            </div>
                            <input
                                required
                                minLength={8}
                                type="text"
                                value={createForm.password}
                                onChange={e => setCreateForm({ ...createForm, password: e.target.value })}
                                placeholder="Minimum 8 characters"
                            />
                            <small style={{ color: '#64748b', fontSize: '11px', display: 'block', marginTop: '6px' }}>
                                Account is marked email-verified immediately so the client can log in with this Email + Password directly without OTP.
                            </small>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '14px' }}>
                            <label>
                                GSTIN (Optional)
                                <input
                                    value={createForm.gstin}
                                    onChange={e => setCreateForm({ ...createForm, gstin: e.target.value.toUpperCase() })}
                                    placeholder="03XXXXXXXXXX1Z5"
                                />
                            </label>
                            <label>
                                City
                                <input
                                    value={createForm.city}
                                    onChange={e => setCreateForm({ ...createForm, city: e.target.value })}
                                    placeholder="Ludhiana"
                                />
                            </label>
                            <label>
                                State
                                <input
                                    value={createForm.state}
                                    onChange={e => setCreateForm({ ...createForm, state: e.target.value })}
                                    placeholder="Punjab"
                                />
                            </label>
                            <label>
                                PIN Code
                                <input
                                    maxLength={6}
                                    value={createForm.pincode}
                                    onChange={e => setCreateForm({ ...createForm, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                                    placeholder="141008"
                                />
                            </label>
                        </div>

                        <label>
                            Delivery / Dispatch Address
                            <input
                                value={createForm.address}
                                onChange={e => setCreateForm({ ...createForm, address: e.target.value })}
                                placeholder="Campus / Shop / Warehouse address"
                            />
                        </label>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label className="admin-checkbox">
                                <input
                                    type="checkbox"
                                    checked={createForm.sendWelcomeEmail}
                                    onChange={e => setCreateForm({ ...createForm, sendWelcomeEmail: e.target.checked })}
                                />
                                Send welcome email with User ID & Password to client automatically
                            </label>
                            <label className="admin-checkbox">
                                <input
                                    type="checkbox"
                                    checked={createForm.linkMatchingOrders}
                                    onChange={e => setCreateForm({ ...createForm, linkMatchingOrders: e.target.checked })}
                                />
                                Auto-link any existing guest orders matching this email address
                            </label>
                        </div>

                        <div className="modal-actions">
                            <button type="button" className="admin-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                            <button type="submit" disabled={createBusy} className="admin-primary">
                                <UserPlus size={16} /> {createBusy ? 'Creating Profile...' : 'Create Client Profile & Send Mail'}
                            </button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* MANAGE / EDIT CLIENT PROFILE MODAL */}
            {managing && editForm && (
                <Modal title={`Manage Client: ${managing.name}`} onClose={() => setManaging(null)} wide>
                    {manageLoading ? (
                        <Loading label="Loading client profile & orders..." />
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                            <form className="form-stack" onSubmit={handleManageSave}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '12px' }}>
                                    <label>
                                        Contact Name *
                                        <input
                                            required
                                            minLength={2}
                                            value={editForm.name}
                                            onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                                        />
                                    </label>
                                    <label>
                                        Institution / Business Name
                                        <input
                                            value={editForm.orgName}
                                            onChange={e => setEditForm({ ...editForm, orgName: e.target.value })}
                                        />
                                    </label>
                                    <label>
                                        Email Address (Account ID)
                                        <input disabled value={managing.email} />
                                    </label>
                                    <label>
                                        WhatsApp / Phone
                                        <input
                                            value={editForm.phone}
                                            onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                                        />
                                    </label>
                                    <label>
                                        GSTIN
                                        <input
                                            value={editForm.gstin}
                                            onChange={e => setEditForm({ ...editForm, gstin: e.target.value.toUpperCase() })}
                                        />
                                    </label>
                                    <label>
                                        Account Status
                                        <select
                                            value={editForm.status}
                                            onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                                        >
                                            <option value="active">Active (Can Login)</option>
                                            <option value="blocked">Blocked (Suspended)</option>
                                        </select>
                                    </label>
                                    <label>
                                        City
                                        <input
                                            value={editForm.city}
                                            onChange={e => setEditForm({ ...editForm, city: e.target.value })}
                                        />
                                    </label>
                                    <label>
                                        State
                                        <input
                                            value={editForm.state}
                                            onChange={e => setEditForm({ ...editForm, state: e.target.value })}
                                        />
                                    </label>
                                    <label>
                                        PIN Code
                                        <input
                                            maxLength={6}
                                            value={editForm.pincode}
                                            onChange={e => setEditForm({ ...editForm, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                                        />
                                    </label>
                                </div>

                                <label>
                                    Delivery / Dispatch Address
                                    <input
                                        value={editForm.address}
                                        onChange={e => setEditForm({ ...editForm, address: e.target.value })}
                                    />
                                </label>

                                <label className="admin-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={editForm.isEmailVerified}
                                        onChange={e => setEditForm({ ...editForm, isEmailVerified: e.target.checked })}
                                    />
                                    Email Verified (Allow direct login without OTP prompt)
                                </label>

                                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                                        <strong style={{ fontSize: '13px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <KeyRound size={15} color="#1e3a8a" /> Set / Reset Password (Optional)
                                        </strong>
                                        <button
                                            type="button"
                                            className="admin-outline-small"
                                            onClick={() => setEditForm({ ...editForm, newPassword: generateStrongPassword() })}
                                        >
                                            <RefreshCw size={12} /> Generate New Password
                                        </button>
                                    </div>
                                    <input
                                        type="text"
                                        minLength={editForm.newPassword ? 8 : undefined}
                                        value={editForm.newPassword}
                                        onChange={e => setEditForm({ ...editForm, newPassword: e.target.value })}
                                        placeholder="Leave blank to keep existing password (min 8 chars to update)"
                                    />
                                    {editForm.newPassword && (
                                        <label className="admin-checkbox" style={{ marginTop: '10px' }}>
                                            <input
                                                type="checkbox"
                                                checked={editForm.sendCredentialsEmail}
                                                onChange={e => setEditForm({ ...editForm, sendCredentialsEmail: e.target.checked })}
                                            />
                                            <Mail size={14} /> Email new User ID & Password to {managing.email}
                                        </label>
                                    )}
                                </div>

                                <div className="modal-actions">
                                    <button type="button" className="admin-secondary" onClick={() => setManaging(null)}>Close</button>
                                    <button type="submit" disabled={editBusy} className="admin-primary">
                                        {editBusy ? 'Saving Changes...' : 'Save Profile Changes'}
                                    </button>
                                </div>
                            </form>

                            {/* Linked Orders Overview */}
                            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                                    <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '6px', color: '#0f172a' }}>
                                        <ShoppingBag size={16} color="#1e3a8a" /> Client Orders & Attached Documents ({manageOrders.length})
                                    </h4>
                                    <Link to="/admin/orders" className="admin-outline-small" onClick={() => setManaging(null)}>
                                        Manage Orders & Upload Docs →
                                    </Link>
                                </div>

                                {manageOrders.length === 0 ? (
                                    <p style={{ fontSize: '13px', color: '#64748b', margin: 0 }}>
                                        No orders linked to this client yet. You can create or assign an order in Wholesale Orders.
                                    </p>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
                                        {manageOrders.map(o => (
                                            <div key={o._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', padding: '10px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12.5px' }}>
                                                <div>
                                                    <strong style={{ color: '#1e3a8a' }}>{o.orderNumber}</strong>
                                                    <span style={{ color: '#64748b', marginLeft: '8px' }}>{prettyDate(o.createdAt)}</span>
                                                    <small style={{ display: 'block', color: '#334155', marginTop: '2px' }}>
                                                        {o.items?.map(i => `${i.quantity}× ${i.name}`).join(', ')}
                                                    </small>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#1e3a8a', fontWeight: '700' }}>
                                                        <FileText size={13} /> {(o.documents || []).length} doc(s)
                                                    </span>
                                                    <strong>{money(o.total, symbol)}</strong>
                                                    <Status value={o.status} />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </Modal>
            )}
        </>
    );
}
